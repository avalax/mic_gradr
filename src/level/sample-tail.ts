import { measureSamples, toDecibels } from './decibel';

// The newest samples of a measurement, at most a fixed number of seconds: the source of the sound
// recording. Pure logic; the samples go into a ring, so that each block costs only its own length.

// A piece of sound: mono samples between −1 and 1 at the given sample rate.
export interface Recording {
  sampleRate: number;
  samples: Float32Array;
}

// The time a level of the meter spans: the 4096 samples of the analyser at 48 kHz.
const LEVEL_SPAN_SECONDS = 0.085;

// The peak of a recording in the span before the given second, in dBFS, as the meter would have read
// it there: the level of a recording while it plays.
export function peakAt(recording: Recording, seconds: number): number {
  const end = Math.round(seconds * recording.sampleRate);
  const start = Math.max(0, end - Math.round(LEVEL_SPAN_SECONDS * recording.sampleRate));
  return toDecibels(measureSamples(recording.samples.subarray(start, end)).peak);
}

export interface SampleTail {
  readonly sampleRate: number;
  // Adds the samples of a block; the oldest ones drop out once the tail is full.
  push: (samples: Float32Array) => void;
  // The newest samples of at most the given seconds, oldest first.
  latest: (seconds: number) => Recording;
}

export function createSampleTail(sampleRate: number, seconds: number): SampleTail {
  const capacity = Math.round(sampleRate * seconds);
  const ring = new Float32Array(capacity);
  // Where the next sample goes, and how many the ring holds.
  let end = 0;
  let filled = 0;
  return {
    sampleRate,
    push(samples) {
      const part = samples.subarray(Math.max(0, samples.length - capacity));
      const head = Math.min(part.length, capacity - end);
      ring.set(part.subarray(0, head), end);
      ring.set(part.subarray(head), 0);
      end = (end + part.length) % capacity;
      filled = Math.min(capacity, filled + part.length);
    },
    latest(wanted) {
      const count = Math.min(filled, Math.round(sampleRate * wanted));
      const start = (end - count + capacity) % capacity;
      const first = ring.subarray(start, Math.min(capacity, start + count));
      const samples = new Float32Array(count);
      samples.set(first);
      samples.set(ring.subarray(0, count - first.length), first.length);
      return { sampleRate, samples };
    },
  };
}
