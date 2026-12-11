// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdjustStore } from '../adjust/adjust-store';
import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import AdjustTab from './AdjustTab.vue';

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0';

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('AdjustTab', () => {
  let microphone: ReturnType<typeof fakeMicrophone>;
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    microphone = fakeMicrophone();
    tap = fakeTap();
    setMicrophoneApi(microphone.api);
    setLevelTap(tap.open);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WINDOWS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const band = (wrapper: ReturnType<typeof mount>) =>
    wrapper.get('[data-testid="stage-band"]').text();
  const instruction = (wrapper: ReturnType<typeof mount>) =>
    wrapper.get('[data-testid="instruction"]');
  const step = (wrapper: ReturnType<typeof mount>, key: string) =>
    wrapper.get(`[data-step="${key}"]`);

  it('explains the tab, offers the place of the control and waits for the measurement', () => {
    const wrapper = mount(AdjustTab);
    expect(wrapper.get('aside').text()).toContain(
      'Wähle, wo die Eingangslautstärke eingestellt wird',
    );
    expect(wrapper.get('[data-testid="sample-text"]').text()).toContain('Nordwind und Sonne');
    const places = wrapper.get('[data-testid="gain-place"]');
    expect(places.attributes('aria-labelledby')).toBe('gain-place-question');
    expect(places.get('[aria-checked="true"]').text()).toContain('Im Betriebssystem');
    expect(band(wrapper)).toBe('Keine Messung');
    expect(wrapper.get('[data-testid="stage-placeholder"]').text()).toBe(
      'Für die Aussteuerung ist der Zugriff auf das Mikrofon erforderlich.',
    );
    expect(step(wrapper, 'place').text()).toContain('Im Betriebssystem');
    expect(step(wrapper, 'place').attributes('data-done')).toBe('true');
    expect(step(wrapper, 'read').text()).toContain('noch keine Sprache');
    expect(step(wrapper, 'read').attributes('aria-current')).toBe('step');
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
    expect(instruction(wrapper).text()).toContain('Regler im Betriebssystem senken');
    expect(instruction(wrapper).get('a').attributes('href')).toBe('ms-settings:sound');
    expect(wrapper.get('[data-testid="stage-hint"]').text()).toBe(
      'Lies den Text zum Einspielen in üblicher Lautstärke und im üblichen Abstand zum Mikrofon.',
    );
    expect(step(wrapper, 'read').text()).toContain('Spitze −2,6 dBFS');
    expect(step(wrapper, 'change').attributes('aria-current')).toBe('step');
    await started;
  });

  it('words the instruction after the place of the control', async () => {
    const wrapper = mount(AdjustTab);
    await useMicrophoneStore().start();
    tap.speak(3, -2.6, -15);
    await wrapper.get('[data-option="device"]').trigger('click');
    expect(instruction(wrapper).get('[data-testid="instruction-title"]').text()).toBe(
      'Regler am Gerät zurückdrehen',
    );
    expect(instruction(wrapper).find('a').exists()).toBe(false);
    expect(step(wrapper, 'place').text()).toContain('Am Audiointerface oder Mikrofon');
    expect(wrapper.find('[data-testid="device-help"]').exists()).toBe(true);
  });

  it('completes the adjustment after 10 s in the target range', async () => {
    const wrapper = mount(AdjustTab);
    await useMicrophoneStore().start();
    tap.speak(3, -8.4, -20);
    await flushPromises();
    expect(instruction(wrapper).text()).toContain('Keine Änderung erforderlich');
    tap.speak(8, -8.4, -20);
    await flushPromises();
    expect(instruction(wrapper).text()).toContain('Aussteuerung abgeschlossen');
    expect(instruction(wrapper).text()).toContain('Reserve bis 0 dBFS: 8,4 dB.');
    expect(step(wrapper, 'change').attributes('data-done')).toBe('true');
    await wrapper.get('[data-testid="goto-profile"]').trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['profil']]);
  });

  it('takes the position of the control for the profile and leads to it', async () => {
    const wrapper = mount(AdjustTab);
    const field = wrapper.get('[data-testid="control-position"]');
    await field.setValue('Regler auf 2 Uhr');
    expect(useAdjustStore().controlPosition).toBe('Regler auf 2 Uhr');
    expect(wrapper.get('[data-testid="adjust-steps"]').text()).toContain(
      'Mit dem Abschluss entsteht das Profil; es übernimmt diese Angabe.',
    );
    await wrapper.get('[data-testid="goto-profile-note"]').trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['profil']]);
  });

  it('shows the advice where it cannot name a change of the control', async () => {
    setMicrophoneApi(fakeMicrophone({ autoGainControl: true }).api);
    const wrapper = mount(AdjustTab);
    await useMicrophoneStore().start();
    tap.speak(3, -8, -20);
    await flushPromises();
    expect(wrapper.find('[data-testid="instruction"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="advice"]').text()).toContain('bearbeitet das Signal');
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
