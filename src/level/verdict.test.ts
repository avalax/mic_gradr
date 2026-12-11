import { describe, expect, it } from 'vitest';

import type { Readings } from './meter';
import { adjustment, distanceTo, isValidTarget, judge, SPEECH_TARGET } from './verdict';
import type { TargetRange } from './verdict';

// Readings of speech in the target range; each test changes what it is about.
function readings(changes: Partial<Readings> = {}): Readings {
  return {
    current: -20,
    windowPeak: -8,
    speechPeak: -8,
    mean: -19,
    noiseFloor: -58,
    snr: 39,
    clips: 0,
    ...changes,
  };
}

describe('judge', () => {
  it('finds the level in the target range', () => {
    expect(judge(readings(), SPEECH_TARGET)).toBe('inTarget');
  });

  it('names a silent input and an input without speech', () => {
    expect(judge(readings({ windowPeak: -Infinity, speechPeak: null }), SPEECH_TARGET)).toBe(
      'noSignal',
    );
    expect(judge(readings({ windowPeak: -55, speechPeak: null }), SPEECH_TARGET)).toBe('noSpeech');
  });

  it('cannot judge a signal the browser processed, unless there is no signal at all', () => {
    expect(judge(readings({ speechPeak: -2.6 }), SPEECH_TARGET, 'processed')).toBe('unreliable');
    expect(judge(readings({ windowPeak: -Infinity }), SPEECH_TARGET, 'processed')).toBe('noSignal');
  });

  it('puts clipping before the position of the peaks', () => {
    expect(judge(readings({ clips: 3, speechPeak: -8 }), SPEECH_TARGET)).toBe('clipping');
  });

  it('judges the peaks against the edges of the target range', () => {
    expect(judge(readings({ speechPeak: -2.6 }), SPEECH_TARGET)).toBe('tooHigh');
    expect(judge(readings({ speechPeak: -23 }), SPEECH_TARGET)).toBe('tooLow');
    expect(judge(readings({ speechPeak: -6 }), SPEECH_TARGET)).toBe('inTarget');
    expect(judge(readings({ speechPeak: -12 }), SPEECH_TARGET)).toBe('inTarget');
  });

  it('names the noise only once the level is right', () => {
    expect(judge(readings({ snr: 21 }), SPEECH_TARGET)).toBe('noiseTooHigh');
    expect(judge(readings({ snr: 21, speechPeak: -23 }), SPEECH_TARGET)).toBe('tooLow');
  });

  it('follows a changed target range', () => {
    const singing: TargetRange = { peak: { from: -18, to: -10 }, mean: { from: -30, to: -20 } };
    expect(judge(readings({ speechPeak: -8 }), singing)).toBe('tooHigh');
  });
});

describe('distanceTo', () => {
  it('measures how far a level lies above or below a range', () => {
    expect(distanceTo(-2.6, SPEECH_TARGET.peak)).toBeCloseTo(3.4, 6);
    expect(distanceTo(-23, SPEECH_TARGET.peak)).toBe(-11);
    expect(distanceTo(-9, SPEECH_TARGET.peak)).toBe(0);
  });
});

describe('adjustment', () => {
  it('moves the peaks to the middle of the target range, in whole dB', () => {
    expect(adjustment(readings({ speechPeak: -2.6 }), SPEECH_TARGET)).toEqual({
      direction: 'lower',
      decibels: 6,
      atLeast: false,
    });
    expect(adjustment(readings({ speechPeak: -23 }), SPEECH_TARGET)).toEqual({
      direction: 'raise',
      decibels: 14,
      atLeast: false,
    });
  });

  it('lowers a clipped signal at least by the reserve above the target', () => {
    expect(adjustment(readings({ clips: 1, speechPeak: 0 }), SPEECH_TARGET)).toEqual({
      direction: 'lower',
      decibels: 6,
      atLeast: true,
    });
    const toFullScale = { ...SPEECH_TARGET, peak: { from: -6, to: 0 } };
    expect(adjustment(readings({ clips: 1, speechPeak: 0 }), toFullScale).decibels).toBe(1);
  });

  it('changes nothing in the target range, with too much noise or without speech', () => {
    const none = { direction: 'none', decibels: 0, atLeast: false };
    expect(adjustment(readings(), SPEECH_TARGET)).toEqual(none);
    expect(adjustment(readings({ snr: 21 }), SPEECH_TARGET)).toEqual(none);
    expect(adjustment(readings({ speechPeak: -2.6 }), SPEECH_TARGET, 'processed')).toEqual(none);
    expect(adjustment(readings({ windowPeak: -55, speechPeak: null }), SPEECH_TARGET)).toEqual(
      none,
    );
  });
});

describe('isValidTarget', () => {
  const peaks = (from: number, to: number): TargetRange => ({
    ...SPEECH_TARGET,
    peak: { from, to },
  });
  const means = (from: number, to: number): TargetRange => ({
    ...SPEECH_TARGET,
    mean: { from, to },
  });

  it('accepts whole dB on the scale of the meters, each range rising', () => {
    expect(isValidTarget(SPEECH_TARGET)).toBe(true);
    expect(isValidTarget(peaks(-60, 0))).toBe(true);
  });

  it('refuses levels off the scale, fractions, missing numbers and empty ranges', () => {
    expect(isValidTarget(peaks(-61, -6))).toBe(false);
    expect(isValidTarget(peaks(-12, 1))).toBe(false);
    expect(isValidTarget(peaks(-12.5, -6))).toBe(false);
    expect(isValidTarget(peaks(NaN, -6))).toBe(false);
    expect(isValidTarget(peaks(-6, -6))).toBe(false);
    expect(isValidTarget(means(-16, -24))).toBe(false);
  });
});
