// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import App from './App.vue';
import { useRoundStore } from './adjust/round-store';
import { setLevelTap, setMicrophoneApi } from './microphone/microphone-store';
import { fakeMicrophone, fakeTap } from './test-support/fake-microphone';
import { emptyProfileStorage } from './test-support/profiles';
import { APP_ID, APP_NAME } from './ui/app-info';
import { APP_VERSION } from './ui/app-version';

function mountApp() {
  const pinia = createPinia();
  setActivePinia(pinia);
  return mount(App, { global: { plugins: [pinia] }, attachTo: document.body });
}

function tabs(wrapper: ReturnType<typeof mountApp>) {
  return wrapper.findAll('[role="tab"]');
}

describe('App', () => {
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
    emptyProfileStorage();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('shows name, identifier, version, measurement, settings and the adjust tab', () => {
    const wrapper = mountApp();
    expect(wrapper.get('h1').text()).toBe(APP_NAME);
    expect(wrapper.get('[data-testid="measure-toggle"]').text()).toBe('Messung starten');
    expect(wrapper.find('[data-testid="settings-button"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="stage-band"]').exists()).toBe(true);
    expect(wrapper.get('footer').text()).toContain(APP_ID);
    expect(wrapper.get('footer').text()).toContain(`Version ${APP_VERSION}`);
    wrapper.unmount();
  });

  it('marks the open tab and links tab and panel for screen readers', async () => {
    const wrapper = mountApp();
    const [adjust, level] = tabs(wrapper);
    expect(adjust?.attributes('aria-selected')).toBe('true');
    expect(adjust?.attributes('tabindex')).toBe('0');
    expect(level?.attributes('tabindex')).toBe('-1');
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe('tab-adjust');
    await level?.trigger('click');
    expect(level?.attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[role="tabpanel"]').attributes('id')).toBe('panel-pegel');
    expect(wrapper.find('[data-testid="level-values"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('states the result of the measurement under the name of each tab, with the scale', async () => {
    const wrapper = mountApp();
    const [tab, level] = tabs(wrapper);
    const gauge = () => tab?.get('[data-testid="status-gauge"]').attributes('data-level');
    expect(tab?.text()).toContain('Keine Messung');
    expect(level?.text()).toContain('Keine Messung');
    expect(gauge()).toBe('off');
    await wrapper.get('[data-testid="measure-toggle"]').trigger('click');
    await flushPromises();
    tap.speak(3, -8, -20);
    await flushPromises();
    expect(tab?.text()).toContain('Runde 1 · Aufnahme');
    expect(level?.text()).toContain('Spitze −8 dBFS · im Zielbereich');
    expect(gauge()).toBe('off');
    const rounds = useRoundStore();
    for (const peak of [-14, -2, -1]) {
      rounds.record();
      tap.speak(5.2, peak, peak - 10);
    }
    await flushPromises();
    expect(tab?.text()).toContain('Regler um etwa 7 dB senken');
    expect(gauge()).toBe('warn');
    rounds.again();
    rounds.record();
    await flushPromises();
    expect(tab?.text()).toContain('Runde 2 · Aufnahme läuft');
    for (const peak of [-20, -9, -4.5]) {
      rounds.record();
      tap.speak(5.2, peak, peak - 10);
    }
    await flushPromises();
    expect(tab?.text()).toContain('Aussteuerung abgeschlossen');
    expect(gauge()).toBe('ok');
    wrapper.unmount();
  });

  it('moves between the tabs with the arrow keys and opens them', async () => {
    const wrapper = mountApp();
    const [adjust, level, profile] = tabs(wrapper);
    await adjust?.trigger('keydown', { key: 'ArrowRight' });
    expect(level?.attributes('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(level?.element);
    // Other keys stay with the browser.
    await level?.trigger('keydown', { key: 'ArrowDown' });
    expect(level?.attributes('aria-selected')).toBe('true');
    await level?.trigger('keydown', { key: 'End' });
    expect(profile?.attributes('aria-selected')).toBe('true');
    await profile?.trigger('keydown', { key: 'Home' });
    expect(adjust?.attributes('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('names what the tab "Profile" holds, without a scale, and leads between it and the adjustment', async () => {
    const wrapper = mountApp();
    const [adjust, , profile] = tabs(wrapper);
    expect(profile?.text()).toBe('ProfilProfil, Projekt');
    expect(profile?.find('[data-testid="status-gauge"]').exists()).toBe(false);
    await wrapper.get('[data-testid="goto-profile-note"]').trigger('click');
    expect(profile?.attributes('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(profile?.element);
    expect(wrapper.find('[data-testid="profile-card"]').exists()).toBe(true);
    await wrapper.get('[data-testid="goto-adjust"]').trigger('click');
    expect(adjust?.attributes('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('opens a tab from a link in another tab and hands the focus to it', async () => {
    const wrapper = mountApp();
    const [adjust, level] = tabs(wrapper);
    await level?.trigger('click');
    await wrapper.get('[data-testid="goto-adjust"]').trigger('click');
    expect(adjust?.attributes('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(adjust?.element);
    wrapper.unmount();
  });
});
