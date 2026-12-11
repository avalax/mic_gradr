<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

import type { TargetRange } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { FIELD } from './control-styles';

// The section "Target range": where peaks and mean should lie, in whole dBFS, preset for speech. A
// field takes its value when it is left or stepped; a value the range cannot take gives way to the
// one that applies.
type Range = keyof TargetRange;
type End = 'from' | 'to';

const RANGES: readonly Range[] = ['peak', 'mean'];
const ENDS: readonly End[] = ['from', 'to'];

const { t } = useI18n();
const microphone = useMicrophoneStore();
const { target } = storeToRefs(microphone);

const labelOf = (range: Range, end: End): string =>
  t(end === 'from' ? `level.target.${range}From` : 'level.target.to');

function onChange(range: Range, end: End, event: Event): void {
  const field = event.target as HTMLInputElement;
  const next = { ...target.value, [range]: { ...target.value[range], [end]: field.valueAsNumber } };
  if (!microphone.setTarget(next)) {
    field.value = String(target.value[range][end]);
  }
}
</script>

<template>
  <section class="space-y-3">
    <div v-for="range in RANGES" :key="range" class="flex flex-wrap items-center gap-2">
      <label v-for="end in ENDS" :key="end" class="flex flex-col gap-1 text-xs text-zinc-600">
        {{ labelOf(range, end) }}
        <input
          type="number"
          min="-60"
          max="0"
          class="w-20"
          :class="FIELD"
          :value="target[range][end]"
          :data-testid="`target-${range}-${end}`"
          @change="onChange(range, end, $event)"
        />
      </label>
    </div>
    <p class="text-xs text-zinc-500">{{ t('level.target.note') }}</p>
  </section>
</template>
