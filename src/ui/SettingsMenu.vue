<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';

import { useLanguageStore } from '../lang/language-store';
import { useMicrophoneStore } from '../microphone/microphone-store';
import { useThemeStore } from '../theme/theme-store';

import { CHEVRON_PATH, GEAR_PATHS } from './icons';
import LanguageSettings from './LanguageSettings.vue';
import LineIcon from './LineIcon.vue';
import { microphoneSummary } from './microphone-facts';
import MicrophoneSettings from './MicrophoneSettings.vue';
import ProcessingSettings from './ProcessingSettings.vue';
import RecordingSettings from './RecordingSettings.vue';
import TargetSettings from './TargetSettings.vue';
import { targetSummary } from './target-texts';
import ThemeSettings from './ThemeSettings.vue';

// The sections of the menu in their order, each with its content; the heading is
// `settings.sections.<key>`. Settings of the app's own subject come first, language and appearance
// last.
const SECTIONS = [
  { key: 'microphone', body: MicrophoneSettings },
  { key: 'processing', body: ProcessingSettings },
  { key: 'target', body: TargetSettings },
  { key: 'recording', body: RecordingSettings },
  { key: 'language', body: LanguageSettings },
  { key: 'theme', body: ThemeSettings },
] as const;

type Section = (typeof SECTIONS)[number]['key'];

const { t } = useI18n();

const open = ref(false);
const gear = useTemplateRef<HTMLButtonElement>('gear');
// Expanded section (at most one); when collapsed, a short summary of the state is shown on the right.
const section = ref<Section | null>('microphone');

function toggle(next: Section): void {
  section.value = section.value === next ? null : next;
}

const { summary: languageSummary } = storeToRefs(useLanguageStore());
const { summary: themeSummary } = storeToRefs(useThemeStore());
const { devices, selectedDeviceId, facts, processing, target, recordingSeconds } =
  storeToRefs(useMicrophoneStore());

const summaries = computed<Record<Section, string>>(() => ({
  microphone: microphoneSummary(devices.value, selectedDeviceId.value, facts.value),
  processing: t(`microphone.processing.${processing.value ? 'on' : 'off'}`),
  target: targetSummary(target.value),
  recording: t('profile.recording.seconds', { seconds: recordingSeconds.value }),
  language: languageSummary.value,
  theme: themeSummary.value,
}));

function onPointerDown(event: PointerEvent): void {
  // A click outside the menu closes it.
  if (open.value && (event.target as Element).closest('[data-settings-root]') === null) {
    open.value = false;
  }
}

// The Tab key moving on past the menu closes it as well. Focus that goes nowhere (the window loses
// it, a button inside goes away) leaves it open.
function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget as Element | null;
  if (next !== null && next.closest('[data-settings-root]') === null) {
    open.value = false;
  }
}

// Escape closes the menu and gives the focus back to the gear, so that the keyboard does not lose
// its place with the panel.
function onKeyDown(event: KeyboardEvent): void {
  if (open.value && event.key === 'Escape') {
    open.value = false;
    gear.value?.focus();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown);
  document.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown);
  document.removeEventListener('keydown', onKeyDown);
});
</script>

<template>
  <div class="relative" data-settings-root @focusout="onFocusOut">
    <button
      ref="gear"
      type="button"
      class="grid place-items-center rounded border border-zinc-800 px-[7px] py-[5px] hover:bg-zinc-200"
      :aria-label="t('settings.title')"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :title="t('settings.title')"
      data-testid="settings-button"
      @click="open = !open"
    >
      <!-- A line icon like the trash: the gear character turns into a colored emoji in some
           browsers (Chrome on Windows). -->
      <LineIcon class="size-[18px]">
        <path v-for="path in GEAR_PATHS" :key="path" :d="path" />
      </LineIcon>
    </button>
    <div
      v-if="open"
      role="dialog"
      :aria-label="t('settings.title')"
      class="absolute right-0 top-full z-20 mt-2 max-h-[80vh] w-[min(26rem,calc(100vw-1.5rem))] divide-y divide-zinc-200 overflow-auto rounded-lg border border-zinc-400 bg-surface shadow-lg"
      data-testid="settings-panel"
    >
      <section v-for="entry in SECTIONS" :key="entry.key" :aria-labelledby="`${entry.key}-heading`">
        <h2 :id="`${entry.key}-heading`">
          <button
            type="button"
            class="focus-ring-inset flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-zinc-200"
            :aria-expanded="section === entry.key"
            :aria-controls="`${entry.key}-body`"
            :data-testid="`section-${entry.key}`"
            @click="toggle(entry.key)"
          >
            <span class="text-sm font-semibold">{{ t(`settings.sections.${entry.key}`) }}</span>
            <small class="ml-auto truncate text-[11px] font-normal text-zinc-500">{{
              summaries[entry.key]
            }}</small>
            <LineIcon
              class="size-4 shrink-0 text-zinc-500"
              :class="{ 'rotate-180': section === entry.key }"
            >
              <path :d="CHEVRON_PATH" />
            </LineIcon>
          </button>
        </h2>
        <div v-if="section === entry.key" :id="`${entry.key}-body`" class="px-3 pb-3">
          <component :is="entry.body" />
        </div>
      </section>
    </div>
  </div>
</template>
