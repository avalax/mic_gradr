// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { useNotesStore } from '../notes/notes-store';
import { emptyNotesStorage } from '../test-support/empty-storage';

import OverviewTab from './OverviewTab.vue';

function facts(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[data-testid="facts"] dd').map((value) => value.text());
}

describe('OverviewTab', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyNotesStorage();
  });

  it('offers the orders as cards and hands the choice to the store', async () => {
    const wrapper = mount(OverviewTab);
    const radios = wrapper.findAll('[role="radio"]');
    expect(radios.map((radio) => radio.attributes('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(radios[0]?.text()).toBe('NameA → Zalphabetisch');
    expect(wrapper.get('[role="radiogroup"]').attributes('aria-label')).toBe(
      'Sortierung der Notizen',
    );
    await wrapper.get('[data-option="longest"]').trigger('click');
    expect(useNotesStore().order).toBe('longest');
    expect(wrapper.get('[data-option="longest"]').attributes('aria-checked')).toBe('true');
  });

  it('shows the figures of the notes in the language of the app', async () => {
    const wrapper = mount(OverviewTab);
    const store = useNotesStore();
    await store.save('Kurz', 'abc');
    await store.save('Lang', 'x'.repeat(1200));
    expect(facts(wrapper)).toEqual(['2', '1.203', 'Lang']);
    expect(wrapper.find('[data-testid="overview-no-notes"]').exists()).toBe(false);
  });

  it('links to the notes while there is none', async () => {
    const wrapper = mount(OverviewTab);
    expect(facts(wrapper)).toEqual(['0', '0', '–']);
    const hint = wrapper.get('[data-testid="overview-no-notes"]');
    expect(hint.text()).toContain('Noch keine Notiz');
    await hint.get('button').trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['notes']]);
  });
});
