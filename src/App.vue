<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';

import { useRoundStore } from './adjust/round-store';
import { useMicrophoneStore } from './microphone/microphone-store';
import { useProfileStore } from './profile/profile-store';
import AdjustTab from './ui/AdjustTab.vue';
import LevelTab from './ui/LevelTab.vue';
import MeasureToggle from './ui/MeasureToggle.vue';
import ProfileTab from './ui/ProfileTab.vue';
import ProjectStatus from './ui/ProjectStatus.vue';
import SettingsMenu from './ui/SettingsMenu.vue';
import StatusGauge from './ui/StatusGauge.vue';
import { APP_ID, APP_NAME } from './ui/app-info';
import { APP_VERSION } from './ui/app-version';
import { focusById } from './ui/focus';
import { rovingTarget } from './ui/roving';
import { adjustStatus, levelStatus } from './ui/tab-status';
import type { TabStatus } from './ui/tab-status';

type TabKey = 'adjust' | 'pegel' | 'profil';

const { t } = useI18n();

const { status, verdict, readings } = storeToRefs(useMicrophoneStore());
const { round, recording, shown } = storeToRefs(useRoundStore());

// The profile comes into being with the completion of the adjustment, on whichever tab, and the one
// kept in the browser is there from the start.
const profile = useProfileStore();
onMounted(() => {
  void profile.load();
});

// Each tab briefly states its result under its name, with the mini scale; the tab "Profile" only
// names what it holds. The texts are only translated when displayed so that a language change
// reaches them. Each tab is at least as wide as its longest text, so that the tabs do not move when
// a text changes.
const TABS: readonly {
  key: TabKey;
  width: string;
  label: () => string;
  summary: () => TabStatus | string;
}[] = [
  {
    key: 'adjust',
    width: 'min-w-52',
    label: () => t('app.tabs.adjust'),
    summary: () =>
      adjustStatus({
        live: status.value === 'live',
        round: round.value,
        recording: recording.value !== null,
        result: shown.value === null ? null : shown.value.result,
      }),
  },
  {
    key: 'pegel',
    width: 'min-w-52',
    label: () => t('app.tabs.pegel'),
    summary: () => levelStatus(verdict.value, readings.value.speechPeak),
  },
  {
    key: 'profil',
    width: 'min-w-28',
    label: () => t('app.tabs.profil'),
    summary: () => t('app.hints.profil'),
  },
];

const tab = ref<TabKey>('adjust');

// Opens a tab from a link in another tab: the link leaves with its tab, so the focus goes to the tab
// that opens.
function openTab(next: TabKey): void {
  tab.value = next;
  focusById(`tab-${next}`);
}

// The tabs as a WAI-ARIA tablist: one stop of the Tab key, the arrow keys move to the neighboring
// tab and open it, Home and End to the first and the last.
const tablist = useTemplateRef<HTMLElement>('tablist');

function onTabKey(event: KeyboardEvent, index: number): void {
  const next = rovingTarget(event.key, index, TABS.length, false);
  if (next !== null) {
    event.preventDefault();
    const target = tablist.value?.children[next] as HTMLButtonElement | undefined;
    target?.focus();
    target?.click();
  }
}

const entries = computed(() =>
  TABS.map(({ key, width, label, summary }) => {
    const shown = summary();
    return typeof shown === 'string'
      ? { key, width, label: label(), status: null, text: shown }
      : { key, width, label: label(), status: shown, text: shown.text };
  }),
);
</script>

<template>
  <main class="w-full space-y-3 p-3 md:px-6 md:py-4">
    <!-- Tab and content belong together: the selected tab merges into the frame around the content. -->
    <div>
      <header class="flex flex-wrap items-end gap-x-3 gap-y-2">
        <h1 class="pb-1.5 text-xl font-semibold">{{ APP_NAME }}</h1>

        <div
          ref="tablist"
          role="tablist"
          :aria-label="t('app.tablist')"
          class="ml-2 flex flex-wrap gap-1"
        >
          <button
            v-for="(entry, index) in entries"
            :id="`tab-${entry.key}`"
            :key="entry.key"
            type="button"
            role="tab"
            class="relative flex items-center gap-2 rounded-t-lg border border-b-0 px-3 pb-1.5 pt-1 text-left text-sm leading-tight"
            :class="[
              entry.width,
              tab === entry.key
                ? 'z-10 -mb-px border-zinc-800 bg-surface text-zinc-900'
                : 'border-zinc-400 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-50',
            ]"
            :tabindex="tab === entry.key ? 0 : -1"
            :aria-label="entry.label"
            :aria-describedby="`tab-hint-${entry.key}`"
            :aria-selected="tab === entry.key"
            :aria-controls="`panel-${entry.key}`"
            @click="tab = entry.key"
            @keydown="onTabKey($event, index)"
          >
            <StatusGauge
              v-if="entry.status !== null"
              :level="entry.status.level"
              :fill="entry.status.fill"
            />
            <span>
              <span class="block">{{ entry.label }}</span>
              <small :id="`tab-hint-${entry.key}`" class="block text-[10px] text-zinc-500">{{
                entry.text
              }}</small>
            </span>
          </button>
        </div>

        <div class="ml-auto flex items-center gap-2 pb-1">
          <MeasureToggle />
          <SettingsMenu />
        </div>
      </header>

      <div class="rounded-b-lg rounded-tr-lg border border-zinc-800 bg-surface p-3">
        <div :id="`panel-${tab}`" role="tabpanel" :aria-labelledby="`tab-${tab}`">
          <AdjustTab v-if="tab === 'adjust'" @goto="openTab" />
          <LevelTab v-else-if="tab === 'pegel'" @goto="openTab" />
          <ProfileTab v-else @goto="openTab" />
        </div>
      </div>
    </div>

    <footer class="text-xs text-zinc-500">
      {{ t('app.footer', { id: APP_ID, version: APP_VERSION }) }}
    </footer>

    <ProjectStatus />
  </main>
</template>
