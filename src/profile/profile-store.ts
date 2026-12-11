import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { useAdjustStore } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import { t } from '../lang';
import { snrOf } from '../level/round';
import { useMicrophoneStore } from '../microphone/microphone-store';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';
import { APP_ID } from '../ui/app-info';

import type { Profile } from './profile';

// The profile as the browser storage keeps it: under one fixed name, since there is only one. A
// profile kept before the rounds has no recordings of them.
export type StoredProfile = Omit<Profile, 'recordings'> & {
  name: typeof PROFILE_KEY;
  recordings?: Profile['recordings'];
};

// Only the entries of a profile: one kept before the rounds may hold entries that are gone.
function fromStored(stored: StoredProfile): Profile {
  return {
    device: stored.device,
    gainPlace: stored.gainPlace,
    peak: stored.peak,
    mean: stored.mean,
    snr: stored.snr,
    controlPosition: stored.controlPosition,
    adjustedAt: stored.adjustedAt,
    recordings: stored.recordings ?? null,
  };
}

const PROFILE_KEY = 'profile';

const holder: { storage: NamedStorage<StoredProfile> | null } = { storage: null };

// Swap point for tests; in operation the browser's IndexedDB is used.
export function setProfileStorage(next: NamedStorage<StoredProfile> | null): void {
  holder.storage = next;
}

function storage(): NamedStorage<StoredProfile> {
  holder.storage ??= createIndexedDbStorage(indexedDB, APP_ID, 'profile');
  return holder.storage;
}

// The one profile. It stays in the browser until the next adjustment is completed or a project is
// loaded.
export const useProfileStore = defineStore('profile', () => {
  const microphone = useMicrophoneStore();
  const adjust = useAdjustStore();
  const rounds = useRoundStore();
  const profile = shallowRef<Profile | null>(null);
  // A problem of the browser storage: the profile then only lasts as long as the page.
  const warningKey = ref<'loadFailed' | 'saveFailed' | null>(null);
  const warning = computed(() =>
    warningKey.value === null ? null : t(`profile.warnings.${warningKey.value}`),
  );

  async function load(): Promise<void> {
    try {
      // The store only ever holds the one profile.
      const [stored] = await storage().list();
      if (stored !== undefined) {
        profile.value = fromStored(stored);
      }
    } catch {
      // Blocked storage (private window, site data blocked): the app works without it.
      warningKey.value = 'loadFailed';
    }
  }

  // Makes the given profile the one profile and keeps it in the browser.
  async function adopt(next: Profile): Promise<void> {
    profile.value = next;
    warningKey.value = null;
    try {
      await storage().save({ name: PROFILE_KEY, ...next });
    } catch {
      warningKey.value = 'saveFailed';
    }
  }

  // A round whose three recordings lie in their ranges completes the adjustment and makes the
  // profile: the values of its usual recording, the place of the control, what the user noted about
  // it, and the three recordings.
  rounds.onComplete((completion) => {
    const { quiet, usual, loud } = completion.takes;
    void adopt({
      device: microphone.deviceLabel,
      gainPlace: adjust.gainPlace,
      peak: usual.peak,
      mean: usual.mean,
      snr: snrOf(usual),
      controlPosition: adjust.controlPosition.trim(),
      adjustedAt: new Date().toISOString(),
      recordings: { quiet: quiet.recording, usual: usual.recording, loud: loud.recording },
    });
  });

  return { profile, warning, load, adopt };
});
