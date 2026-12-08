<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';

const { t } = useI18n();
const microphone = useMicrophoneStore();
const { status } = storeToRefs(microphone);

// "On" while the measurement starts or runs. After an error it is off, as the stage says: a click
// starts it again. The error itself is shown on the stage of the tab, not here.
const isOn = computed(() => status.value === 'live' || status.value === 'starting');
const label = computed(() => {
  if (status.value === 'starting') {
    return t('microphone.toggle.starting');
  }
  return t(isOn.value ? 'microphone.toggle.stop' : 'microphone.toggle.start');
});

// Green to start, yellow while starting, red to stop.
const buttonClass = computed(() => {
  if (status.value === 'starting') {
    return 'border-amber-500 bg-amber-400 text-zinc-950 hover:bg-amber-500';
  }
  return isOn.value
    ? 'border-red-700 bg-red-700 text-white hover:bg-red-800'
    : 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800';
});

function toggle(): void {
  if (isOn.value) {
    microphone.stop();
  } else {
    void microphone.start();
  }
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-label="t('microphone.toggle.label')"
    class="cursor-pointer rounded border px-3 py-1 text-sm"
    :class="buttonClass"
    :aria-checked="isOn"
    :data-status="status"
    data-testid="measure-toggle"
    @click="toggle"
  >
    {{ label }}
  </button>
</template>
