// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import LevelValues from './LevelValues.vue';

function values(wrapper: ReturnType<typeof mount>): Record<string, string> {
  return Object.fromEntries(
    wrapper.findAll('dd').map((value) => [value.attributes('data-value') ?? '', value.text()]),
  );
}

describe('LevelValues', () => {
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    setActivePinia(createPinia());
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
  });

  it('names every value, with a dash for what is not measured yet', () => {
    expect(values(mount(LevelValues))).toEqual({
      heldPeak: '–',
      mean: '–',
      noiseFloor: '–',
      snr: '–',
      clips: '0',
      headroom: '–',
    });
  });

  it('shows the values of the speech and starts them afresh on request', async () => {
    const wrapper = mount(LevelValues);
    await useMicrophoneStore().start();
    tap.speak(3, -8.4, -19.2);
    await wrapper.vm.$nextTick();
    expect(values(wrapper)).toEqual({
      heldPeak: '−8,4 dBFS',
      mean: '−19,2 dBFS',
      noiseFloor: '−60 dBFS',
      snr: '41 dB',
      clips: '0',
      headroom: '8,4 dB',
    });
    await wrapper.get('[data-testid="reset-values"]').trigger('click');
    expect(values(wrapper).heldPeak).toBe('–');
  });
});
