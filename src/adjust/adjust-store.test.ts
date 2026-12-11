// @vitest-environment happy-dom
import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { APP_ID } from '../ui/app-info';

import { useAdjustStore } from './adjust-store';

const KEY = `${APP_ID}.gainPlace.usb`;

describe('useAdjustStore', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(fakeTap().open);
  });

  it('presets the control of the operating system, and no position of the control', () => {
    expect(useAdjustStore().gainPlace).toBe('os');
    expect(useAdjustStore().controlPosition).toBe('');
  });

  it('keeps what the user notes about the position of the control', () => {
    const adjust = useAdjustStore();
    adjust.noteControlPosition('47');
    expect(adjust.controlPosition).toBe('47');
  });

  it('keeps the choice with the measured microphone', async () => {
    const adjust = useAdjustStore();
    await useMicrophoneStore().start();
    adjust.chooseGainPlace('device');
    expect(adjust.gainPlace).toBe('device');
    expect(localStorage.getItem(KEY)).toBe('device');
  });

  it('brings back the choice of a microphone when it is measured again', async () => {
    localStorage.setItem(KEY, 'device');
    const adjust = useAdjustStore();
    expect(adjust.gainPlace).toBe('os');
    await useMicrophoneStore().start();
    await flushPromises();
    expect(adjust.gainPlace).toBe('device');
  });

  it('gives a microphone measured for the first time the choice on the screen', async () => {
    const adjust = useAdjustStore();
    adjust.chooseGainPlace('device');
    expect(localStorage.getItem(KEY)).toBeNull();
    await useMicrophoneStore().start();
    await flushPromises();
    expect(adjust.gainPlace).toBe('device');
    expect(localStorage.getItem(KEY)).toBe('device');
  });
});
