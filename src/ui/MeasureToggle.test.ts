// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import MeasureToggle from './MeasureToggle.vue';

describe('MeasureToggle', () => {
  let microphone: ReturnType<typeof fakeMicrophone>;

  beforeEach(() => {
    setActivePinia(createPinia());
    microphone = fakeMicrophone();
    setMicrophoneApi(microphone.api);
    setLevelTap(fakeTap().open);
  });

  it('starts the measurement green, shows the start yellow and stops it red', async () => {
    const wrapper = mount(MeasureToggle);
    const button = wrapper.get('[data-testid="measure-toggle"]');
    expect(button.text()).toBe('Messung starten');
    expect(button.attributes('aria-checked')).toBe('false');
    expect(button.classes()).toContain('bg-emerald-700');
    await button.trigger('click');
    expect(button.text()).toBe('Messung startet …');
    expect(button.classes()).toContain('bg-amber-400');
    await flushPromises();
    expect(button.text()).toBe('Messung beenden');
    expect(button.attributes('aria-checked')).toBe('true');
    expect(button.classes()).toContain('bg-red-700');
    await button.trigger('click');
    expect(useMicrophoneStore().status).toBe('idle');
    expect(button.text()).toBe('Messung starten');
  });

  it('is off after a failed start, so that a click starts it again', async () => {
    microphone.state.failure = new DOMException('denied', 'NotAllowedError');
    const wrapper = mount(MeasureToggle);
    const button = wrapper.get('[data-testid="measure-toggle"]');
    await button.trigger('click');
    await flushPromises();
    expect(button.text()).toBe('Messung starten');
    microphone.state.failure = null;
    await button.trigger('click');
    await flushPromises();
    expect(useMicrophoneStore().status).toBe('live');
  });
});
