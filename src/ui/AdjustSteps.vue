<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import { formatDecimal } from '../lang/format';
import { useMicrophoneStore } from '../microphone/microphone-store';

import SideColumn from './SideColumn.vue';

// The side column of the tab "Adjust level": the three steps, each with its state. A filled number
// marks a step that is done; the first open step is the current one.
const { t } = useI18n();
const { readings, adjusted } = storeToRefs(useMicrophoneStore());
const { gainPlace } = storeToRefs(useAdjustStore());

const steps = computed(() => {
  const peak = readings.value.speechPeak;
  return [
    {
      key: 'place',
      title: t('adjust.steps.place'),
      detail: t(`adjust.place.${gainPlace.value}.label`),
      done: true,
    },
    {
      key: 'read',
      title: t('adjust.steps.read'),
      detail:
        peak === null
          ? t('adjust.steps.noSpeech')
          : t('adjust.steps.peak', { value: formatDecimal(peak) }),
      done: peak !== null,
    },
    {
      key: 'change',
      title: t('adjust.steps.change'),
      detail: t('adjust.steps.untilTarget'),
      done: adjusted.value,
    },
  ];
});

const current = computed(() => steps.value.find((step) => !step.done)?.key);
</script>

<template>
  <SideColumn :title="t('adjust.steps.band')" data-testid="adjust-steps">
    <ol class="flex flex-col gap-2">
      <li
        v-for="(step, index) in steps"
        :key="step.key"
        class="grid grid-cols-[20px_1fr] gap-x-2 gap-y-0.5 leading-4"
        :aria-current="step.key === current ? 'step' : undefined"
        :data-step="step.key"
        :data-done="step.done"
      >
        <span
          class="row-span-2 grid size-5 place-items-center rounded-full border border-zinc-800 text-[11px] font-semibold"
          :class="step.done ? 'bg-zinc-800 text-zinc-50' : ''"
          aria-hidden="true"
        >
          {{ index + 1 }}
        </span>
        <b class="font-semibold">{{ step.title }}</b>
        <span class="col-start-2 text-zinc-600">{{ step.detail }}</span>
      </li>
    </ol>
  </SideColumn>
</template>
