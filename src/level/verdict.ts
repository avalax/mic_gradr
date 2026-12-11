// The verdict on the readings and what to change: pure logic against a target range.
import { SCALE_FLOOR_DB } from './decibel';
import { SILENCE_DB } from './meter';
import type { Readings } from './meter';

interface Range {
  from: number;
  to: number;
}

// Where peaks and mean should lie, in dBFS.
export interface TargetRange {
  peak: Range;
  mean: Range;
}

// The target range for speech, the preset of the settings.
export const SPEECH_TARGET: TargetRange = {
  peak: { from: -12, to: -6 },
  mean: { from: -24, to: -16 },
};

const onScale = (level: number): boolean =>
  Number.isSafeInteger(level) && level >= SCALE_FLOOR_DB && level <= 0;

// A range the settings accept: whole dB on the scale of the meters, its start below its end.
function isValidRange(range: Range): boolean {
  return onScale(range.from) && onScale(range.to) && range.from < range.to;
}

export function isValidTarget(target: TargetRange): boolean {
  return isValidRange(target.peak) && isValidRange(target.mean);
}

// Below this signal-to-noise ratio the noise is audible next to the speech.
const MIN_SNR_DB = 30;

export type Verdict =
  | 'noSignal'
  | 'unreliable'
  | 'noSpeech'
  | 'clipping'
  | 'tooHigh'
  | 'tooLow'
  | 'noiseTooHigh'
  | 'inTarget';

// Whether the browser hands over the signal of the input as it is, or after its own gain control,
// noise or echo suppression: then the level is not the one of the input.
export type Signal = 'raw' | 'processed';

// The verdict, the most urgent first: without a signal nothing else counts, a processed signal
// cannot be judged, a clipped signal is lost, and the noise only matters once the level is right.
export function judge(readings: Readings, target: TargetRange, signal: Signal = 'raw'): Verdict {
  if (readings.windowPeak < SILENCE_DB) {
    return 'noSignal';
  }
  if (signal === 'processed') {
    return 'unreliable';
  }
  if (readings.speechPeak === null) {
    return 'noSpeech';
  }
  if (readings.clips > 0) {
    return 'clipping';
  }
  if (readings.speechPeak > target.peak.to) {
    return 'tooHigh';
  }
  if (readings.speechPeak < target.peak.from) {
    return 'tooLow';
  }
  return readings.snr !== null && readings.snr < MIN_SNR_DB ? 'noiseTooHigh' : 'inTarget';
}

// How far a level lies outside a range, in dB: positive above it, negative below it, 0 inside.
export function distanceTo(level: number, range: Range): number {
  if (level > range.to) {
    return level - range.to;
  }
  return level < range.from ? level - range.from : 0;
}

export interface Adjustment {
  direction: 'raise' | 'lower' | 'none';
  // The change in whole dB; a guide value, since no control is marked in dB.
  decibels: number;
  // The change is a lower bound: a clipped peak hides how high the signal really was.
  atLeast: boolean;
}

const NO_CHANGE: Adjustment = { direction: 'none', decibels: 0, atLeast: false };

// What to change at the control: peaks outside the target move to its middle; a clipped signal
// drops at least by the reserve above the target, and at least by 1 dB where the target reaches
// 0 dBFS. A processed signal gives no guide value.
export function adjustment(
  readings: Readings,
  target: TargetRange,
  signal: Signal = 'raw',
): Adjustment {
  const verdict = judge(readings, target, signal);
  if (verdict === 'clipping') {
    return {
      direction: 'lower',
      decibels: Math.max(1, Math.round(-target.peak.to)),
      atLeast: true,
    };
  }
  if (readings.speechPeak === null || (verdict !== 'tooHigh' && verdict !== 'tooLow')) {
    return NO_CHANGE;
  }
  const change = Math.round((target.peak.from + target.peak.to) / 2 - readings.speechPeak);
  return { direction: change > 0 ? 'raise' : 'lower', decibels: Math.abs(change), atLeast: false };
}
