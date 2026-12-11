import { IDBFactory } from 'fake-indexeddb';

import type { Profile } from '../profile/profile';
import { setProfileStorage } from '../profile/profile-store';
import type { StoredProfile } from '../profile/profile-store';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';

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
    ...changes,
  };
}

// Gives the profile store an empty browser storage of its own, as a fresh browser has it.
export function emptyProfileStorage(): NamedStorage<StoredProfile> {
  const storage = createIndexedDbStorage<StoredProfile>(new IDBFactory(), 'test', 'profile');
  setProfileStorage(storage);
  return storage;
}
