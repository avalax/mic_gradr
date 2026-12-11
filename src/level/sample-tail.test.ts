import { describe, expect, it } from 'vitest';

import { createSampleTail, peakAt } from './sample-tail';

const block = (...values: number[]): Float32Array => Float32Array.from(values);
const values = (samples: Float32Array): number[] => [...samples];

describe('createSampleTail', () => {
  it('gives the newest samples of at most the wanted seconds, oldest first', () => {
    // Ten samples per second, four seconds at most.
    const tail = createSampleTail(10, 0.4);
    expect(tail.sampleRate).toBe(10);
    expect(values(tail.latest(1).samples)).toEqual([]);
    tail.push(block(1, 2));
    expect(values(tail.latest(1).samples)).toEqual([1, 2]);
    tail.push(block(3, 4, 5));
    expect(values(tail.latest(1).samples)).toEqual([2, 3, 4, 5]);
    expect(values(tail.latest(0.2).samples)).toEqual([4, 5]);
    tail.push(block(6));
    expect(tail.latest(0.4)).toEqual({ sampleRate: 10, samples: block(3, 4, 5, 6) });
  });

  it('keeps only the end of a block longer than the tail', () => {
    const tail = createSampleTail(10, 0.3);
    tail.push(block(1));
    tail.push(block(2, 3, 4, 5, 6));
    expect(values(tail.latest(1).samples)).toEqual([4, 5, 6]);
  });
});

describe('peakAt', () => {
  it('reads the peak of the 85 ms before a moment of the recording, as the meter would', () => {
    // 100 samples per second: the span holds 9 of them.
    const samples = new Float32Array(100);
    samples[10] = 0.5;
    samples[40] = -0.1;
    const recording = { sampleRate: 100, samples };
    expect(peakAt(recording, 0.15)).toBeCloseTo(-6.02, 2);
    expect(peakAt(recording, 0.2)).toBe(-Infinity);
    expect(peakAt(recording, 0.45)).toBeCloseTo(-20, 6);
    expect(peakAt(recording, 0)).toBe(-Infinity);
  });
});
