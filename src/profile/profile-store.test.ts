// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdjustStore } from '../adjust/adjust-store';
import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { failingStorage } from '../test-support/failing-storage';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { emptyProfileStorage, sampleProfile } from '../test-support/profiles';

import { setProfileStorage, useProfileStore } from './profile-store';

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

  it('makes the profile when the adjustment is completed, and keeps it in the browser', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-08T13:36:00Z') });
    const storage = emptyProfileStorage();
    const store = useProfileStore();
    const adjust = useAdjustStore();
    adjust.chooseGainPlace('device');
    adjust.noteControlPosition('  Regler auf 2 Uhr ');
    await useMicrophoneStore().start();
    tap.speak(9, -8.4, -19.2);
    expect(store.profile).toBeNull();
    tap.speak(2, -8.4, -19.2);
    await flushPromises();
    expect(store.profile).toMatchObject({
      device: 'Mikrofon (USB Audio Device)',
      gainPlace: 'device',
      controlPosition: 'Regler auf 2 Uhr',
      adjustedAt: '2026-12-08T13:36:00.000Z',
    });
    expect(store.profile?.peak).toBeCloseTo(-8.4, 6);
    // The sound of the last 10 s, at the sample rate of the reading.
    expect(store.profile?.recording?.sampleRate).toBe(48_000);
    expect(store.profile?.recording?.samples).toHaveLength(480_000);
    expect(store.profile?.mean).toBeCloseTo(-19.2, 6);
    expect(await storage.list()).toEqual([{ name: 'profile', ...store.profile }]);

    // A later note does not change the profile; the next completion makes a new one.
    adjust.noteControlPosition('50');
    expect(store.profile?.controlPosition).toBe('Regler auf 2 Uhr');
    tap.speak(4, -2, -14);
    tap.speak(16, -8.4, -19.2);
    await flushPromises();
    expect(store.profile?.controlPosition).toBe('50');
  });

  it('keeps an infinite signal-to-noise ratio as not measured', async () => {
    const store = useProfileStore();
    await useMicrophoneStore().start();
    for (let syllable = 0; syllable < 60; syllable += 1) {
      tap.feed(0.14, -8, -20);
      tap.feed(0.06, -Infinity, -Infinity);
    }
    expect(useMicrophoneStore().readings.snr).toBe(Infinity);
    expect(store.profile?.snr).toBeNull();
  });

  it('brings back the profile kept in the browser', async () => {
    await useProfileStore().adopt(sampleProfile());
    setActivePinia(createPinia());
    const again = useProfileStore();
    await again.load();
    expect(again.profile).toEqual(sampleProfile());
  });

  it('brings back a profile kept before there were sound recordings, without one', async () => {
    const storage = emptyProfileStorage();
    const { recording: _recording, ...values } = sampleProfile();
    await storage.save({ name: 'profile', ...values });
    const store = useProfileStore();
    await store.load();
    expect(store.profile).toEqual(sampleProfile({ recording: null }));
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
