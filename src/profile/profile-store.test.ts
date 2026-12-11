// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdjustStore } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { failingStorage } from '../test-support/failing-storage';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { emptyProfileStorage, sampleProfile } from '../test-support/profiles';

import { setProfileStorage, useProfileStore } from './profile-store';
import type { StoredProfile } from './profile-store';

describe('useProfileStore', () => {
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    emptyProfileStorage();
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('has no profile before the first adjustment', async () => {
    const store = useProfileStore();
    await store.load();
    expect(store.profile).toBeNull();
    expect(store.warning).toBeNull();
  });

  // Records the three loudnesses of a round at the given peaks.
  function round(quiet: number, usual: number, loud: number): void {
    const rounds = useRoundStore();
    for (const peak of [quiet, usual, loud]) {
      rounds.record();
      tap.speak(5.2, peak, peak - 10.8);
    }
  }

  it('makes the profile when a round completes the adjustment, and keeps it in the browser', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-08T13:36:00Z') });
    const storage = emptyProfileStorage();
    const store = useProfileStore();
    const adjust = useAdjustStore();
    adjust.chooseGainPlace('device');
    adjust.noteControlPosition('  Regler auf 2 Uhr ');
    await useMicrophoneStore().start();
    round(-14, -2, -1);
    await flushPromises();
    expect(store.profile).toBeNull();
    useRoundStore().again();
    round(-20, -8.4, -4.5);
    await flushPromises();
    expect(store.profile).toMatchObject({
      device: 'Mikrofon (USB Audio Device)',
      gainPlace: 'device',
      controlPosition: 'Regler auf 2 Uhr',
      adjustedAt: '2026-12-08T13:36:00.000Z',
    });
    expect(store.profile?.peak).toBeCloseTo(-8.4, 6);
    expect(store.profile?.mean).toBeCloseTo(-19.2, 6);
    // The three recordings of the round, at the sample rate of the reading.
    expect(store.profile?.recordings?.usual.sampleRate).toBe(48_000);
    expect(store.profile?.recordings?.loud.samples).toHaveLength(240_000);
    expect(await storage.list()).toEqual([{ name: 'profile', ...store.profile }]);
  });

  it('keeps an infinite signal-to-noise ratio as not measured', async () => {
    const store = useProfileStore();
    await useMicrophoneStore().start();
    const rounds = useRoundStore();
    for (const peak of [-20, -8, -4.5]) {
      rounds.record();
      for (let syllable = 0; syllable < 27; syllable += 1) {
        tap.feed(0.14, peak, peak - 12);
        tap.feed(0.06, -Infinity, -Infinity);
      }
    }
    await flushPromises();
    expect(store.profile?.snr).toBeNull();
  });

  it('brings back the profile kept in the browser', async () => {
    await useProfileStore().adopt(sampleProfile());
    setActivePinia(createPinia());
    const again = useProfileStore();
    await again.load();
    expect(again.profile).toEqual(sampleProfile());
  });

  it('brings back a profile kept before the rounds, without recordings and without what is gone', async () => {
    const storage = emptyProfileStorage();
    const { recordings: _recordings, ...values } = sampleProfile();
    await storage.save({
      name: 'profile',
      ...values,
      recording: { sampleRate: 1 },
    } as StoredProfile);
    const store = useProfileStore();
    await store.load();
    expect(store.profile).toEqual(sampleProfile({ recordings: null }));
  });

  it('names what the browser storage refused and keeps the profile for the page', async () => {
    setProfileStorage(failingStorage());
    const store = useProfileStore();
    await store.load();
    expect(store.warning).toBe('Das Profil konnte nicht aus dem Browserspeicher gelesen werden.');
    await store.adopt(sampleProfile());
    expect(store.profile).toEqual(sampleProfile());
    expect(store.warning).toContain('nicht im Browserspeicher gespeichert');
  });

  it('uses the IndexedDB of the browser unless a test swaps it', async () => {
    setProfileStorage(null);
    vi.stubGlobal('indexedDB', new IDBFactory());
    await useProfileStore().adopt(sampleProfile());
    setActivePinia(createPinia());
    const again = useProfileStore();
    await again.load();
    expect(again.profile).toEqual(sampleProfile());
  });
});
