<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { FIELD, LINK_BUTTON } from './control-styles';
import SideColumn from './SideColumn.vue';

// The side column of the tab "Adjust level": the three steps, each with its state. A filled number
// marks a step that is done; the first open step is the current one. Below them the position of the
// control, which the user may note for the profile.
defineEmits<{ goto: ['profil'] }>();

const { t } = useI18n();
const { recordingSeconds } = storeToRefs(useMicrophoneStore());
const { round, complete, completedRound } = storeToRefs(useRoundStore());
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
        type="text"
        :class="FIELD"
        :value="controlPosition"
        data-testid="control-position"
        @input="adjust.noteControlPosition(($event.target as HTMLInputElement).value)"
      />
    </label>
    <i18n-t keypath="adjust.steps.positionNote" tag="p" class="text-zinc-500" scope="global">
      <template #profile>
        <button
          type="button"
          :class="LINK_BUTTON"
          data-testid="goto-profile-note"
          @click="$emit('goto', 'profil')"
        >
          {{ t('adjust.steps.profileLink') }}
        </button>
      </template>
    </i18n-t>
  </SideColumn>
</template>
