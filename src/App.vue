<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, ref, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from './microphone/microphone-store';
import AdjustTab from './ui/AdjustTab.vue';
import LevelTab from './ui/LevelTab.vue';
import MeasureToggle from './ui/MeasureToggle.vue';
import SettingsMenu from './ui/SettingsMenu.vue';
import StatusGauge from './ui/StatusGauge.vue';
import { APP_ID, APP_NAME } from './ui/app-info';
import { APP_VERSION } from './ui/app-version';
import { focusById } from './ui/focus';
import { rovingTarget } from './ui/roving';
import { adjustStatus, levelStatus } from './ui/tab-status';
import type { TabStatus } from './ui/tab-status';

type TabKey = 'adjust' | 'pegel';

const { t } = useI18n();

const { verdict, readings, adjustment, adjusted } = storeToRefs(useMicrophoneStore());

// Each tab briefly states its result under its name, with the mini scale. The texts are only
// translated when displayed so that a language change reaches them. Each tab is at least as wide as
// its longest text, so that the tabs do not move when a text changes.
const TABS: readonly {
  key: TabKey;
  width: string;
  label: () => string;
  summary: () => TabStatus;
}[] = [
  {
    key: 'adjust',
    width: 'min-w-52',
    label: () => t('app.tabs.adjust'),
    summary: () => adjustStatus(verdict.value, adjustment.value, adjusted.value),
  },
  {
    key: 'pegel',
    width: 'min-w-52',
    label: () => t('app.tabs.pegel'),
    summary: () => levelStatus(verdict.value, readings.value.speechPeak),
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
    const status = summary();
    return { key, width, label: label(), status, text: status.text };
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
            <StatusGauge :level="entry.status.level" :fill="entry.status.fill" />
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
          <AdjustTab v-if="tab === 'adjust'" />
          <LevelTab v-else @goto="openTab" />
        </div>
      </div>
    </div>

    <footer class="text-xs text-zinc-500">
      {{ t('app.footer', { id: APP_ID, version: APP_VERSION }) }}
    </footer>
  </main>
</template>
