// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import AdjustTab from './AdjustTab.vue';

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('AdjustTab', () => {
  let microphone: ReturnType<typeof fakeMicrophone>;
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    setActivePinia(createPinia());
    microphone = fakeMicrophone();
    tap = fakeTap();
    setMicrophoneApi(microphone.api);
    setLevelTap(tap.open);
  });

  const band = (wrapper: ReturnType<typeof mount>) =>
    wrapper.get('[data-testid="stage-band"]').text();

  it('explains the tab and waits for the measurement', () => {
    const wrapper = mount(AdjustTab);
    expect(wrapper.get('aside').text()).toContain('zwischen −12 und −6 dBFS');
    expect(band(wrapper)).toBe('Keine Messung');
    expect(wrapper.get('[data-testid="stage-placeholder"]').text()).toBe(
      'Für die Messung ist der Zugriff auf das Mikrofon erforderlich.',
    );
  });

  it('shows the verdict, the peak and the meter of the running measurement', async () => {
    const wrapper = mount(AdjustTab);
    const started = useMicrophoneStore().start();
    await flushPromises();
    expect(band(wrapper)).toBe('Messung läuft · Mikrofon (USB Audio Device)');
    expect(wrapper.get('[data-testid="verdict"]').text()).toBe('Kein Signal');
    expect(wrapper.get('[data-testid="peak-value"]').text()).toBe('−∞ dBFS Spitze');
    tap.speak(3, -2.6, -15);
    await flushPromises();
    expect(wrapper.get('[data-testid="verdict"]').text()).toBe('Pegel zu hoch');
    expect(wrapper.get('[data-testid="verdict"] span').classes()).toContain('bg-[#c9962a]');
    expect(wrapper.get('[data-testid="peak-value"]').text()).toBe('−2,6 dBFS Spitze');
    expect(wrapper.get('[data-testid="level-meter"]').attributes('data-verdict')).toBe('tooHigh');
    await started;
  });

  it('names the microphone in general while the browser hides its name, and the start', async () => {
    microphone.state.devices = [];
    const wrapper = mount(AdjustTab);
    const started = useMicrophoneStore().start();
    await wrapper.vm.$nextTick();
    expect(band(wrapper)).toBe('Messung startet …');
    await started;
    await flushPromises();
    expect(band(wrapper)).toBe('Messung läuft · Mikrofon');
  });

  it('shows the error of a failed start on the stage and names the state in the band', async () => {
    const wrapper = mount(AdjustTab);
    const cases = [
      ['NotAllowedError', 'Kein Zugriff auf das Mikrofon', 'Zugriff auf das Mikrofon verweigert'],
      ['NotFoundError', 'Kein Mikrofon', 'kein Mikrofon angeschlossen'],
      ['NotReadableError', 'Keine Messung', 'belegt oder nicht lesbar'],
    ] as const;
    for (const [name, bandText, message] of cases) {
      microphone.state.failure = named(name);
      await useMicrophoneStore().start();
      await flushPromises();
      expect(band(wrapper)).toBe(bandText);
      expect(wrapper.get('[data-testid="stage-error"]').text()).toContain(message);
      expect(wrapper.get('[data-testid="stage-error"]').attributes('role')).toBe('alert');
    }
  });

  it('names an unplugged microphone', async () => {
    const wrapper = mount(AdjustTab);
    await useMicrophoneStore().start();
    microphone.state.ended?.();
    await flushPromises();
    expect(band(wrapper)).toBe('Kein Mikrofon');
    expect(wrapper.get('[data-testid="stage-error"]').text()).toContain('getrennt');
  });
});
