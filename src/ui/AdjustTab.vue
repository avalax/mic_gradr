<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';

import { SPEECH_TARGET } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import LevelMeter from './LevelMeter.vue';
import LevelStage from './LevelStage.vue';
import VerdictLine from './VerdictLine.vue';

const { t } = useI18n();
const { readings } = storeToRefs(useMicrophoneStore());
</script>

<template>
  <!-- The work area on the left, the text column on the right; on a narrow window the text comes
       first. -->
  <section class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] lg:items-start lg:gap-6">
    <aside class="space-y-3 pb-4 lg:col-start-2 lg:row-start-1 lg:pb-0">
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.purpose') }}</p>
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.howTo') }}</p>
      <p class="text-xs text-zinc-500">{{ t('adjust.privacy') }}</p>
    </aside>

    <div class="min-w-0 lg:col-start-1 lg:row-start-1">
      <LevelStage v-slot="{ verdict }">
        <VerdictLine :verdict="verdict" />
        <LevelMeter
          :current="readings.current"
          :peak="readings.speechPeak"
          :target="SPEECH_TARGET"
          :verdict="verdict"
        />
      </LevelStage>
    </div>
  </section>
</template>
