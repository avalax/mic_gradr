<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';

import { LINK_BUTTON } from './control-styles';
import LevelHistory from './LevelHistory.vue';
import LevelMeter from './LevelMeter.vue';
import LevelStage from './LevelStage.vue';
import LevelValues from './LevelValues.vue';
import MeanMeter from './MeanMeter.vue';
import StageAdvice from './StageAdvice.vue';
import { targetValues } from './target-texts';
import VerdictLine from './VerdictLine.vue';

// The tab "Check level": the running measurement with all its values. What to change at the control is
// the subject of the tab "Adjust level", to which the text column leads.
defineEmits<{ goto: ['adjust'] }>();

const { t } = useI18n();
const { readings, history, target, recordingSeconds } = storeToRefs(useMicrophoneStore());
</script>

<template>
  <section class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] lg:items-start lg:gap-6">
    <aside class="space-y-3 pb-4 lg:col-start-2 lg:row-start-1 lg:pb-0">
      <p class="text-sm text-zinc-700">{{ t('pegel.intro.purpose', targetValues(target)) }}</p>
      <i18n-t keypath="pegel.intro.toAdjust" tag="p" class="text-sm text-zinc-700" scope="global">
        <template #tab>
          <button
            type="button"
            :class="LINK_BUTTON"
            data-testid="goto-adjust"
            @click="$emit('goto', 'adjust')"
          >
            {{ t('app.tabs.adjust') }}
          </button>
        </template>
      </i18n-t>
      <p class="text-xs text-zinc-500">{{ t('adjust.privacy', { seconds: recordingSeconds }) }}</p>
    </aside>

    <div
      class="grid min-w-0 grid-cols-[minmax(0,1fr)_14rem] items-stretch gap-x-3 lg:col-start-1 lg:row-start-1"
    >
      <LevelStage
        v-slot="{ verdict }"
        :hint="t('pegel.hint')"
        :placeholder="t('microphone.placeholder')"
      >
        <VerdictLine :verdict="verdict" />
        <LevelMeter
          :current="readings.current"
          :peak="readings.speechPeak"
          :target="target"
          :verdict="verdict"
        />
        <StageAdvice :verdict="verdict" />
        <MeanMeter :mean="readings.mean" :range="target.mean" />
        <LevelHistory :history="history" :range="target.peak" />
      </LevelStage>
      <LevelValues />
    </div>
  </section>
</template>
