// Levels in decibels relative to full scale (dBFS) and the scale every meter of the app shares. Pure
// logic without Vue and without the browser.

// The scale of every meter runs from this level to 0 dBFS.
export const SCALE_FLOOR_DB = -60;

// The level of an amplitude between 0 and 1: 0 dBFS at full scale, minus infinity for silence.
export function toDecibels(amplitude: number): number {
  return 20 * Math.log10(amplitude);
}

// The position of a level on the scale, in percent from its floor; levels outside stay at the ends.
export function scalePosition(decibels: number): number {
  const percent = ((decibels - SCALE_FLOOR_DB) / -SCALE_FLOOR_DB) * 100;
  return Math.min(100, Math.max(0, percent));
}

export interface SampleLevels {
  // The highest absolute amplitude, between 0 and 1.
  peak: number;
  // The root mean square of the amplitudes, between 0 and 1.
  rms: number;
}

// Peak and RMS of one block of samples as the browser delivers them (between −1 and 1).
export function measureSamples(samples: Float32Array): SampleLevels {
  let peak = 0;
  let squares = 0;
  for (const sample of samples) {
    peak = Math.max(peak, Math.abs(sample));
    squares += sample * sample;
  }
  return { peak, rms: samples.length === 0 ? 0 : Math.sqrt(squares / samples.length) };
}
