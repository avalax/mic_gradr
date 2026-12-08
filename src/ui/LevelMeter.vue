<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import { scalePosition } from '../level/decibel';
import type { TargetRange, Verdict } from '../level/verdict';

// The peak meter: the bar is the level of the moment, the line the peak the verdict is about, the
// dashed edges the target range. The scale from −60 to 0 dBFS is the same in every meter of the app.
const props = defineProps<{
  current: number;
  peak: number | null;
  target: TargetRange;
  verdict: Verdict;
}>();

const { t } = useI18n();

const TICKS = [-60, -48, -36, -24, -18, -12, -6, 0] as const;

// The bar repeats the verdict in color: green in the target range, yellow too high, red clipped,
// gray where the level is too low or not to be judged. The text above the meter says the same.
const FILL: Readonly<Record<Verdict, string>> = {
  inTarget: 'bg-[#4f8f5b]',
  noiseTooHigh: 'bg-[#4f8f5b]',
  tooHigh: 'bg-[#c9962a]',
  clipping: 'bg-[#b2402f]',
  tooLow: 'bg-zinc-500',
  unreliable: 'bg-zinc-500',
  noSpeech: 'bg-zinc-500',
  noSignal: 'bg-zinc-500',
};

const percent = (decibels: number): string => `${String(scalePosition(decibels))}%`;

const zone = computed(() => {
  const from = scalePosition(props.target.peak.from);
  const to = scalePosition(props.target.peak.to);
  return {
    left: `${String(from)}%`,
    width: `${String(to - from)}%`,
    middle: `${String((from + to) / 2)}%`,
  };
});

// A screen reader hears the level and the verdict; the value stays on the scale for it.
const shown = computed(() => Math.max(-60, props.current));
const valueText = computed(() =>
  t('level.meter.valueText', {
    value: formatDecimal(props.current),
    verdict: t(`level.verdicts.${props.verdict}`),
  }),
);

function tickClass(index: number): string {
  if (index === 0) {
    return '';
  }
  return index === TICKS.length - 1 ? '-translate-x-full' : '-translate-x-1/2';
}
</script>

<template>
  <div class="grid gap-0.5" data-testid="level-meter" :data-verdict="verdict">
    <div class="relative h-3.5 text-[10px] leading-[14px]">
      <span
        class="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-zinc-800"
        :style="{ left: zone.middle }"
        >{{ t('level.meter.target') }}</span
      >
    </div>
    <div
      class="relative h-10 overflow-hidden rounded border border-zinc-500 bg-zinc-100"
      role="meter"
      :aria-label="t('level.meter.label')"
      aria-valuemin="-60"
      aria-valuemax="0"
      :aria-valuenow="shown"
      :aria-valuetext="valueText"
    >
      <div
        class="absolute inset-y-0 left-0"
        :class="FILL[verdict]"
        :style="{ width: percent(current) }"
        data-testid="level-fill"
      ></div>
      <div
        class="absolute inset-y-0 z-[1] border-x-2 border-dashed border-zinc-900 bg-[#4f8f5b]/20"
        :style="{ left: zone.left, width: zone.width }"
      ></div>
      <div
        v-if="peak !== null"
        class="absolute inset-y-0 z-[2] w-[3px] -translate-x-1/2 bg-zinc-900"
        :style="{ left: percent(peak) }"
        data-testid="level-peak"
      ></div>
    </div>
    <div class="relative h-3.5 text-[10px] leading-[14px] text-zinc-500" aria-hidden="true">
      <span
        v-for="(tick, index) in TICKS"
        :key="tick"
        class="absolute whitespace-nowrap tabular-nums"
        :class="tickClass(index)"
        :style="{ left: percent(tick) }"
        >{{ tick === 0 ? t('level.meter.scaleEnd') : formatDecimal(tick, 0) }}</span
      >
    </div>
  </div>
</template>
