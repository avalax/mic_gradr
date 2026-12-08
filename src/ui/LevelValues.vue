<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { TEXT_BUTTON } from './control-styles';

// The side column of the tab "Level": every measured value, and a way to start counting afresh.
const { t } = useI18n();
const microphone = useMicrophoneStore();
const { readings } = storeToRefs(microphone);

const level = (value: number | null, digits = 1): string =>
  value === null
    ? t('level.values.none')
    : t('level.values.dbfs', { value: formatDecimal(value, digits) });
const distance = (value: number | null, digits = 1): string =>
  value === null
    ? t('level.values.none')
    : t('level.values.db', { value: formatDecimal(value, digits) });

const facts = computed(() => {
  const { speechPeak, mean, noiseFloor, snr, clips } = readings.value;
  return [
    { key: 'heldPeak', value: level(speechPeak) },
    { key: 'mean', value: level(mean) },
    { key: 'noiseFloor', value: level(noiseFloor, 0) },
    { key: 'snr', value: distance(snr, 0) },
    { key: 'clips', value: formatDecimal(clips, 0) },
    { key: 'headroom', value: distance(speechPeak === null ? null : -speechPeak) },
  ] as const;
});
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded bg-zinc-50" data-testid="level-values">
    <div
      class="border-b-(length:--band-line) border-zinc-700 bg-zinc-200 px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-zinc-800"
    >
      {{ t('level.values.band') }}
    </div>
    <div class="flex flex-1 flex-col gap-2 rounded-b border border-t-0 border-zinc-300 p-2 text-xs">
      <dl>
        <div
          v-for="fact in facts"
          :key="fact.key"
          class="flex justify-between gap-3 border-b border-dashed border-zinc-300 py-1.5"
        >
          <dt class="text-zinc-500">{{ t(`level.values.${fact.key}`) }}</dt>
          <dd :data-value="fact.key">{{ fact.value }}</dd>
        </div>
      </dl>
      <button
        type="button"
        class="mt-auto"
        :class="TEXT_BUTTON"
        data-testid="reset-values"
        @click="microphone.resetValues()"
      >
        {{ t('level.values.reset') }}
      </button>
    </div>
  </div>
</template>
