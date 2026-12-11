<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';

import FactList from './FactList.vue';
import { processingFacts } from './microphone-facts';

// The section "Processing by the browser": what the app asks for, what the browser really does,
// and the choice to measure with the processing of conferencing programs.
const { t } = useI18n();
const microphone = useMicrophoneStore();
const { facts, processing } = storeToRefs(microphone);

const list = computed(() => (facts.value === null ? null : processingFacts(facts.value)));

function onChange(event: Event): void {
  void microphone.setProcessing((event.target as HTMLInputElement).checked);
}
</script>

<template>
  <section class="space-y-3">
    <p class="text-xs text-zinc-600" data-testid="processing-intro">
      {{ t(processing ? 'microphone.processing.processed' : 'microphone.processing.raw') }}
    </p>
    <FactList v-if="list !== null" :facts="list" data-testid="processing-facts" />
    <p v-else class="text-xs text-zinc-500">{{ t('microphone.settings.waiting') }}</p>
    <label class="flex items-start gap-2 text-xs text-zinc-600">
      <input
        type="checkbox"
        class="mt-0.5 accent-emerald-700"
        :checked="processing"
        data-testid="processing-choice"
        @change="onChange"
      />
      <span>{{ t('microphone.processing.use') }}</span>
    </label>
  </section>
</template>
