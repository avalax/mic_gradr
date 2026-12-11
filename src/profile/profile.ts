import type { GainPlace } from '../adjust/adjust-store';
import type { Loudness } from '../level/round';
import type { Recording } from '../level/sample-tail';

// The three recordings of the round that completed the adjustment.
export type Recordings = Readonly<Record<Loudness, Recording>>;

// The one profile: with which setting the microphone lay in the target range. It comes into being
// with the completion of the adjustment and is replaced by the next one or by a loaded project.
export interface Profile {
  // The name of the microphone as the browser gave it; empty when it gave none.
  device: string;
  gainPlace: GainPlace;
  // The speech peak and the mean in dBFS, the signal-to-noise ratio in dB, at the completion.
  peak: number;
  mean: number | null;
  snr: number | null;
  // What the user noted about the control ("47", "Regler auf 2 Uhr"); empty when nothing.
  controlPosition: string;
  // When the adjustment was completed (ISO 8601).
  adjustedAt: string;
  // The recordings of the completing round; null when a project came without them.
  recordings: Recordings | null;
}
