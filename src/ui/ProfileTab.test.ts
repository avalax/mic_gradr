// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi } from '../microphone/microphone-store';
import { setProfileStorage, useProfileStore } from '../profile/profile-store';
import { useProjectStore } from '../project/project-store';
import { failingStorage } from '../test-support/failing-storage';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { emptyProfileStorage, sampleProfile } from '../test-support/profiles';

import ProfileTab from './ProfileTab.vue';

describe('ProfileTab', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyProfileStorage();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(fakeTap().open);
  });

  it('says how the profile comes into being and leads to the tab for it', async () => {
    const wrapper = mount(ProfileTab);
    expect(wrapper.get('[data-testid="profile-card"]').classes()).toContain('border-dashed');
    expect(wrapper.get('[data-testid="profile-empty"]').text()).toContain(
      'Ein Profil entsteht mit dem Abschluss der Aussteuerung.',
    );
    expect(wrapper.get('[data-testid="project-facts"]').text()).toBe('Profilkeines');
    await wrapper.get('[data-testid="goto-adjust"]').trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['adjust']]);
  });

  it('shows the profile as a table and names it in the project', async () => {
    const wrapper = mount(ProfileTab);
    await useProfileStore().adopt(sampleProfile());
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[data-testid="profile-empty"]').exists()).toBe(false);
    expect(wrapper.get('[data-fact="controlPosition"]').text()).toBe('47');
    expect(wrapper.get('[data-testid="project-facts"] [data-fact="profile"]').text()).toBe(
      'Mikrofon (USB Audio Device)',
    );
    const recording = () => wrapper.get('[data-testid="project-facts"] [data-fact="recording"]');
    expect(recording().text()).toBe('leise, normal, laut · je 10 s, enthalten');
    useProjectStore().setWithRecording(false);
    await wrapper.vm.$nextTick();
    expect(recording().text()).toBe('leise, normal, laut · je 10 s, nicht enthalten');
    expect(wrapper.find('[data-testid="profile-warning"]').exists()).toBe(false);
  });

  it('names a refused browser storage', async () => {
    setProfileStorage(failingStorage());
    const wrapper = mount(ProfileTab);
    await useProfileStore().adopt(sampleProfile());
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="profile-warning"]').attributes('role')).toBe('alert');
  });
});
