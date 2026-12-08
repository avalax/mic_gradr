// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setNotesStorage, useNotesStore } from '../notes/notes-store';
import { emptyNotesStorage } from '../test-support/empty-storage';
import { failingStorage } from '../test-support/failing-storage';

import NotesTab from './NotesTab.vue';

// The component tests check the wiring: what the form hands to the store and what it shows of it.
// The rules of the names and the order are covered by the tests of the notes.
describe('NotesTab', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyNotesStorage();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  function mountAttached() {
    return mount(NotesTab, { attachTo: document.body });
  }

  async function fillAndSave(wrapper: ReturnType<typeof mountAttached>, name: string) {
    await wrapper.get('[data-testid="note-name"]').setValue(name);
    await wrapper.get('[data-testid="note-text"]').setValue('Brot');
    (document.activeElement as HTMLElement).blur();
    await wrapper.get('form').trigger('submit');
    // Saving ends with the focus on the name, whether the note was taken or refused.
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(wrapper.get('[data-testid="note-name"]').element);
    });
    await flushPromises();
  }

  it('shows a placeholder instead of the list while there is no note', () => {
    const wrapper = mountAttached();
    expect(wrapper.get('[data-testid="note-empty"]').text()).toBe('Noch keine Notiz gespeichert');
    expect(wrapper.find('[data-testid="note-list"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('saves the note, empties the form and puts the focus on the name', async () => {
    const wrapper = mountAttached();
    await fillAndSave(wrapper, 'Einkauf');
    expect(wrapper.get('[data-testid="note-list"]').text()).toContain('Einkauf');
    expect(wrapper.get('[data-testid="note-list"]').text()).toContain('Brot');
    const name = wrapper.get<HTMLInputElement>('[data-testid="note-name"]');
    expect(name.element.value).toBe('');
    expect(wrapper.get<HTMLTextAreaElement>('[data-testid="note-text"]').element.value).toBe('');
    expect(document.activeElement).toBe(name.element);
    expect(name.attributes('aria-invalid')).toBe('false');
    wrapper.unmount();
  });

  it('names the problem at the field and keeps what was typed', async () => {
    const wrapper = mountAttached();
    await fillAndSave(wrapper, ' ');
    expect(wrapper.get('[data-testid="note-problem"]').text()).toBe('Der Name fehlt.');
    const name = wrapper.get('[data-testid="note-name"]');
    expect(name.attributes('aria-invalid')).toBe('true');
    expect(name.attributes('aria-describedby')).toBe('note-problem');
    expect(wrapper.get<HTMLTextAreaElement>('[data-testid="note-text"]').element.value).toBe(
      'Brot',
    );
    wrapper.unmount();
  });

  it('deletes a note with its trash and moves the focus to the name', async () => {
    const wrapper = mountAttached();
    await fillAndSave(wrapper, 'Einkauf');
    const trash = wrapper.get('[data-remove="Einkauf"]');
    expect(trash.attributes('aria-label')).toBe('Notiz Einkauf löschen');
    (document.activeElement as HTMLElement).blur();
    await trash.trigger('click');
    await vi.waitFor(() => {
      expect(useNotesStore().notes).toEqual([]);
    });
    await flushPromises();
    expect(useNotesStore().notes).toEqual([]);
    expect(wrapper.find('[data-testid="note-list"]').exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('[data-testid="note-name"]').element);
    wrapper.unmount();
  });

  it('says in the text column when the browser storage refuses', async () => {
    setNotesStorage(failingStorage());
    const wrapper = mountAttached();
    expect(wrapper.find('[data-testid="notes-warning"]').exists()).toBe(false);
    await fillAndSave(wrapper, 'Einkauf');
    expect(wrapper.get('[data-testid="notes-warning"]').text()).toBe(
      'Die Notiz konnte nicht im Browserspeicher gespeichert werden.',
    );
    wrapper.unmount();
  });
});
