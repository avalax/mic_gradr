<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import type { Verdict } from '../level/verdict';
import { SPEECH_TARGET } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { LINK_BUTTON } from './control-styles';
import { instructionOf } from './guidance';
import { detectSystem, WINDOWS_SOUND_SETTINGS } from './operating-system';
import StageAdvice from './StageAdvice.vue';

// The instruction under the meter of the tab "Adjust level": which control to change, in which
// direction and by about how much. Where it has nothing to say about the control, the advice of the
// tab "Level" stands there.
const props = defineProps<{ verdict: Verdict }>();
defineEmits<{ goto: ['profil'] }>();

const { t } = useI18n();
const { readings, adjustment, adjusted } = storeToRefs(useMicrophoneStore());
const { gainPlace } = storeToRefs(useAdjustStore());
const system = detectSystem(navigator.userAgent);

const instruction = computed(() =>
  instructionOf(
    {
      verdict: props.verdict,
      readings: readings.value,
      change: adjustment.value,
      target: SPEECH_TARGET,
    },
    adjusted.value,
    gainPlace.value,
    system,
  ),
);
</script>

<template>
  <div
    v-if="instruction !== null"
    class="rounded-lg border border-zinc-400 bg-surface px-4 py-3 text-sm text-zinc-700"
    data-testid="instruction"
  >
    <b class="mb-0.5 block text-lg font-semibold text-zinc-900" data-testid="instruction-title">
      {{ instruction.title }}
    </b>
    <p>
      {{ instruction.text }}
      <a v-if="instruction.settingsLink" :href="WINDOWS_SOUND_SETTINGS" :class="LINK_BUTTON">
        {{ t('adjust.instruction.openSettings') }}
      </a>
      <button
        v-if="adjusted"
        type="button"
        :class="LINK_BUTTON"
        data-testid="goto-profile"
        @click="$emit('goto', 'profil')"
      >
        {{ t('adjust.instruction.toProfile') }}
      </button>
    </p>
  </div>
  <StageAdvice v-else :verdict="verdict" />
</template>
