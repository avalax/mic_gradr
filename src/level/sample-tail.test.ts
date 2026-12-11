import { describe, expect, it } from 'vitest';

import { createSampleTail } from './sample-tail';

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
