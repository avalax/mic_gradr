// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setLevelTap, setMicrophoneApi } from '../microphone/microphone-store';
import { useProfileStore } from '../profile/profile-store';
import { serializeProject } from '../project/project';
import { useProjectStore } from '../project/project-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { chooseFile } from '../test-support/file-input';
import { emptyProfileStorage, sampleProfile } from '../test-support/profiles';

import ProjectBar from './ProjectBar.vue';

const download = vi.hoisted(() => vi.fn());
vi.mock('../project/download', () => ({ downloadFile: download }));

describe('ProjectBar', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    emptyProfileStorage();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(fakeTap().open);
    download.mockReset();
  });

  afterEach(() => {
    const globals = globalThis as unknown as Record<string, unknown>;
    delete globals.showOpenFilePicker;
    delete globals.showSaveFilePicker;
  });

  const save = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-testid="project-save"]');

  it('offers loading, and saving once there is a profile', async () => {
    const wrapper = mount(ProjectBar);
    expect(save(wrapper).text()).toBe('Projekt speichern');
    expect(save(wrapper).attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('Projekt laden');
    await useProfileStore().adopt(sampleProfile());
    await wrapper.vm.$nextTick();
    expect(save(wrapper).attributes('disabled')).toBeUndefined();
    await save(wrapper).trigger('click');
    await flushPromises();
    expect(download).toHaveBeenCalledTimes(1);
  });

  it('offers to include the sound recording while the profile has one', async () => {
    const wrapper = mount(ProjectBar);
    const checkbox = () => wrapper.find('[data-testid="project-recording"]');
    expect(checkbox().exists()).toBe(false);
    await useProfileStore().adopt(sampleProfile());
    await wrapper.vm.$nextTick();
    expect(wrapper.get('label').text()).toBe('Tonaufnahme mitspeichern');
    expect((checkbox().element as HTMLInputElement).checked).toBe(true);
    await checkbox().setValue(false);
    expect(useProjectStore().withRecording).toBe(false);
    await useProfileStore().adopt(sampleProfile({ recording: null }));
    await wrapper.vm.$nextTick();
    expect(checkbox().exists()).toBe(false);
  });

  it('loads a chosen project file', async () => {
    const wrapper = mount(ProjectBar);
    const text = serializeProject(sampleProfile(), {
      savedAt: '2026-12-08T14:00:00.000Z',
      withRecording: true,
    });
    await chooseFile(wrapper, 'project-file', 'mein-projekt.json', text);
    expect(useProfileStore().profile).toEqual(sampleProfile());
    expect((wrapper.get('[data-testid="project-file"]').element as HTMLInputElement).value).toBe(
      '',
    );
  });

  it('leaves choosing the file to the file input without the system dialogs', () => {
    const wrapper = mount(ProjectBar);
    const click = new MouseEvent('click', { cancelable: true });
    wrapper.get('[data-testid="project-file"]').element.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });

  it('chooses the file in the system dialog where the browser has it', async () => {
    const globals = globalThis as unknown as Record<string, unknown>;
    Object.assign(globals, { showOpenFilePicker: vi.fn(), showSaveFilePicker: vi.fn() });
    const wrapper = mount(ProjectBar);
    const open = vi.spyOn(useProjectStore(), 'open').mockResolvedValue();
    const click = new MouseEvent('click', { cancelable: true });
    wrapper.get('[data-testid="project-file"]').element.dispatchEvent(click);
    await flushPromises();
    expect(click.defaultPrevented).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a selected file', async () => {
    const wrapper = mount(ProjectBar);
    const input = wrapper.get('[data-testid="project-file"]');
    Object.defineProperty(input.element, 'files', { value: [], configurable: true });
    const load = vi.spyOn(useProjectStore(), 'loadChosen');
    await input.trigger('change');
    expect(load).not.toHaveBeenCalled();
  });
});
