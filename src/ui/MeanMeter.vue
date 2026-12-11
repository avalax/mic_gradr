<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import { scalePosition } from '../level/decibel';

// The mean of the speech on the same scale as the peak, with its own target range. The mean is
// shown, not judged; its bar has the colours of every range of the app: green inside, yellow above,
// gray below.
const props = defineProps<{ mean: number | null; range: { from: number; to: number } }>();

const { t } = useI18n();

const percent = (decibels: number): string => `${String(scalePosition(decibels))}%`;
function fillOf(mean: number): string {
  if (mean > props.range.to) {
    return 'bg-[#c9962a]';
  }
  return mean < props.range.from ? 'bg-zinc-500' : 'bg-[#4f8f5b]';
}
const value = computed(() =>
  props.mean === null
    ? t('level.values.none')
    : t('level.values.dbfs', { value: formatDecimal(props.mean) }),
);
const zone = computed(() => {
  const from = scalePosition(props.range.from);
  return { left: `${String(from)}%`, width: `${String(scalePosition(props.range.to) - from)}%` };
});
</script>

<template>
  <div class="grid gap-0.5" data-testid="mean-meter">
    <div class="flex justify-between text-[11px] font-semibold text-zinc-600">
      <span>{{ t('level.mean') }}</span>
      <span class="font-mono font-normal tabular-nums" data-testid="mean-value">{{ value }}</span>
    </div>
    <div class="relative h-3.5 overflow-hidden rounded border border-zinc-500 bg-zinc-100">
      <div
        class="absolute inset-y-0 z-[1] border-x-2 border-dashed border-zinc-900 bg-[#4f8f5b]/20"
        :style="zone"
      ></div>
      <div
        v-if="mean !== null"
        class="absolute inset-y-0 left-0"
        :class="fillOf(mean)"
        :style="{ width: percent(mean) }"
        data-testid="mean-fill"
      ></div>
    </div>
  </div>
</template>
