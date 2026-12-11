// The running measurement: blocks of samples go in, the readings of the last seconds come out. Pure
// logic; the state is a value that each block replaces, so that a store can keep it in a ref.
import { measureSamples, toDecibels } from './decibel';
import type { SampleLevels } from './decibel';

// Mean, noise floor and clipping cover this many seconds.
export const WINDOW_SECONDS = 10;
// The peak that counts for the verdict is the highest one of this many seconds before the last speech,
// so that the verdict stays during a pause and follows a change of the control within seconds.
const HOLD_SECONDS = 3;
// A sample at or above this amplitude has reached full scale: the signal is clipped.
const CLIP_AMPLITUDE = 0.999;
// The noise floor is this quantile of the block levels: speech has pauses, and their level is the
// noise of the microphone and the room.
const NOISE_QUANTILE = 0.1;
// A block counts as speech when its RMS lies at least this far above the noise floor.
const SPEECH_ABOVE_NOISE_DB = 10;
// Below this level a block is silence (a muted or disconnected input), never speech.
export const SILENCE_DB = -80;

interface Block {
  // Time at the end of the block, in seconds since the start of the measurement.
  end: number;
  peak: number;
  rms: number;
  // The block is clipped and the one before it is not: one clipping, however long it lasts.
  clipStart: boolean;
}

export interface Meter {
  readonly time: number;
  readonly blocks: readonly Block[];
}

export function emptyMeter(): Meter {
  return { time: 0, blocks: [] };
}

const isClipped = (peak: number): boolean => peak >= CLIP_AMPLITUDE;

// The meter after a block of the given length; blocks older than the window drop out.
export function addBlock(meter: Meter, levels: SampleLevels, seconds: number): Meter {
  const time = meter.time + seconds;
  const previous = meter.blocks.at(-1);
  const clipStart = isClipped(levels.peak) && (previous === undefined || !isClipped(previous.peak));
  const kept = meter.blocks.filter((block) => block.end > time - WINDOW_SECONDS);
  return { time, blocks: [...kept, { end: time, peak: levels.peak, rms: levels.rms, clipStart }] };
}

// The meter after the samples of one block as the browser delivers them.
export function addSamples(meter: Meter, samples: Float32Array, sampleRate: number): Meter {
  return addBlock(meter, measureSamples(samples), samples.length / sampleRate);
}

export interface Readings {
  // Peak of the last block, in dBFS: the bar of the meter.
  current: number;
  // Highest peak of the window, in dBFS; minus infinity without any block.
  windowPeak: number;
  // Highest peak of speech in the seconds before the last speech, in dBFS; null without speech.
  speechPeak: number | null;
  // RMS of the speech in the window, in dBFS; null without speech.
  mean: number | null;
  // Level of the pauses, in dBFS; null without any block.
  noiseFloor: number | null;
  // Distance between mean and noise floor, in dB; null without speech.
  snr: number | null;
  // Clippings in the window.
  clips: number;
}

function noiseFloorOf(blocks: readonly Block[]): number | null {
  const levels = blocks.map((block) => block.rms).toSorted((a, b) => a - b);
  const quantile = levels[Math.floor(NOISE_QUANTILE * (levels.length - 1))];
  return quantile === undefined ? null : toDecibels(quantile);
}

function speechOf(blocks: readonly Block[], noiseFloor: number | null): Block[] {
  const threshold = Math.max((noiseFloor ?? SILENCE_DB) + SPEECH_ABOVE_NOISE_DB, SILENCE_DB);
  return blocks.filter((block) => toDecibels(block.rms) > threshold);
}

function speechPeakOf(speech: readonly Block[]): number | null {
  const last = speech.at(-1);
  if (last === undefined) {
    return null;
  }
  const recent = speech.filter((block) => block.end > last.end - HOLD_SECONDS);
  return toDecibels(Math.max(...recent.map((block) => block.peak)));
}

function meanOf(speech: readonly Block[]): number | null {
  if (speech.length === 0) {
    return null;
  }
  const squares = speech.reduce((sum, block) => sum + block.rms * block.rms, 0);
  return toDecibels(Math.sqrt(squares / speech.length));
}

export function readMeter(meter: Meter): Readings {
  const { blocks } = meter;
  const noiseFloor = noiseFloorOf(blocks);
  const speech = speechOf(blocks, noiseFloor);
  const mean = meanOf(speech);
  return {
    current: toDecibels(blocks.at(-1)?.peak ?? 0),
    windowPeak: toDecibels(Math.max(0, ...blocks.map((block) => block.peak))),
    speechPeak: speechPeakOf(speech),
    mean,
    noiseFloor,
    snr: mean === null || noiseFloor === null ? null : mean - noiseFloor,
    clips: blocks.filter((block) => block.clipStart).length,
  };
}

// What one recording of the tab "Adjust level" holds, from a meter that began with it: the highest
// peak of its speech, the mean of its speech, the level of its pauses and its clippings. A recording
// is never longer than the window.
export interface TakeReadings {
  // Highest peak of speech in dBFS; null without speech.
  peak: number | null;
  mean: number | null;
  noiseFloor: number | null;
  clips: number;
}

export function readTake(meter: Meter): TakeReadings {
  const { blocks } = meter;
  const noiseFloor = noiseFloorOf(blocks);
  const speech = speechOf(blocks, noiseFloor);
  return {
    peak: speech.length === 0 ? null : toDecibels(Math.max(...speech.map((block) => block.peak))),
    mean: meanOf(speech),
    noiseFloor,
    clips: blocks.filter((block) => block.clipStart).length,
  };
}

// The peaks of the window as a history: the window divided into the given number of slots, oldest
// first, each the highest peak of its slot in dBFS; minus infinity where no block fell into it.
export function historyOf(meter: Meter, slots: number): number[] {
  const width = WINDOW_SECONDS / slots;
  const start = meter.time - WINDOW_SECONDS;
  const slotOf = (block: Block): number =>
    Math.min(slots - 1, Math.floor((block.end - start) / width));
  return Array.from({ length: slots }, (_, slot) => {
    const peaks = meter.blocks.filter((block) => slotOf(block) === slot).map((block) => block.peak);
    return toDecibels(Math.max(0, ...peaks));
  });
}
