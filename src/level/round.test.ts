import { describe, expect, it } from 'vitest';

import { sampleTake, sampleTakes } from '../test-support/takes';

import { judgeRound, placeOf, rangeOf, snrOf } from './round';
import type { Takes } from './round';
import { SPEECH_TARGET } from './verdict';

describe('rangeOf', () => {
  it('gives each loudness its range around the target', () => {
    expect(rangeOf('quiet', SPEECH_TARGET, -56)).toEqual({ from: -36, to: -12 });
    expect(rangeOf('usual', SPEECH_TARGET, -56)).toEqual({ from: -12, to: -6 });
    expect(rangeOf('loud', SPEECH_TARGET, -56)).toEqual({ from: -6, to: -3 });
    expect(rangeOf('quiet', SPEECH_TARGET, null).from).toBe(-Infinity);
  });
});

describe('placeOf', () => {
  it('places a peak below, inside or above its range, and a clipped one as clipped', () => {
    const range = { from: -12, to: -6 };
    expect(placeOf(sampleTake(-20), range)).toBe('below');
    expect(placeOf(sampleTake(-9), range)).toBe('inside');
    expect(placeOf(sampleTake(-2), range)).toBe('above');
    expect(placeOf(sampleTake(-9, { clips: 1 }), range)).toBe('clipped');
  });
});

describe('snrOf', () => {
  it('names the distance of the mean from the noise, where both are finite', () => {
    expect(snrOf(sampleTake(-9, { mean: -19, noiseFloor: -60 }))).toBe(41);
    expect(snrOf(sampleTake(-9, { noiseFloor: -Infinity }))).toBeNull();
    expect(snrOf(sampleTake(-9, { mean: null }))).toBeNull();
    expect(snrOf(sampleTake(-9, { noiseFloor: null }))).toBeNull();
  });
});

describe('judgeRound', () => {
  const judge = (takes: Takes) => judgeRound(takes, SPEECH_TARGET);

  it('completes the adjustment when every recording lies in its range', () => {
    const result = judge(sampleTakes());
    expect(result.verdict).toBe('inTarget');
    expect(result.places).toEqual({ quiet: 'inside', usual: 'inside', loud: 'inside' });
    expect(result.ranges.quiet).toEqual({ from: -40, to: -12 });
    expect(result.change).toEqual({ direction: 'none', decibels: 0, atLeast: false });
    expect(result.retake).toBeNull();
  });

  it('lowers a clipped round at least by what lies above the limit or the middle', () => {
    const clipped = { ...sampleTakes(-14, -1, 0), loud: sampleTake(0, { clips: 2 }) };
    expect(judge(clipped)).toMatchObject({
      verdict: 'clipping',
      change: { direction: 'lower', decibels: 8, atLeast: true },
    });
    const barely = { ...sampleTakes(-20, -9, -3), loud: sampleTake(-3, { clips: 1 }) };
    expect(judge(barely).change).toEqual({ direction: 'lower', decibels: 1, atLeast: true });
  });

  it('moves the usual peak to the middle, as far as the loud one stays below the limit', () => {
    expect(judge(sampleTakes(-17, -4, -1.2))).toMatchObject({
      verdict: 'tooHigh',
      change: { direction: 'lower', decibels: 5, atLeast: false },
    });
    expect(judge(sampleTakes(-31, -20, -14.5))).toMatchObject({
      verdict: 'tooLow',
      change: { direction: 'raise', decibels: 11, atLeast: false },
    });
    expect(judge(sampleTakes(-31, -20, -8)).change).toEqual({
      direction: 'raise',
      decibels: 5,
      atLeast: false,
    });
    // A loud recording above the limit is too high even with the usual one in its range.
    expect(judge(sampleTakes(-20, -9, -2)).verdict).toBe('tooHigh');
  });

  it('changes nothing where the limit leaves no room', () => {
    expect(judge(sampleTakes(-31, -20, -3))).toMatchObject({
      verdict: 'tooLow',
      change: { direction: 'none', decibels: 0, atLeast: false },
    });
  });

  it('names a quiet recording too close to the noise', () => {
    const noisy = { ...sampleTakes(), quiet: sampleTake(-26, { noiseFloor: -40 }) };
    expect(judge(noisy)).toMatchObject({ verdict: 'noiseTooHigh', retake: null });
  });

  it('asks for the recording that was read too loud or too quiet', () => {
    expect(judge(sampleTakes(-10, -9, -4.5))).toMatchObject({ verdict: 'retake', retake: 'quiet' });
    expect(judge(sampleTakes(-20, -9, -8))).toMatchObject({ verdict: 'retake', retake: 'loud' });
  });
});
