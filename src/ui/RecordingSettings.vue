<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';
import { RECORDING_CHOICES } from '../microphone/preference';

import ChoiceChips from './ChoiceChips.vue';

// The section "Sound recording": how many seconds before the completion the profile keeps.
const { t } = useI18n();
const microphone = useMicrophoneStore();
const { recordingSeconds } = storeToRefs(microphone);

const options = computed(() =>
  RECORDING_CHOICES.map((seconds) => ({
    key: String(seconds),
    value: seconds,
    label: t('profile.recording.seconds', { seconds }),
  })),
);
</script>

<template>
  <section class="space-y-2">
    <ChoiceChips
      :options="options"
      :selected="String(recordingSeconds)"
      :aria-label="t('profile.recording.label')"
      data-testid="recording-options"
      @choose="microphone.setRecordingSeconds"
    />
    <p class="text-xs text-zinc-500">{{ t('profile.recording.note') }}</p>
  </section>
</template>
