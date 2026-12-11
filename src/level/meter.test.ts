import { describe, expect, it } from 'vitest';

import {
  addBlock,
  addSamples,
  emptyMeter,
  historyOf,
  readMeter,
  readTake,
  WINDOW_SECONDS,
} from './meter';
import type { Meter } from './meter';

const BLOCK_SECONDS = 0.02;
const amplitude = (decibels: number): number => 10 ** (decibels / 20);

// Blocks of 20 ms at the given levels in dBFS.
function feed(meter: Meter, seconds: number, peak: number, rms: number): Meter {
  let next = meter;
  for (let block = 0; block < Math.round(seconds / BLOCK_SECONDS); block += 1) {
    next = addBlock(next, { peak: amplitude(peak), rms: amplitude(rms) }, BLOCK_SECONDS);
  }
  return next;
}

// Speech as it comes: 140 ms of syllables, then 60 ms of pause at a noise floor of −60 dBFS.
function speak(meter: Meter, seconds: number, peak: number, rms: number): Meter {
  let next = meter;
  for (let syllable = 0; syllable < Math.round(seconds / 0.2); syllable += 1) {
    next = feed(feed(next, 0.14, peak, rms), 0.06, -57, -60);
  }
  return next;
}

describe('readMeter', () => {
  it('reads nothing before the first block', () => {
    expect(readMeter(emptyMeter())).toEqual({
      current: -Infinity,
      windowPeak: -Infinity,
      speechPeak: null,
      mean: null,
      noiseFloor: null,
      snr: null,
      clips: 0,
    });
  });

  it('reads peak, mean, noise floor and their distance from speech with pauses', () => {
    const readings = readMeter(speak(emptyMeter(), 5, -8, -20));
    expect(readings.speechPeak).toBeCloseTo(-8, 6);
    expect(readings.windowPeak).toBeCloseTo(-8, 6);
    expect(readings.mean).toBeCloseTo(-20, 6);
    expect(readings.noiseFloor).toBeCloseTo(-60, 6);
    expect(readings.snr).toBeCloseTo(40, 6);
    expect(readings.current).toBeCloseTo(-57, 6);
  });

  it('keeps the peak of the speech during a pause', () => {
    const meter = feed(speak(emptyMeter(), 3, -8, -20), 2, -57, -60);
    expect(readMeter(meter).speechPeak).toBeCloseTo(-8, 6);
  });

  it('follows the speech of the last seconds after a change of the control', () => {
    const meter = speak(speak(emptyMeter(), 2, -3, -15), 4, -10, -22);
    const readings = readMeter(meter);
    expect(readings.speechPeak).toBeCloseTo(-10, 6);
    expect(readings.windowPeak).toBeCloseTo(-3, 6);
  });

  it('forgets what lies further back than the window', () => {
    const meter = feed(speak(emptyMeter(), 3, -8, -20), WINDOW_SECONDS, -57, -60);
    const readings = readMeter(meter);
    expect(readings.speechPeak).toBeNull();
    expect(readings.mean).toBeNull();
    expect(readings.snr).toBeNull();
    expect(readings.windowPeak).toBeCloseTo(-57, 6);
  });

  it('counts a clipping once however long it lasts, also in the very first block', () => {
    let meter = feed(emptyMeter(), 0.1, 0, -6);
    meter = speak(meter, 1, -8, -20);
    meter = feed(meter, 0.04, 0, -6);
    expect(readMeter(meter).clips).toBe(2);
  });

  it('takes a muted input for silence, not for speech', () => {
    const readings = readMeter(feed(emptyMeter(), 2, -Infinity, -Infinity));
    expect(readings.noiseFloor).toBe(-Infinity);
    expect(readings.speechPeak).toBeNull();
    expect(readings.windowPeak).toBe(-Infinity);
  });
});

describe('readTake', () => {
  it('names the highest peak of the speech, its mean, the noise and the clippings', () => {
    let meter = speak(emptyMeter(), 3, -10, -20);
    meter = feed(meter, 0.2, -2, -12);
    meter = feed(meter, 0.04, 0, -6);
    const take = readTake(meter);
    expect(take.peak).toBeCloseTo(0, 6);
    expect(take.mean).toBeGreaterThan(-20);
    expect(take.noiseFloor).toBeCloseTo(-60, 0);
    expect(take.clips).toBe(1);
  });

  it('has no peak and no mean without speech', () => {
    expect(readTake(emptyMeter())).toEqual({ peak: null, mean: null, noiseFloor: null, clips: 0 });
  });
});

describe('addSamples', () => {
  it('measures the samples and advances by their length', () => {
    const meter = addSamples(emptyMeter(), new Float32Array(480).fill(0.5), 48_000);
    expect(meter.time).toBeCloseTo(0.01, 9);
    expect(readMeter(meter).current).toBeCloseTo(-6.02, 2);
  });
});

describe('historyOf', () => {
  it('divides the window into slots, oldest first, each with its highest peak', () => {
    let meter = feed(emptyMeter(), 5, -30, -40);
    meter = feed(meter, 5, -6, -20);
    const history = historyOf(meter, 10);
    expect(history).toHaveLength(10);
    expect(history[0]).toBeCloseTo(-30, 6);
    expect(history[4]).toBeCloseTo(-30, 6);
    expect(history[5]).toBeCloseTo(-6, 6);
    expect(history[9]).toBeCloseTo(-6, 6);
  });

  it('leaves the slots without a block at minus infinity', () => {
    const history = historyOf(feed(emptyMeter(), 2, -12, -20), 5);
    expect(history.slice(0, 4)).toEqual([-Infinity, -Infinity, -Infinity, -Infinity]);
    expect(history[4]).toBeCloseTo(-12, 6);
  });
});
