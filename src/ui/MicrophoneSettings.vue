<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';

import { FIELD } from './control-styles';
import FactList from './FactList.vue';
import { deviceFacts, microphoneName } from './microphone-facts';

// The section "Microphone" of the settings, after the camera of cam_gradr: the choice of the
// microphone, which applies at once, and what the browser reports about it while it is measured.
const { t } = useI18n();
const microphone = useMicrophoneStore();
const { devices, selectedDeviceId, facts, status } = storeToRefs(microphone);

const list = computed(() => (facts.value === null ? null : deviceFacts(facts.value)));

function onDevice(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  void microphone.selectDevice(value === '' ? null : value);
}
</script>

<template>
  <section class="space-y-3">
    <label class="flex flex-col gap-1 text-sm">
      {{ t('microphone.settings.device') }}
      <select
        :class="FIELD"
        :value="selectedDeviceId ?? ''"
        :disabled="status === 'starting'"
        data-testid="microphone-choice"
        @change="onDevice"
      >
        <option value="">{{ t('microphone.settings.default') }}</option>
        <option v-for="(device, index) in devices" :key="device.id" :value="device.id">
          {{ microphoneName(device, index) }}
        </option>
      </select>
    </label>
    <template v-if="list !== null">
      <FactList :facts="list" data-testid="microphone-facts" />
      <p class="text-xs text-zinc-500">{{ t('microphone.settings.note') }}</p>
    </template>
    <p v-else class="text-xs text-zinc-500" data-testid="microphone-waiting">
      {{ t('microphone.settings.waiting') }}
    </p>
  </section>
</template>
