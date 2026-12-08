<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';

import { useNotesStore } from '../notes/notes-store';

import { FIELD, TEXT_BUTTON } from './control-styles';
import IconButton from './IconButton.vue';
import { TRASH_PATH } from './icons';

const { t } = useI18n();
const store = useNotesStore();
const { sorted, problem, warning } = storeToRefs(store);

const name = ref('');
const text = ref('');
const nameField = useTemplateRef<HTMLInputElement>('nameField');

// A saved note empties the form for the next one; a refused one keeps what was typed. Either way
// the focus goes to the name, where the next step starts.
async function save(): Promise<void> {
  if (await store.save(name.value, text.value)) {
    name.value = '';
    text.value = '';
  }
  nameField.value?.focus();
}

// The trash goes away with its note: the focus moves to a control that stays.
async function remove(noteName: string): Promise<void> {
  await store.remove(noteName);
  nameField.value?.focus();
}
</script>

<template>
  <!-- The work area on the left, the text column on the right; on a narrow window the text comes
       first. -->
  <section class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] lg:items-start lg:gap-6">
    <aside class="space-y-3 pb-4 lg:col-start-2 lg:row-start-1 lg:pb-0">
      <p class="text-sm text-zinc-700">{{ t('notes.intro') }}</p>
      <!-- In the text column: next to the work area it does not move what the user is working on. -->
      <p
        v-if="warning !== null"
        class="text-sm text-red-700 dark:text-red-400"
        role="alert"
        data-testid="notes-warning"
      >
        {{ warning }}
      </p>
    </aside>

    <div class="min-w-0 space-y-3 lg:col-start-1 lg:row-start-1">
      <form
        class="flex flex-col gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3"
        aria-labelledby="note-form-heading"
        novalidate
        @submit.prevent="save"
      >
        <h2 id="note-form-heading" class="text-sm font-semibold">{{ t('notes.form.heading') }}</h2>
        <label class="flex flex-col gap-1 text-xs text-zinc-600">
          <span>{{ t('notes.form.name') }}</span>
          <input
            ref="nameField"
            v-model="name"
            type="text"
            autocomplete="off"
            :class="FIELD"
            :aria-invalid="problem !== null"
            :aria-describedby="problem === null ? undefined : 'note-problem'"
            data-testid="note-name"
          />
        </label>
        <p
          v-if="problem !== null"
          id="note-problem"
          class="text-xs text-red-700 dark:text-red-400"
          role="alert"
          data-testid="note-problem"
        >
          {{ problem }}
        </p>
        <label class="flex flex-col gap-1 text-xs text-zinc-600">
          <span>{{ t('notes.form.text') }}</span>
          <textarea v-model="text" rows="3" :class="FIELD" data-testid="note-text"></textarea>
        </label>
        <div>
          <button type="submit" :class="TEXT_BUTTON" data-testid="note-save">
            {{ t('notes.form.save') }}
          </button>
        </div>
      </form>

      <ul
        v-if="sorted.length > 0"
        class="divide-y divide-zinc-200 rounded-lg border border-zinc-300 bg-surface"
        :aria-label="t('notes.list.label')"
        data-testid="note-list"
      >
        <li v-for="note in sorted" :key="note.name" class="flex items-start gap-3 px-3 py-2">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold">{{ note.name }}</p>
            <p class="whitespace-pre-line text-xs text-zinc-600">{{ note.text }}</p>
          </div>
          <IconButton
            size="sm"
            :label="t('notes.list.remove', { name: note.name })"
            :data-remove="note.name"
            @click="remove(note.name)"
          >
            <path :d="TRASH_PATH" />
          </IconButton>
        </li>
      </ul>
      <!-- A placeholder where content will be: dashed, with only the state as its text. -->
      <p
        v-else
        class="rounded-lg border-2 border-dashed border-zinc-300 bg-zinc-100 p-6 text-center text-sm font-semibold text-zinc-800"
        data-testid="note-empty"
      >
        {{ t('notes.list.empty') }}
      </p>
    </div>
  </section>
</template>
