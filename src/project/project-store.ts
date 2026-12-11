import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { t } from '../lang';
import type { Profile } from '../profile/profile';
import { useProfileStore } from '../profile/profile-store';
import { readChosen, readFailure } from '../ui/chosen-file';
import type { ChosenFile } from '../ui/chosen-file';
import { writeProblem } from '../ui/file-problem';
import type { ReadProblem, WriteProblem } from '../ui/file-problem';

import { parseProject, serializeProject } from './project';
import type { ProjectFileError } from './project';
import { openProjectFile, saveProjectFile } from './project-file';
import type { FileDialogs, ProjectFile } from './project-file';

export const PROJECT_FILE_NAME = 'mic_gradr-project.json';

// What the message over the page says: what failed, and why as a sentence of its own where it is
// known. Kept as keys and translated when read, so that the message follows a language switch.
type ProjectFailure =
  | { key: 'saveFailed'; problem: WriteProblem | null }
  | { key: 'openFailed'; problem: ReadProblem }
  | { key: 'invalid'; error: ProjectFileError };

// The sentence of each reason why a file is no project: the reasons any file can have, and those
// of the profile.
const PROBLEM_TEXTS = {
  invalidJson: 'file.invalidJson',
  unknownFormat: 'file.unknownFormat',
  profileMissing: 'project.errors.profileMissing',
  profileField: 'project.errors.profileField',
  recordingInvalid: 'project.errors.recordingInvalid',
} as const satisfies Record<ProjectFileError['key'], string>;

function describeFailure(failure: ProjectFailure): string {
  if (failure.key === 'saveFailed') {
    const why = failure.problem === null ? [] : [t(`file.${failure.problem}`)];
    return [t('project.errors.saveFailed'), ...why].join(' ');
  }
  const why =
    failure.key === 'invalid'
      ? t(PROBLEM_TEXTS[failure.error.key], failure.error.values)
      : t(`file.${failure.problem}`);
  return `${t('project.errors.openFailed')} ${why}`;
}

// Saving the profile as a project file and loading it from one. There are no success messages; only
// what failed is said.
export const useProjectStore = defineStore('project', () => {
  const failure = shallowRef<ProjectFailure | null>(null);
  // The file that was loaded or saved last: saving suggests it again.
  const file = shallowRef<ProjectFile | null>(null);
  const error = computed(() => (failure.value === null ? null : describeFailure(failure.value)));
  // Whether the file takes the sound recording of the profile ("Save sound recording"); preset, as
  // the still images of cam_gradr.
  const withRecording = ref(true);

  function setWithRecording(next: boolean): void {
    withRecording.value = next;
  }

  async function save(profile: Profile): Promise<void> {
    dismiss();
    const content = serializeProject(profile, {
      savedAt: new Date().toISOString(),
      withRecording: withRecording.value,
    });
    try {
      const saved = await saveProjectFile(content, file.value, PROJECT_FILE_NAME);
      if (saved !== null) {
        file.value = saved;
      }
    } catch (error_) {
      // What the browser threw goes to the console, so that it is not lost.
      console.warn(error_);
      failure.value = { key: 'saveFailed', problem: writeProblem(error_) };
    }
  }

  // Applies a project file; with a faulty file the profile stays as it was. `source` is the file it
  // came from, which saving suggests afterwards.
  async function load(text: string, source: ProjectFile): Promise<void> {
    let profile: Profile;
    try {
      ({ profile } = parseProject(text));
    } catch (error_) {
      failure.value = { key: 'invalid', error: error_ as ProjectFileError };
      return;
    }
    dismiss();
    file.value = source;
    await useProfileStore().adopt(profile);
  }

  function openFailed(problem: ReadProblem): void {
    failure.value = { key: 'openFailed', problem };
  }

  // Loads a file chosen in the file input (browsers without the system dialogs).
  async function loadChosen(chosen: ChosenFile): Promise<void> {
    const read = await readChosen(chosen);
    if ('problem' in read) {
      openFailed(read.problem);
      return;
    }
    await load(read.text, { name: chosen.name });
  }

  // Lets the user choose a project file in the system dialog and loads it.
  async function open(dialogs: FileDialogs): Promise<void> {
    let picked: Awaited<ReturnType<typeof openProjectFile>>;
    try {
      picked = await openProjectFile(dialogs);
    } catch (error_) {
      openFailed(readFailure(error_));
      return;
    }
    if (picked !== null) {
      await load(picked.text, picked.file);
    }
  }

  function dismiss(): void {
    failure.value = null;
  }

  return { error, withRecording, setWithRecording, save, loadChosen, open, dismiss };
});
