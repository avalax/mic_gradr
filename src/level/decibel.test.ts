import { describe, expect, it } from 'vitest';

import { measureSamples, scalePosition, toDecibels } from './decibel';

describe('toDecibels', () => {
  it('puts full scale at 0 dBFS, half of it near −6 and silence at minus infinity', () => {
    expect(toDecibels(1)).toBe(0);
    expect(toDecibels(0.5)).toBeCloseTo(-6.02, 2);
    expect(toDecibels(0)).toBe(-Infinity);
  });
});

describe('scalePosition', () => {
  it('runs from −60 dBFS at 0 % to 0 dBFS at 100 %', () => {
    expect(scalePosition(-60)).toBe(0);
    expect(scalePosition(-12)).toBe(80);
    expect(scalePosition(-6)).toBe(90);
    expect(scalePosition(0)).toBe(100);
  });

  it('keeps levels outside the scale at its ends', () => {
    expect(scalePosition(-90)).toBe(0);
    expect(scalePosition(-Infinity)).toBe(0);
    expect(scalePosition(3)).toBe(100);
  });
});

describe('measureSamples', () => {
  it('finds the highest absolute amplitude and the root mean square', () => {
    const levels = measureSamples(new Float32Array([0.5, -1, 0]));
    expect(levels.peak).toBe(1);
    expect(levels.rms).toBeCloseTo(Math.sqrt(1.25 / 3), 6);
  });

  it('measures nothing in an empty block', () => {
    expect(measureSamples(new Float32Array(0))).toEqual({ peak: 0, rms: 0 });
  });
});
