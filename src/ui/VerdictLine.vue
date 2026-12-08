<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import type { Verdict } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { adjustStatus } from './tab-status';
import type { StatusLevel } from './tab-status';

// The verdict as text above the meter, with the peak it is about; the color only repeats it.
defineProps<{ verdict: Verdict }>();

const { t } = useI18n();
const { readings } = storeToRefs(useMicrophoneStore());

// The square before the verdict repeats its quality in color, as the mini scale of the tab does.
const DOT: Readonly<Record<StatusLevel, string>> = {
  off: 'bg-zinc-400',
  bad: 'bg-[#b2402f]',
  warn: 'bg-[#c9962a]',
  ok: 'bg-[#4f8f5b]',
};

// The peak the verdict is about; without speech the highest peak there is.
const peak = computed(() => formatDecimal(readings.value.speechPeak ?? readings.value.windowPeak));
</script>

<template>
  <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
    <b class="flex items-center gap-2.5 text-2xl font-semibold" data-testid="verdict">
      <span class="size-3.5 rounded-sm" :class="DOT[adjustStatus(verdict).level]"></span>
      {{ t(`level.verdicts.${verdict}`) }}
    </b>
    <span class="ml-auto font-mono text-2xl tabular-nums" data-testid="peak-value">
      {{ peak }} <small class="text-xs text-zinc-500">{{ t('level.peakUnit') }}</small>
    </span>
  </div>
</template>
