import { IDBFactory } from 'fake-indexeddb';

import type { Recording } from '../level/sample-tail';
import type { Profile } from '../profile/profile';
import { setProfileStorage } from '../profile/profile-store';
import type { StoredProfile } from '../profile/profile-store';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';

// Ten seconds of sound at 8 kHz: a sawtooth on the steps of 16-bit samples, so that the project file
// gives it back unchanged.
export function sampleRecording(): Recording {
  const samples = Float32Array.from(
    { length: 80_000 },
    (_, index) => ((index % 2000) - 1000) / 0x7f_ff,
  );
  return { sampleRate: 8000, samples };
}

// A profile as an adjustment leaves it, with the given changes.
export function sampleProfile(changes: Partial<Profile> = {}): Profile {
  return {
    device: 'Mikrofon (USB Audio Device)',
    gainPlace: 'os',
    peak: -8.4,
    mean: -19.2,
    snr: 39,
    controlPosition: '47',
    adjustedAt: '2026-12-08T13:36:00.000Z',
    recordings: { quiet: sampleRecording(), usual: sampleRecording(), loud: sampleRecording() },
    ...changes,
  };
}

// Gives the profile store an empty browser storage of its own, as a fresh browser has it.
export function emptyProfileStorage(): NamedStorage<StoredProfile> {
  const storage = createIndexedDbStorage<StoredProfile>(new IDBFactory(), 'test', 'profile');
  setProfileStorage(storage);
  return storage;
}
