<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import type { Estimate } from '../adjust/estimate';

// The control of the operating system as a scale from 0 to 100, in the look of the meters: the
// entered position as a line and, with an estimate, the positions of the target range as the green
// zone with the estimate named above it. The entered position is written on the scale unless it
// would crowd one of its ends.
const props = defineProps<{ estimate: Estimate }>();

const { t } = useI18n();

const percent = (position: number): string => `${String(position)}%`;
const EDGE = 10;

const ticks = computed(() => {
  const { position } = props.estimate;
  return position >= EDGE && position <= 100 - EDGE ? [0, position, 100] : [0, 100];
});

const label = computed(() => {
  const { estimate } = props;
  return estimate.kind === 'estimate'
    ? t('adjust.estimate.scaleEstimate', { ...estimate })
    : t('adjust.estimate.scale', { position: estimate.position });
});

function tickClass(index: number): string {
  if (index === 0) {
    return '';
  }
  return index === ticks.value.length - 1 ? '-translate-x-full' : '-translate-x-1/2';
}
</script>

<template>
  <div class="grid gap-0.5" data-testid="position-scale">
    <div class="relative h-3.5 text-[10px] leading-[14px]">
      <span
        v-if="estimate.kind === 'estimate'"
        class="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-zinc-800"
        :style="{ left: percent(estimate.estimate) }"
        data-testid="estimate-mark"
        >{{ t('adjust.estimate.mark', { estimate: estimate.estimate }) }}</span
      >
    </div>
    <div
      class="relative h-3.5 overflow-hidden rounded border border-zinc-500 bg-zinc-100"
      role="img"
      :aria-label="label"
    >
      <div
        v-if="estimate.kind === 'estimate'"
        class="absolute inset-y-0 z-[1] border-x-2 border-dashed border-zinc-900 bg-[#4f8f5b]/20"
        :style="{ left: percent(estimate.from), width: percent(estimate.to - estimate.from) }"
        data-testid="estimate-zone"
      ></div>
      <div
        class="absolute inset-y-0 z-[2] w-[3px] -translate-x-1/2 bg-zinc-900"
        :style="{ left: percent(estimate.position) }"
      ></div>
    </div>
    <div class="relative h-3.5 text-[10px] leading-[14px] text-zinc-500" aria-hidden="true">
      <span
        v-for="(tick, index) in ticks"
        :key="tick"
        class="absolute whitespace-nowrap tabular-nums"
        :class="tickClass(index)"
        :style="{ left: percent(tick) }"
        data-testid="position-tick"
        >{{ tick }}</span
      >
    </div>
  </div>
</template>
