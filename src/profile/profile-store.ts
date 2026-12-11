import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';

import { useAdjustStore } from '../adjust/adjust-store';
import { t } from '../lang';
import { useMicrophoneStore } from '../microphone/microphone-store';
import { createIndexedDbStorage } from '../storage/indexed-db';
import type { NamedStorage } from '../storage/indexed-db';
import { APP_ID } from '../ui/app-info';

import type { Profile } from './profile';

// The profile as the browser storage keeps it: under one fixed name, since there is only one. A
// profile kept before there were sound recordings has none.
export type StoredProfile = Omit<Profile, 'recording'> & {
  name: typeof PROFILE_KEY;
  recording?: Profile['recording'];
};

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
        const { name: _name, recording = null, ...rest } = stored;
        profile.value = { ...rest, recording };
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

  // The completion of the adjustment makes the profile: the values of the moment, the place of the
  // control and what the user noted about it. The watch runs with the block that completes it, so
  // that the values are the ones of that moment. Pauses of digital silence give an infinite
  // signal-to-noise ratio, which no JSON file can hold; the profile keeps it as not measured.
  watch(
    () => microphone.adjusted,
    (adjusted) => {
      const { speechPeak, mean, snr } = microphone.readings;
      if (!adjusted || speechPeak === null) {
        return;
      }
      void adopt({
        device: microphone.deviceLabel,
        gainPlace: adjust.gainPlace,
        peak: speechPeak,
        mean,
        snr: Number.isFinite(snr) ? snr : null,
        controlPosition: adjust.controlPosition.trim(),
        adjustedAt: new Date().toISOString(),
        recording: microphone.recording(),
      });
    },
    { flush: 'sync' },
  );

  return { profile, warning, load, adopt };
});
