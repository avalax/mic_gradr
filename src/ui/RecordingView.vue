<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useRoundStore } from '../adjust/round-store';
import { LOUDNESSES, rangeOf } from '../level/round';
import type { Place } from '../level/round';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { livePlace, loudnessLow } from './round-view';
import StageAdvice from './StageAdvice.vue';
import TakeTiles from './TakeTiles.vue';

// Step 1 of a round: the text to read on the stage, set in the loudness asked for, with the time bar
// of the running recording, which starts again with each loudness; below it the three tiles. While
// recording, the read words are marked, each in the colour of the level while it was read. A silent
// or processed signal is named below the tiles.
const { t } = useI18n();
const rounds = useRoundStore();
const { chosen, recording, silent, progress, takes } = storeToRefs(rounds);
const { readings, target, recordingSeconds, measuredSeconds, verdict } =
  storeToRefs(useMicrophoneStore());

const STYLE = {
  quiet: 'text-[0.9375rem] font-light text-zinc-500',
  usual: 'text-lg',
  loud: 'text-[1.375rem] font-bold',
} as const;

const MARK: Readonly<Record<Place, string>> = {
  inside: 'text-zinc-900 shadow-[inset_0_-0.42em_0_#4f8f5b73]',
  above: 'text-zinc-900 shadow-[inset_0_-0.42em_0_#c9962a8c]',
  below: 'text-zinc-900 shadow-[inset_0_-0.42em_0_#71717a73]',
  clipped: 'text-zinc-900 shadow-[inset_0_-0.42em_0_#b2402f73]',
};

const words = computed(() => t('adjust.sample.text').split(' '));

// The place of each word read during the running recording, as the level stood when it was read.
const marks = ref<Place[]>([]);
const readCount = computed(() =>
  recording.value === null ? 0 : Math.floor(progress.value * (words.value.length + 1)),
);
function livePlaceNow(): Place {
  const quiet = takes.value.quiet;
  const noise = quiet === undefined ? readings.value.noiseFloor : quiet.noiseFloor;
  const { speechPeak, clips } = readings.value;
  return livePlace(speechPeak, clips, rangeOf(chosen.value, target.value, noise));
}
watch(readCount, (count) => {
  if (count > marks.value.length) {
    const place = livePlaceNow();
    marks.value = [
      ...marks.value,
      ...Array.from({ length: count - marks.value.length }, () => place),
    ];
  }
});
// A new recording, or another loudness, begins without marks.
watch([recording, chosen], () => {
  marks.value = [];
});

function markOf(index: number): string {
  const place = marks.value[index];
  return place === undefined ? '' : MARK[place];
}

const title = computed(() =>
  t('adjust.reading.title', {
    count: LOUDNESSES.indexOf(chosen.value) + 1,
    loudness: loudnessLow(chosen.value),
  }),
);
const timeLabel = computed(() =>
  recording.value === null
    ? t('adjust.reading.seconds', { seconds: recordingSeconds.value })
    : t('adjust.reading.left', {
        seconds: Math.max(0, Math.ceil(recordingSeconds.value - measuredSeconds.value)),
      }),
);
</script>

<template>
  <div class="flex flex-col gap-5" data-testid="recording-view">
    <div class="ml-[62px] mr-3 border-l-3 border-zinc-800 bg-surface px-4 py-3">
      <b class="mb-1 block text-[11px] font-semibold text-zinc-600" data-testid="reading-title">
        {{ title }}
      </b>
      <p class="leading-normal" :class="STYLE[chosen]" data-testid="reading-text">
        <template v-for="(word, index) in words" :key="index">
          <span :class="markOf(index)">{{ word }}</span>
          {{ ' ' }}
        </template>
      </p>
      <div class="mt-2.5 flex items-center gap-2.5 text-xs text-zinc-700">
        <div class="relative h-2 flex-1 rounded bg-zinc-200">
          <div
            class="absolute inset-y-0 left-0 rounded bg-zinc-800"
            :style="{ width: `${String(progress * 100)}%` }"
            data-testid="reading-time"
          ></div>
        </div>
        <span data-testid="reading-left">{{ timeLabel }}</span>
      </div>
      <p
        v-if="silent === chosen"
        class="mt-2 text-xs text-red-700 dark:text-red-400"
        role="alert"
        data-testid="reading-silent"
      >
        {{ t('adjust.reading.silent', { loudness: loudnessLow(chosen) }) }}
      </p>
    </div>
    <TakeTiles />
    <!-- A silent or processed signal makes every recording useless: the advice of "Check level"
         says why, before anything is recorded. -->
    <StageAdvice v-if="verdict === 'noSignal' || verdict === 'unreliable'" :verdict="verdict" />
  </div>
</template>
