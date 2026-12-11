// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { setLevelTap, setMicrophoneApi } from '../microphone/microphone-store';
import { useProjectStore } from '../project/project-store';
import { chosenFile } from '../test-support/chosen-file';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { emptyProfileStorage } from '../test-support/profiles';

import ProjectStatus from './ProjectStatus.vue';

const faulty = () => useProjectStore().loadChosen(chosenFile('kaputt.json', '{"format":"x"}'));

describe('ProjectStatus', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyProfileStorage();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(fakeTap().open);
  });

  it('shows nothing without a message', () => {
    const wrapper = mount(ProjectStatus);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('shows the error of a faulty file floating and closes it with the cross', async () => {
    const wrapper = mount(ProjectStatus);
    await faulty();
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="project-message"]').classes()).toContain('fixed');
    expect(wrapper.get('[data-testid="project-error"]').text()).toContain('Unbekanntes Format');
    await wrapper.get('[data-testid="project-message-close"]').trigger('click');
    expect(wrapper.find('[data-testid="project-message"]').exists()).toBe(false);
  });

  it('gives the focus back to where it was when the message appeared, else to the open tab', async () => {
    const load = document.createElement('button');
    const tab = document.createElement('button');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', 'true');
    document.body.append(load, tab);
    const wrapper = mount(ProjectStatus, { attachTo: document.body });
    const close = async () => {
      const button = wrapper.get('[data-testid="project-message-close"]');
      (button.element as HTMLButtonElement).focus();
      await button.trigger('click');
    };

    load.focus();
    await faulty();
    await wrapper.vm.$nextTick();
    await close();
    expect(document.activeElement).toBe(load);

    // The button that had the focus went with its tab: the focus goes to the open tab.
    await faulty();
    await wrapper.vm.$nextTick();
    load.remove();
    await close();
    expect(document.activeElement).toBe(tab);

    // Nothing had the focus: the open tab as well.
    tab.blur();
    await faulty();
    await wrapper.vm.$nextTick();
    await close();
    expect(document.activeElement).toBe(tab);
    tab.remove();
    wrapper.unmount();
  });
});
