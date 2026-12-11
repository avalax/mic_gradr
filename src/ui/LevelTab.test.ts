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
    localStorage.clear();
    setActivePinia(createPinia());
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
  });

  it('explains the tab and leads to the tab for changing the level', async () => {
    const wrapper = mount(LevelTab);
    expect(wrapper.get('aside').text()).toContain('Hier wird die fertige Aussteuerung geprüft.');
    expect(wrapper.get('aside').text()).toContain('der Mittelwert zwischen −24 und −16 dBFS');
    expect(wrapper.get('aside').text()).toContain(
      'Aufgezeichnet werden allein die drei Aufnahmen; die der letzten Runde behält das Profil.',
    );
    const link = wrapper.get('[data-testid="goto-adjust"]');
    expect(link.text()).toBe('Aussteuern');
    await link.trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['adjust']]);
  });

  it('follows the target range of the settings in its text and its verdict', async () => {
    const wrapper = mount(LevelTab);
    const microphone = useMicrophoneStore();
    await microphone.start();
    tap.speak(3, -8, -19);
    microphone.setTarget({ peak: { from: -20, to: -14 }, mean: { from: -32, to: -24 } });
    await flushPromises();
    expect(wrapper.get('aside').text()).toContain(
      'zwischen −20 und −14 dBFS, der Mittelwert zwischen −32 und −24 dBFS',
    );
    expect(wrapper.get('[data-testid="verdict"]').text()).toBe('Pegel zu hoch');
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
    expect(wrapper.get('[data-testid="stage-hint"]').text()).toBe(
      'Sprich in üblicher Lautstärke und im üblichen Abstand zum Mikrofon.',
    );
    expect(wrapper.find('[data-testid="advice"]').exists()).toBe(false);
  });

  it('names what is wrong under the meter', async () => {
    const wrapper = mount(LevelTab);
    await useMicrophoneStore().start();
    tap.speak(3, -23, -35);
    await flushPromises();
    expect(wrapper.get('[data-testid="advice"]').text()).toContain(
      'Die Spitzen liegen 11,0 dB unter dem Zielbereich.',
    );
  });

  it('names the signal-to-noise ratio when the noise is too high', async () => {
    const wrapper = mount(LevelTab);
    await useMicrophoneStore().start();
    for (let syllable = 0; syllable < 15; syllable += 1) {
      tap.feed(0.14, -8, -20);
      tap.feed(0.06, -30, -32);
    }
    await flushPromises();
    expect(wrapper.get('[data-testid="verdict"]').text()).toBe('Rauschabstand zu gering');
    expect(wrapper.get('[data-testid="peak-value"]').text()).toMatch(/^\d+ dB$/);
    expect(wrapper.get('[data-testid="advice"]').text()).toContain(
      'Grundrauschen aber bei −32 dBFS',
    );
  });
});
