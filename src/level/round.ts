// A round of the tab "Adjust level": the same text recorded quiet, usual and loud, each judged against
// a range of its own, and what the three say about the control. Pure logic.
import type { TakeReadings } from './meter';
import type { Recording } from './sample-tail';
import type { Adjustment, TargetRange } from './verdict';

export const LOUDNESSES = ['quiet', 'usual', 'loud'] as const;
export type Loudness = (typeof LOUDNESSES)[number];

// The loud recording may reach up to here; above it the reserve to full scale is too small.
export const LOUD_LIMIT_DB = -3;
// The quiet recording lies at least this far above the noise floor, or the noise is heard with it.
export const QUIET_ABOVE_NOISE_DB = 20;

// A recording with speech: what it measured, and its sound.
export interface Take extends TakeReadings {
  peak: number;
  recording: Recording;
}

export type Takes = Readonly<Record<Loudness, Take>>;

export interface Range {
  from: number;
  to: number;
}

// Where the peak of a recording lies against its range; a clipped recording is clipped wherever it
// lies.
export type Place = 'below' | 'inside' | 'above' | 'clipped';

export type RoundVerdict =
  'clipping' | 'tooHigh' | 'tooLow' | 'noiseTooHigh' | 'retake' | 'inTarget';

// The wanted range of each loudness: quiet from 20 dB above the noise floor up to the start of the
// target, usual the target, loud from the end of the target up to the limit. Without a noise floor
// (silent pauses) the quiet range has no lower end.
export function rangeOf(loudness: Loudness, target: TargetRange, noiseFloor: number | null): Range {
  if (loudness === 'quiet') {
    return { from: (noiseFloor ?? -Infinity) + QUIET_ABOVE_NOISE_DB, to: target.peak.from };
  }
  return loudness === 'usual' ? target.peak : { from: target.peak.to, to: LOUD_LIMIT_DB };
}

export function placeOf(take: Take, range: Range): Place {
  if (take.clips > 0) {
    return 'clipped';
  }
  if (take.peak > range.to) {
    return 'above';
  }
  return take.peak < range.from ? 'below' : 'inside';
}

// The distance of the mean of a recording from its noise floor, in dB; null where one of them is
// missing or the pauses were digital silence (an infinite distance no file can hold).
export function snrOf(take: Take): number | null {
  const snr = take.mean === null || take.noiseFloor === null ? NaN : take.mean - take.noiseFloor;
  return Number.isFinite(snr) ? snr : null;
}

// The noise floor of a round is the one of its quiet recording: its pauses are the ones the quiet
// speech has to stand out from.
function noiseFloorOf(takes: Takes): number | null {
  return takes.quiet.noiseFloor;
}

export interface RoundResult {
  ranges: Readonly<Record<Loudness, Range>>;
  places: Readonly<Record<Loudness, Place>>;
  verdict: RoundVerdict;
  change: Adjustment;
  // The loudness to record again, where it was read too loud or too quiet.
  retake: Loudness | null;
}

const NO_CHANGE: Adjustment = { direction: 'none', decibels: 0, atLeast: false };

// The verdict, the most urgent first: a clipped recording is lost; the usual one decides the level,
// the loud one its reserve; the quiet one the noise; a quiet one read too loud or a loud one read too
// quiet only needs that recording again.
function verdictOf(places: Readonly<Record<Loudness, Place>>): RoundVerdict {
  const values = Object.values(places);
  if (values.includes('clipped')) {
    return 'clipping';
  }
  if (places.usual === 'above' || places.loud === 'above') {
    return 'tooHigh';
  }
  if (places.usual === 'below') {
    return 'tooLow';
  }
  if (places.quiet === 'below') {
    return 'noiseTooHigh';
  }
  return values.every((place) => place === 'inside') ? 'inTarget' : 'retake';
}

// What to change at the control: the usual peak moves to the middle of the target, but only so far
// that the loud peak stays at or below the limit. A clipped recording lowers at least by what lies
// above. The change is a guide value in whole dB; where the limit leaves no room, there is none.
function changeOf(verdict: RoundVerdict, takes: Takes, target: TargetRange): Adjustment {
  const middle = (target.peak.from + target.peak.to) / 2;
  if (verdict === 'clipping') {
    const over = Math.max(takes.loud.peak - LOUD_LIMIT_DB, takes.usual.peak - middle);
    return { direction: 'lower', decibels: Math.max(1, Math.round(over)), atLeast: true };
  }
  if (verdict !== 'tooHigh' && verdict !== 'tooLow') {
    return NO_CHANGE;
  }
  const change = Math.min(middle - takes.usual.peak, LOUD_LIMIT_DB - takes.loud.peak);
  const decibels = Math.round(Math.abs(change));
  if (decibels === 0) {
    return NO_CHANGE;
  }
  return { direction: change > 0 ? 'raise' : 'lower', decibels, atLeast: false };
}

export function judgeRound(takes: Takes, target: TargetRange): RoundResult {
  const noiseFloor = noiseFloorOf(takes);
  const ranges = {
    quiet: rangeOf('quiet', target, noiseFloor),
    usual: rangeOf('usual', target, noiseFloor),
    loud: rangeOf('loud', target, noiseFloor),
  };
  const places = {
    quiet: placeOf(takes.quiet, ranges.quiet),
    usual: placeOf(takes.usual, ranges.usual),
    loud: placeOf(takes.loud, ranges.loud),
  };
  const verdict = verdictOf(places);
  // Only a quiet recording above its range or a loud one below it is left for a retake.
  let retake: Loudness | null = null;
  if (verdict === 'retake') {
    retake = places.quiet === 'inside' ? 'loud' : 'quiet';
  }
  return { ranges, places, verdict, change: changeOf(verdict, takes, target), retake };
}
