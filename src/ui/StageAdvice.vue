<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';

import type { Verdict } from '../level/verdict';
import { SPEECH_TARGET } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { adviceOf } from './guidance';

// The hint under the meter: what is wrong and what to change. Which control that is, the tab
// "Adjust level" says.
const props = defineProps<{ verdict: Verdict }>();

const { readings, adjustment } = storeToRefs(useMicrophoneStore());

const advice = computed(() =>
  adviceOf({
    verdict: props.verdict,
    readings: readings.value,
    change: adjustment.value,
    target: SPEECH_TARGET,
  }),
);
</script>

<template>
  <p v-if="advice !== null" class="text-sm text-zinc-700" data-testid="advice">{{ advice }}</p>
</template>
