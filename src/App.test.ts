// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App.vue';
import { useNotesStore } from './notes/notes-store';
import { emptyNotesStorage } from './test-support/empty-storage';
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
  beforeEach(() => {
    emptyNotesStorage();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('shows name, identifier, version, settings and initially the notes tab', () => {
    const wrapper = mountApp();
    expect(wrapper.get('h1').text()).toBe(APP_NAME);
    expect(wrapper.find('[data-testid="settings-button"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="note-name"]').exists()).toBe(true);
    expect(wrapper.get('footer').text()).toContain(APP_ID);
    expect(wrapper.get('footer').text()).toContain(`Version ${APP_VERSION}`);
    wrapper.unmount();
  });

  it('marks the open tab and links tab and panel for screen readers', async () => {
    const wrapper = mountApp();
    const [notes, overview] = tabs(wrapper);
    expect(notes?.attributes('aria-selected')).toBe('true');
    expect(notes?.attributes('tabindex')).toBe('0');
    expect(overview?.attributes('tabindex')).toBe('-1');
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe('tab-notes');
    await overview?.trigger('click');
    expect(overview?.attributes('aria-selected')).toBe('true');
    expect(wrapper.get('[role="tabpanel"]').attributes('id')).toBe('panel-overview');
    expect(wrapper.find('[data-testid="order-options"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('states the result of a tab under its name: a status with the scale, or a fixed text', async () => {
    const wrapper = mountApp();
    const [notes, overview] = tabs(wrapper);
    const gauge = () => wrapper.get('[data-testid="status-gauge"]').attributes('data-level');
    expect(notes?.text()).toContain('Noch keine Notiz');
    expect(gauge()).toBe('off');
    expect(overview?.text()).toContain('Sortierung, Kennzahlen');
    expect(overview?.find('[data-testid="status-gauge"]').exists()).toBe(false);
    await useNotesStore().save('Einkauf', 'Brot');
    await flushPromises();
    expect(notes?.text()).toContain('Gespeichert: 1');
    expect(gauge()).toBe('ok');
    wrapper.unmount();
  });

  it('reads the saved notes at start', async () => {
    const storage = emptyNotesStorage();
    await storage.save({ name: 'Alt', text: 'von gestern' });
    const wrapper = mountApp();
    await vi.waitFor(() => {
      expect(wrapper.get('[data-testid="note-list"]').text()).toContain('Alt');
    });
    wrapper.unmount();
  });

  it('moves between the tabs with the arrow keys and opens them', async () => {
    const wrapper = mountApp();
    const [notes, overview] = tabs(wrapper);
    await notes?.trigger('keydown', { key: 'ArrowRight' });
    expect(overview?.attributes('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(overview?.element);
    // Other keys stay with the browser.
    await overview?.trigger('keydown', { key: 'ArrowDown' });
    expect(overview?.attributes('aria-selected')).toBe('true');
    await overview?.trigger('keydown', { key: 'Home' });
    expect(notes?.attributes('aria-selected')).toBe('true');
    wrapper.unmount();
  });

  it('opens a tab from a link in another tab and hands the focus to it', async () => {
    const wrapper = mountApp();
    const [notes, overview] = tabs(wrapper);
    await overview?.trigger('click');
    await wrapper.get('[data-testid="overview-no-notes"] button').trigger('click');
    expect(notes?.attributes('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(notes?.element);
    wrapper.unmount();
  });
});
