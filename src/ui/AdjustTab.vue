<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, nextTick, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import type { GainPlace } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import { useMicrophoneStore } from '../microphone/microphone-store';

import AdjustSteps from './AdjustSteps.vue';
import ChoiceChips from './ChoiceChips.vue';
import { focusById } from './focus';
import LevelStage from './LevelStage.vue';
import RecordingView from './RecordingView.vue';
import ResultView from './ResultView.vue';
import SystemHelp from './SystemHelp.vue';

// The tab "Adjust level": where the level is set, and the rounds on the stage: the same text recorded
// quiet, usual and loud, then the result, with the steps beside it. The text column says how it goes
// and where the control of the operating system lies. The completion leads to "Check level" and to
// the profile.
defineEmits<{ goto: ['pegel' | 'profil'] }>();

const { t } = useI18n();
const { deviceLabel } = storeToRefs(useMicrophoneStore());
const { step, round, chosen, shown } = storeToRefs(useRoundStore());
const adjust = useAdjustStore();
const { gainPlace } = storeToRefs(adjust);

const band = computed(() =>
  t(`adjust.band.${step.value}`, {
    round: round.value,
    device: deviceLabel.value === '' ? t('microphone.band.unnamed') : deviceLabel.value,
  }),
);
const hint = computed(() =>
  step.value === 'recording' ? t(`adjust.loudness.${chosen.value}.hint`) : undefined,
);

// The view that leaves takes its buttons along: when the focus went with them, it goes to the button
// of the view that comes.
watch(step, async (next) => {
  await nextTick();
  if (document.activeElement === document.body) {
    focusById(next === 'result' ? 'round-again' : `record-${chosen.value}`);
  }
});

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
        <LevelStage :hint="hint" :placeholder="t('adjust.placeholder')" :live-band="band">
          <RecordingView v-if="shown === null" />
          <ResultView
            v-else
            :takes="shown.takes"
            :result="shown.result"
            @goto="$emit('goto', $event)"
          />
        </LevelStage>
        <AdjustSteps @goto="$emit('goto', 'profil')" />
      </div>
    </div>
  </section>
</template>
