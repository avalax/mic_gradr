import { describe, expect, it } from 'vitest';

import type { Adjustment } from '../level/verdict';

import { estimateOf, positionOf } from './estimate';
import type { RoundNote } from './estimate';

const TARGET = { from: -12, to: -6 };
const LOWER_5: Adjustment = { direction: 'lower', decibels: 5, atLeast: false };

const note = (round: number, position: string, peak: number): RoundNote => ({
  round,
  position,
  peak,
});

describe('positionOf', () => {
  it('reads a position on the scale from 0 to 100, and nothing else', () => {
    expect(positionOf(' 47 ')).toBe(47);
    expect(positionOf('0')).toBe(0);
    expect(positionOf('100')).toBe(100);
    expect(positionOf('')).toBeNull();
    expect(positionOf('101')).toBeNull();
    expect(positionOf('-1')).toBeNull();
    expect(positionOf('2 Uhr')).toBeNull();
  });
});

describe('estimateOf', () => {
  it('estimates the position of the change and the positions of the target range', () => {
    // 20 steps lowered the peak by 3 dB: 0.15 dB per step.
    const notes = [note(1, '100', -1), note(2, '80', -4)];
    expect(estimateOf(notes, TARGET, LOWER_5)).toEqual({
      kind: 'estimate',
      position: 80,
      estimate: 47,
      from: 27,
      to: 67,
    });
    const raise: Adjustment = { direction: 'raise', decibels: 6, atLeast: false };
    expect(estimateOf([note(1, '30', -21), note(2, '50', -15)], TARGET, raise)).toMatchObject({
      estimate: 70,
      from: 60,
      to: 80,
    });
  });

  it('takes the newest earlier round far enough away, and keeps the range on the scale', () => {
    const notes = [note(1, '100', -1), note(2, '60', -7), note(3, '55', -8)];
    expect(estimateOf(notes, TARGET, LOWER_5)).toMatchObject({ estimate: 23, from: 29, to: 68 });
    const steep = [note(1, '10', -30), note(2, '30', -10)];
    expect(estimateOf(steep, TARGET, LOWER_5)).toMatchObject({ estimate: 25, from: 28, to: 34 });
    const end = [note(1, '0', -20), note(2, '10', -16)];
    const raise: Adjustment = { direction: 'raise', decibels: 7, atLeast: false };
    expect(estimateOf(end, { from: -60, to: -2 }, raise)).toMatchObject({ from: 0, to: 45 });
  });

  it('names two positions that lie too close together', () => {
    const notes = [note(1, '100', -1), note(2, '95', -1.6)];
    expect(estimateOf(notes, TARGET, LOWER_5)).toEqual({
      kind: 'tooClose',
      position: 95,
      other: 100,
    });
  });

  it('gives none without two positions, a change or a level that rose with the position', () => {
    expect(estimateOf([], TARGET, LOWER_5)).toBeNull();
    expect(estimateOf([note(1, '80', -4)], TARGET, LOWER_5)).toBeNull();
    expect(estimateOf([note(1, '', -1), note(2, '80', -4)], TARGET, LOWER_5)).toBeNull();
    expect(estimateOf([note(1, '100', -1), note(2, '2 Uhr', -4)], TARGET, LOWER_5)).toBeNull();
    const notes = [note(1, '100', -1), note(2, '80', -4)];
    const none: Adjustment = { direction: 'none', decibels: 0, atLeast: false };
    expect(estimateOf(notes, TARGET, none)).toBeNull();
    const clipped: Adjustment = { direction: 'lower', decibels: 8, atLeast: true };
    expect(estimateOf(notes, TARGET, clipped)).toBeNull();
    expect(estimateOf([note(1, '100', -6), note(2, '80', -4)], TARGET, LOWER_5)).toBeNull();
    // A change that leads off the scale.
    const big: Adjustment = { direction: 'lower', decibels: 20, atLeast: false };
    expect(estimateOf(notes, TARGET, big)).toBeNull();
    const raise: Adjustment = { direction: 'raise', decibels: 20, atLeast: false };
    expect(estimateOf(notes, TARGET, raise)).toBeNull();
  });
});
