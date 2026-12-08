<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The peaks of the last 10 s as a line, oldest on the left, on the scale from −60 dBFS at the bottom
// to 0 dBFS at the top; the band is the target range of the peaks.
const props = defineProps<{ history: readonly number[]; range: { from: number; to: number } }>();

const { t } = useI18n();

const WIDTH = 600;
const HEIGHT = 80;
const FLOOR_DB = -60;

// Height in the picture: 0 at the top for 0 dBFS, the full height for −60 dBFS and below.
const heightOf = (decibels: number): number =>
  Math.min(HEIGHT, Math.max(0, (decibels / FLOOR_DB) * HEIGHT));

const points = computed(() => {
  const step = WIDTH / Math.max(1, props.history.length - 1);
  return props.history
    .map((decibels, index) => `${String(index * step)},${String(heightOf(decibels))}`)
    .join(' ');
});
const zone = computed(() => ({
  y: heightOf(props.range.to),
  height: heightOf(props.range.from) - heightOf(props.range.to),
}));
</script>

<template>
  <div>
    <div class="text-[11px] font-semibold text-zinc-600">{{ t('level.history.label') }}</div>
    <svg
      class="block h-16 w-full rounded border border-zinc-300 bg-surface text-zinc-800"
      :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
      preserveAspectRatio="none"
      role="img"
      :aria-label="t('level.history.description')"
      data-testid="level-history"
    >
      <rect class="fill-[#4f8f5b]/20" x="0" :y="zone.y" :width="WIDTH" :height="zone.height" />
      <polyline
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        vector-effect="non-scaling-stroke"
        :points="points"
      />
    </svg>
  </div>
</template>
