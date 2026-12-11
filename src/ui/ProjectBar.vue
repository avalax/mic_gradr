<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

import { useProfileStore } from '../profile/profile-store';
import { fileDialogs } from '../project/project-file';
import { useProjectStore } from '../project/project-store';

import { TEXT_BUTTON } from './control-styles';

// Saving and loading the project, as in the export of cam_gradr. Without a profile there is nothing
// to save; loading always works. A failure is said in the message at the bottom of the page
// (ProjectStatus); a success is not.
const { t } = useI18n();
const project = useProjectStore();
const { profile } = storeToRefs(useProfileStore());

// Where the browser has the system dialogs (Chrome, Edge), the file is chosen there instead of in
// the file input: only then can saving return to its folder. The click reaches the input from the
// label as well as from the keyboard.
async function choose(event: MouseEvent): Promise<void> {
  const dialogs = fileDialogs();
  if (dialogs !== null) {
    event.preventDefault();
    await project.open(dialogs);
  }
}

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file !== undefined) {
    await project.loadChosen(file);
  }
  // The same file should be selectable again.
  input.value = '';
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <button
      type="button"
      :class="TEXT_BUTTON"
      :disabled="profile === null"
      data-testid="project-save"
      @click="profile !== null && project.save(profile)"
    >
      {{ t('project.save') }}
    </button>
    <label :class="[TEXT_BUTTON, 'focus-ring-within']">
      {{ t('project.load') }}
      <input
        type="file"
        accept=".json,application/json"
        class="sr-only"
        data-testid="project-file"
        @click="choose"
        @change="onFile"
      />
    </label>
  </div>
</template>
