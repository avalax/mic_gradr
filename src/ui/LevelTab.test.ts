// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import LevelTab from './LevelTab.vue';

describe('LevelTab', () => {
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    setActivePinia(createPinia());
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
  });

  it('explains the tab and leads to the tab for changing the level', async () => {
    const wrapper = mount(LevelTab);
    expect(wrapper.get('aside').text()).toContain('der Mittelwert zwischen −24 und −16 dBFS');
    const link = wrapper.get('[data-testid="goto-adjust"]');
    expect(link.text()).toBe('Aussteuern');
    await link.trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['adjust']]);
  });

  it('shows verdict, peak, mean, history and values of the running measurement', async () => {
    const wrapper = mount(LevelTab);
    expect(wrapper.find('[data-testid="stage-placeholder"]').exists()).toBe(true);
    await useMicrophoneStore().start();
    tap.speak(3, -8, -19);
    await flushPromises();
    expect(wrapper.get('[data-testid="verdict"]').text()).toBe('Pegel im Zielbereich');
    expect(wrapper.get('[data-testid="mean-value"]').text()).toBe('−19,0 dBFS');
    expect(wrapper.find('[data-testid="level-history"]').exists()).toBe(true);
    expect(wrapper.get('[data-value="heldPeak"]').text()).toBe('−8,0 dBFS');
  });
});
