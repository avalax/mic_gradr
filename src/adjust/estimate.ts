import type { Range } from '../level/round';
import type { Adjustment } from '../level/verdict';

// The position of the control noted with a round, and the usual peak the round measured there.
export interface RoundNote {
  round: number;
  // What the user entered: a number on the scale of the operating system, or free text.
  position: string;
  peak: number;
}

// The control of the operating system runs from 0 to 100.
const SCALE_END = 100;
// Two positions closer than this give no estimate: the difference of their peaks would be mostly
// the difference of the reading.
export const MIN_APART = 10;

// An estimate from two rounds: the position the change leads to and the positions that put the usual
// peak into the target range. Or the two positions that lie too close together for one.
export type Estimate =
  | { kind: 'estimate'; position: number; estimate: number; from: number; to: number }
  | { kind: 'tooClose'; position: number; other: number };

// A noted position on the scale of the operating system; anything else is none.
export function positionOf(text: string): number | null {
  const trimmed = text.trim();
  const value = Number(trimmed);
  return trimmed === '' || !Number.isFinite(value) || value < 0 || value > SCALE_END ? null : value;
}

const onScale = (position: number): number =>
  Math.min(SCALE_END, Math.max(0, Math.round(position)));

interface Positioned {
  position: number;
  peak: number;
}

// The rounds whose position lies on the scale.
function positioned(notes: readonly RoundNote[]): Positioned[] {
  const result: Positioned[] = [];
  for (const note of notes) {
    const position = positionOf(note.position);
    if (position !== null) {
      result.push({ position, peak: note.peak });
    }
  }
  return result;
}

// The estimate from an earlier round to the current one, assuming that the control is linear in dB
// between them: none where the level did not rise with the position or the change leads off the
// scale.
function between(
  reference: Positioned,
  current: Positioned,
  range: Range,
  change: Adjustment,
): Estimate | null {
  // Decibels per step of the control.
  const slope = (current.peak - reference.peak) / (current.position - reference.position);
  if (slope <= 0) {
    return null;
  }
  const after = (decibels: number): number => current.position + decibels / slope;
  const estimate = Math.round(
    after(change.direction === 'raise' ? change.decibels : -change.decibels),
  );
  if (estimate < 0 || estimate > SCALE_END) {
    return null;
  }
  return {
    kind: 'estimate',
    position: current.position,
    estimate,
    from: onScale(after(range.from - current.peak)),
    to: onScale(after(range.to - current.peak)),
  };
}

// The estimate for the newest round, from it and the newest earlier one at least MIN_APART away.
// None where the newest round has no position or no change to make (a clipped round hides its real
// level), or where no earlier round has a position.
export function estimateOf(
  notes: readonly RoundNote[],
  range: Range,
  change: Adjustment,
): Estimate | null {
  const current = notes.at(-1);
  if (current === undefined || change.direction === 'none' || change.atLeast) {
    return null;
  }
  const position = positionOf(current.position);
  if (position === null) {
    return null;
  }
  const earlier = positioned(notes.slice(0, -1));
  const last = earlier.at(-1);
  if (last === undefined) {
    return null;
  }
  const reference = earlier.findLast((note) => Math.abs(note.position - position) >= MIN_APART);
  if (reference === undefined) {
    return { kind: 'tooClose', position, other: last.position };
  }
  return between(reference, { position, peak: current.peak }, range, change);
}
