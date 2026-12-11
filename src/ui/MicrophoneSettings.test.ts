// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import MicrophoneSettings from './MicrophoneSettings.vue';
import ProcessingSettings from './ProcessingSettings.vue';

describe('the settings of the microphone', () => {
  let microphone: ReturnType<typeof fakeMicrophone>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    microphone = fakeMicrophone();
    setMicrophoneApi(microphone.api);
    setLevelTap(fakeTap().open);
  });

  it('offers the default microphone and waits for the measurement to name the facts', () => {
    const wrapper = mount(MicrophoneSettings);
    const choice = wrapper.get('[data-testid="microphone-choice"]');
    expect(choice.findAll('option').map((option) => option.text())).toEqual(['Standardmikrofon']);
    expect(wrapper.get('[data-testid="microphone-waiting"]').text()).toBe(
      'Die Angaben des Browsers erscheinen, sobald die Messung läuft.',
    );
  });

  it('lists the microphones, names the measured one with its facts and switches to another', async () => {
    const wrapper = mount(MicrophoneSettings);
    await useMicrophoneStore().start();
    await flushPromises();
    const choice = wrapper.get('[data-testid="microphone-choice"]');
    expect(choice.findAll('option').map((option) => option.text())).toEqual([
      'Standardmikrofon',
      'Mikrofon (USB Audio Device)',
      'Mikrofonarray (Realtek Audio)',
    ]);
    expect((choice.element as HTMLSelectElement).value).toBe('usb');
    expect(wrapper.get('[data-testid="microphone-facts"]').text()).toContain('48.000 Hz');
    await choice.setValue('array');
    await flushPromises();
    expect(microphone.state.request?.deviceId).toBe('array');
    await choice.setValue('');
    await flushPromises();
    expect(microphone.state.request?.deviceId).toBeNull();
  });

  it('names what the browser does with the signal and measures with the processing on request', async () => {
    const wrapper = mount(ProcessingSettings);
    expect(wrapper.get('[data-testid="processing-intro"]').text()).toContain(
      'fordert die App das unbearbeitete Signal an',
    );
    expect(wrapper.find('[data-testid="processing-facts"]').exists()).toBe(false);
    await useMicrophoneStore().start();
    await flushPromises();
    expect(wrapper.get('[data-testid="processing-facts"]').text()).toContain(
      'Automatische Verstärkungsregelungaus',
    );
    await wrapper.get('[data-testid="processing-choice"]').setValue(true);
    await flushPromises();
    expect(microphone.state.request?.processing).toBe(true);
    expect(wrapper.get('[data-testid="processing-intro"]').text()).toContain(
      'mit der Verarbeitung an',
    );
  });
});
