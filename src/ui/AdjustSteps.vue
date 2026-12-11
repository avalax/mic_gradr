<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import { MIN_APART } from '../adjust/estimate';
import { useRoundStore } from '../adjust/round-store';
import { formatDecimal } from '../lang/format';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { FIELD } from './control-styles';
import SideColumn from './SideColumn.vue';

// The side column of the tab "Adjust level": the three steps, each with its state. A filled number
// marks a step that is done; the first open step is the current one. Below them the position of the
// control, a number from 0 to 100 for the operating system and free text for a knob on the device,
// and the rounds so far, each with the position noted with it and its usual peak.
const { t } = useI18n();
const { recordingSeconds } = storeToRefs(useMicrophoneStore());
const { round, complete, completedRound, notes } = storeToRefs(useRoundStore());
const adjust = useAdjustStore();
const { gainPlace, controlPosition } = storeToRefs(adjust);

const steps = computed(() => [
  {
    key: 'place',
    title: t('adjust.steps.place'),
    detail: t(`adjust.place.${gainPlace.value}.label`),
    done: true,
  },
  {
    key: 'record',
    title: t('adjust.steps.record'),
    detail: t('adjust.steps.recordDetail', { seconds: recordingSeconds.value }),
    done: complete.value !== null,
  },
  {
    key: 'result',
    title: t('adjust.steps.result'),
    detail: t('adjust.steps.untilTarget'),
    done: completedRound.value === round.value,
  },
]);

const current = computed(() => steps.value.find((step) => !step.done)?.key);

const rounds = computed(() =>
  notes.value.map((note) => ({
    round: note.round,
    title: t('adjust.steps.note', {
      round: note.round,
      position: note.position === '' ? t('level.values.none') : note.position,
    }),
    peak: t('adjust.steps.notePeak', { value: formatDecimal(note.peak) }),
  })),
);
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
    <label class="mt-auto flex flex-col gap-1 text-zinc-600">
      {{ t('adjust.steps.position') }}
      <input
        v-if="gainPlace === 'os'"
        type="number"
        min="0"
        max="100"
        class="w-24"
        :class="FIELD"
        :value="controlPosition"
        data-testid="control-position"
        @input="adjust.noteControlPosition(($event.target as HTMLInputElement).value)"
      />
      <input
        v-else
        type="text"
        :class="FIELD"
        :value="controlPosition"
        data-testid="control-position"
        @input="adjust.noteControlPosition(($event.target as HTMLInputElement).value)"
      />
    </label>
    <p class="text-zinc-500">
      {{
        gainPlace === 'os'
          ? t('adjust.steps.positionOs', { apart: MIN_APART })
          : t('adjust.steps.positionDevice')
      }}
    </p>
    <dl v-if="rounds.length > 0" :aria-label="t('adjust.steps.notes')" data-testid="round-notes">
      <div
        v-for="note in rounds"
        :key="note.round"
        class="flex justify-between gap-3 border-b border-dashed border-zinc-300 py-1.5"
      >
        <dt class="text-zinc-500">{{ note.title }}</dt>
        <dd>{{ note.peak }}</dd>
      </div>
    </dl>
  </SideColumn>
</template>
