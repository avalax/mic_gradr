<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import type { GainPlace } from '../adjust/adjust-store';
import { SPEECH_TARGET } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import AdjustInstruction from './AdjustInstruction.vue';
import AdjustSteps from './AdjustSteps.vue';
import ChoiceChips from './ChoiceChips.vue';
import LevelMeter from './LevelMeter.vue';
import LevelStage from './LevelStage.vue';
import SystemHelp from './SystemHelp.vue';
import VerdictLine from './VerdictLine.vue';

// The tab "Adjust level": where the level is set, the running measurement with the instruction for
// the control, and the steps beside it. The text column holds the text to read aloud and where the
// control of the operating system lies. The completion leads to the profile.
defineEmits<{ goto: ['profil'] }>();

const { t } = useI18n();
const { readings } = storeToRefs(useMicrophoneStore());
const adjust = useAdjustStore();
const { gainPlace } = storeToRefs(adjust);

const PLACES: readonly GainPlace[] = ['os', 'device'];

const places = computed(() =>
  PLACES.map((key) => ({
    key,
    value: key,
    label: t(`adjust.place.${key}.label`),
    detail: t(`adjust.place.${key}.detail`),
    hint: t(`adjust.place.${key}.hint`),
  })),
);
</script>

<template>
  <!-- The work area on the left, the text column on the right; on a narrow window the text comes
       first. -->
  <section class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] lg:items-start lg:gap-6">
    <aside class="space-y-3 pb-4 lg:col-start-2 lg:row-start-1 lg:pb-0">
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.choose') }}</p>
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.finish') }}</p>
      <p
        class="border-l-3 border-zinc-400 bg-zinc-100 px-3 py-2 text-sm leading-snug text-zinc-800"
        data-testid="sample-text"
      >
        <b class="mb-0.5 block text-[11px] font-semibold text-zinc-600">
          {{ t('adjust.sample.title') }}
        </b>
        {{ t('adjust.sample.text') }}
      </p>
      <SystemHelp :place="gainPlace" />
      <p class="text-xs text-zinc-500">{{ t('adjust.privacy') }}</p>
    </aside>

    <div class="min-w-0 space-y-3 lg:col-start-1 lg:row-start-1">
      <div class="space-y-1.5">
        <h2 id="gain-place-question" class="text-sm font-semibold">
          {{ t('adjust.place.question') }}
        </h2>
        <ChoiceChips
          variant="cards"
          :options="places"
          :selected="gainPlace"
          aria-labelledby="gain-place-question"
          data-testid="gain-place"
          @choose="adjust.chooseGainPlace($event)"
        />
      </div>
      <div class="grid min-w-0 grid-cols-[minmax(0,1fr)_14rem] items-stretch gap-x-3">
        <LevelStage
          v-slot="{ verdict }"
          :hint="t('adjust.hint')"
          :placeholder="t('adjust.placeholder')"
        >
          <VerdictLine :verdict="verdict" />
          <LevelMeter
            :current="readings.current"
            :peak="readings.speechPeak"
            :target="SPEECH_TARGET"
            :verdict="verdict"
          />
          <AdjustInstruction :verdict="verdict" @goto="$emit('goto', 'profil')" />
        </LevelStage>
        <AdjustSteps @goto="$emit('goto', 'profil')" />
      </div>
    </div>
  </section>
</template>
