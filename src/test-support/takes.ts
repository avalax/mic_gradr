import type { Take, Takes } from '../level/round';

// A recording with speech at the given peak, with the given changes.
export function sampleTake(peak: number, changes: Partial<Take> = {}): Take {
  return {
    peak,
    mean: peak - 10,
    noiseFloor: -60,
    clips: 0,
    recording: { sampleRate: 8000, samples: new Float32Array(8) },
    ...changes,
  };
}

// The three recordings of a round at the given peaks; by default each lies in its range.
export function sampleTakes(quiet = -20, usual = -9, loud = -4.5): Takes {
  return { quiet: sampleTake(quiet), usual: sampleTake(usual), loud: sampleTake(loud) };
}
