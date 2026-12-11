// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import { useMicrophoneStore } from '../microphone/microphone-store';

import SettingsMenu from './SettingsMenu.vue';

function panel(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('[data-testid="settings-panel"]');
}

describe('SettingsMenu', () => {
  beforeEach(() => {
    // Appearance and language are saved in the browser; every test starts without a choice.
    localStorage.clear();
    setActivePinia(createPinia());
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener: vi.fn() })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  function mountAttached() {
    return mount(SettingsMenu, { attachTo: document.body });
  }

  it('initially shows only the gear', () => {
    const wrapper = mountAttached();
    const gear = wrapper.get('[data-testid="settings-button"]');
    expect(gear.attributes('aria-label')).toBe('Einstellungen');
    expect(gear.attributes('aria-expanded')).toBe('false');
    expect(panel(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('opens and closes the menu with the gear', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    expect(panel(wrapper).exists()).toBe(true);
    expect(wrapper.get('[data-testid="settings-button"]').attributes('aria-expanded')).toBe('true');
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    expect(panel(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('expands the microphone first and shows a summary of every section', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    const section = (key: string) => wrapper.get(`[data-testid="section-${key}"]`);
    expect(section('microphone').attributes('aria-expanded')).toBe('true');
    expect(section('theme').attributes('aria-expanded')).toBe('false');
    expect(section('microphone').text()).toContain('Standardmikrofon');
    expect(section('processing').text()).toContain('aus');
    expect(section('target').text()).toContain('Spitzen −12 bis −6 dBFS');
    expect(section('recording').text()).toContain('5 s je Aufnahme');
    expect(section('language').text()).toContain('(automatisch)');
    expect(section('theme').text()).toContain('System');
    expect(wrapper.find('[data-testid="microphone-choice"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="theme-options"]').exists()).toBe(false);
    await useMicrophoneStore().setProcessing(true);
    expect(section('processing').text()).toContain('an');
    useMicrophoneStore().setTarget({ peak: { from: -20, to: -14 }, mean: { from: -32, to: -24 } });
    await nextTick();
    expect(section('target').text()).toContain('Spitzen −20 bis −14 dBFS');
    useMicrophoneStore().setRecordingSeconds(10);
    await nextTick();
    expect(section('recording').text()).toContain('10 s je Aufnahme');
    wrapper.unmount();
  });

  it('keeps at most one section open and collapses the open one again', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    const theme = () => wrapper.get('[data-testid="section-theme"]');
    await theme().trigger('click');
    expect(theme().attributes('aria-expanded')).toBe('true');
    expect(wrapper.get('[data-testid="section-microphone"]').attributes('aria-expanded')).toBe(
      'false',
    );
    expect(wrapper.find('[data-testid="theme-options"]').exists()).toBe(true);
    await wrapper.get('[data-option="dark"]').trigger('click');
    await theme().trigger('click');
    expect(theme().attributes('aria-expanded')).toBe('false');
    expect(theme().text()).toContain('Dunkel');
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('switches the texts of the menu with the language at once', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    await wrapper.get('[data-testid="section-language"]').trigger('click');
    await wrapper.get('[data-option="en"]').trigger('click');
    expect(wrapper.get('[data-testid="section-language"]').text()).toContain('Language');
    expect(wrapper.get('[data-testid="section-language"]').text()).toContain('English');
    expect(wrapper.get('[data-testid="section-theme"]').text()).toContain('Appearance');
    expect(wrapper.get('[data-testid="settings-button"]').attributes('aria-label')).toBe(
      'Settings',
    );
    wrapper.unmount();
  });

  it('turns the chevron of the open section', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    const chevron = (section: string) =>
      wrapper.get(`[data-testid="section-${section}"] svg`).classes();
    expect(chevron('microphone')).toContain('rotate-180');
    expect(chevron('theme')).not.toContain('rotate-180');
    wrapper.unmount();
  });

  it('closes with Escape, not with other keys, and gives the focus back to the gear', async () => {
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(false);
    const gear = wrapper.get('[data-testid="settings-button"]');
    expect(gear.attributes('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(gear.element);
    wrapper.unmount();
  });

  it('ignores Escape when the menu is closed', async () => {
    const wrapper = mountAttached();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(false);
    expect(document.activeElement).toBe(document.body);
    wrapper.unmount();
  });

  it('closes on a click outside, not on a click inside', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    wrapper
      .get('[data-testid="settings-panel"]')
      .element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(true);
    outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('closes when the focus moves on past it, not when it goes nowhere', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const wrapper = mountAttached();
    await wrapper.get('[data-testid="settings-button"]').trigger('click');
    const root = wrapper.get('[data-settings-root]');
    await root.trigger('focusout', { relatedTarget: null });
    expect(panel(wrapper).exists()).toBe(true);
    const inside = wrapper.get('[data-testid="section-theme"]').element;
    await root.trigger('focusout', { relatedTarget: inside });
    expect(panel(wrapper).exists()).toBe(true);
    await root.trigger('focusout', { relatedTarget: outside });
    expect(panel(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('ignores outside clicks when the menu is closed', async () => {
    const wrapper = mountAttached();
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await wrapper.vm.$nextTick();
    expect(panel(wrapper).exists()).toBe(false);
    wrapper.unmount();
  });

  it('removes its event handling on teardown', () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    const wrapper = mountAttached();
    wrapper.unmount();
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
    remove.mockRestore();
  });
});
