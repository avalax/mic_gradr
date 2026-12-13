<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useAdjustStore } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import type { ShownRound } from '../adjust/round-store';
import { formatDecimal } from '../lang/format';
import { scalePosition } from '../level/decibel';
import { LOUDNESSES, QUIET_ABOVE_NOISE_DB } from '../level/round';
import type { RoundVerdict } from '../level/round';
import { peakAt } from '../level/sample-tail';

import { LINK_BUTTON, TEXT_BUTTON } from './control-styles';
import IconButton from './IconButton.vue';
import { PLAY_PATH, STOP_PATH } from './icons';
import { detectSystem, WINDOWS_SOUND_SETTINGS } from './operating-system';
import {
  goalText,
  judgmentOf,
  loudnessLow,
  loudnessName,
  PLACE_FILL,
  roundInstructionOf,
} from './round-view';
import { usePlayback } from './playback';
import PositionScale from './PositionScale.vue';

// Step 2 of a round: the verdict of the round and what to do, with the estimate of the position of
// the control on its scale once two rounds give one; then one row per recording with its
// peak against its own range and its judgment. ▷ plays a recording; while it plays, its bar follows
// the sound. "Record again" starts the next round; a recording read too loud or too quiet is recorded
// anew on its own.
const props = defineProps<{ round: ShownRound }>();
defineEmits<{ goto: ['pegel' | 'profil'] }>();

const { t } = useI18n();
const rounds = useRoundStore();
const { gainPlace } = storeToRefs(useAdjustStore());
const system = detectSystem(navigator.userAgent);
const { playing, position, toggle } = usePlayback();

const DOT: Readonly<Record<RoundVerdict, string>> = {
  inTarget: 'bg-[#4f8f5b]',
  clipping: 'bg-[#b2402f]',
  tooHigh: 'bg-[#c9962a]',
  tooLow: 'bg-[#c9962a]',
  noiseTooHigh: 'bg-[#c9962a]',
  retake: 'bg-[#c9962a]',
};
const TICKS = [-60, -36, -24, -12, -6, 0] as const;
// The columns of a row and of the axis below: the scale keeps at least 6rem, its width in the mockup
// at a window of 1280 px; where the stage is narrower, the name and the judgment give way and wrap.
const ROW_COLUMNS =
  'grid-cols-[26px_minmax(6.5rem,10.5rem)_minmax(6rem,1fr)_6rem_minmax(6rem,10rem)]';
// Where the scale is narrower than 9.5rem, the label −6 would run into −12 and 0; it is left out.
const CROWDED_TICK = -6;
const percent = (value: number): string => `${String(value)}%`;

// The result appears as in the mockup: the peaks grow one after the other, each judgment follows its
// peak, then the verdict and the instruction, 3.6 s in all; with reduced motion it stands at once,
// without delays too, since a delay alone already holds the starting style. The delays of the rows
// follow the order of LOUDNESSES.
const GROW =
  'origin-left motion-safe:transition-transform motion-safe:duration-600 motion-safe:ease-out starting:scale-x-0';
const FADE = 'motion-safe:transition-opacity motion-safe:duration-400 starting:opacity-0';
const PEAK_DELAYS = [
  'motion-safe:delay-400',
  'motion-safe:delay-1200',
  'motion-safe:delay-2000',
] as const;
const JUDGMENT_DELAYS = [
  'motion-safe:delay-1000',
  'motion-safe:delay-1800',
  'motion-safe:delay-2600',
] as const;
const HEAD_DELAY = 'motion-safe:delay-3200';

const view = computed(() => {
  const { takes, result: judged, position: noted, estimate } = props.round;
  const rows = LOUDNESSES.map((loudness) => {
    const take = takes[loudness];
    const range = judged.ranges[loudness];
    const place = judged.places[loudness];
    const from = scalePosition(range.from);
    const noise = range.from - QUIET_ABOVE_NOISE_DB;
    const isPlaying = playing.value === loudness;
    const level = isPlaying ? peakAt(take.recording, position.value) : take.peak;
    return {
      loudness,
      recording: take.recording,
      isPlaying,
      play: t(`adjust.play.${isPlaying ? 'stop' : 'start'}`, { loudness: loudnessLow(loudness) }),
      goal: goalText(range),
      fill: PLACE_FILL[place],
      level: percent(scalePosition(level)),
      zone: { left: percent(from), width: percent(Math.max(0, scalePosition(range.to) - from)) },
      noise: loudness === 'quiet' && Number.isFinite(noise) ? percent(scalePosition(noise)) : null,
      value: t('level.values.dbfs', { value: formatDecimal(take.peak) }),
      judgment: judgmentOf(loudness, place, range, take.peak),
    };
  });
  return {
    verdict: judged.verdict,
    peak: formatDecimal(takes.usual.peak),
    instruction: roundInstructionOf(judged, takes, gainPlace.value, system, estimate),
    estimate,
    position: noted,
    retake: judged.retake,
    rows,
  };
});
</script>

<template>
  <div class="flex flex-col gap-4" data-testid="result-view">
    <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1" :class="[FADE, HEAD_DELAY]">
      <b class="flex items-center gap-2.5 text-2xl font-semibold" data-testid="round-verdict">
        <span class="size-3.5 rounded-sm" :class="DOT[view.verdict]"></span>
        {{ t(`adjust.result.verdicts.${view.verdict}`) }}
      </b>
      <span class="ml-auto font-mono text-2xl tabular-nums">
        {{ view.peak }} <small class="text-xs text-zinc-500">{{ t('adjust.result.unit') }}</small>
      </span>
    </div>

    <div
      class="rounded-lg border border-zinc-400 bg-surface px-4 py-3 text-sm text-zinc-700"
      :class="[FADE, HEAD_DELAY]"
      data-testid="instruction"
    >
      <template v-if="view.instruction !== null">
        <b class="mb-0.5 block text-lg font-semibold text-zinc-900" data-testid="instruction-title">
          {{ view.instruction.title }}
        </b>
        <p>
          {{ view.instruction.text }}
          <a
            v-if="view.instruction.settingsLink"
            :href="WINDOWS_SOUND_SETTINGS"
            :class="LINK_BUTTON"
          >
            {{ t('adjust.help.openSettings') }}
          </a>
        </p>
        <template v-if="view.estimate !== null">
          <PositionScale class="mt-2" :estimate="view.estimate" />
          <p v-if="view.estimate.kind === 'estimate'" class="text-xs" data-testid="estimate-text">
            <b class="font-semibold">{{
              t('adjust.estimate.title', { estimate: view.estimate.estimate })
            }}</b>
            {{ t('adjust.estimate.range', { from: view.estimate.from, to: view.estimate.to }) }}
          </p>
        </template>
      </template>
      <template v-else>
        <b class="mb-0.5 block text-lg font-semibold text-zinc-900" data-testid="instruction-title">
          {{ t('adjust.result.instruction.doneTitle') }}
        </b>
        <i18n-t
          :keypath="
            view.position === ''
              ? 'adjust.result.instruction.done'
              : 'adjust.result.instruction.donePosition'
          "
          tag="p"
          scope="global"
        >
          <template #position>{{ view.position }}</template>
          <template #check>
            <button
              type="button"
              :class="LINK_BUTTON"
              data-testid="goto-pegel"
              @click="$emit('goto', 'pegel')"
            >
              {{ t('adjust.result.instruction.checkLink') }}
            </button>
          </template>
        </i18n-t>
        <button
          type="button"
          :class="LINK_BUTTON"
          data-testid="goto-profile"
          @click="$emit('goto', 'profil')"
        >
          {{ t('adjust.result.instruction.toProfile') }}
        </button>
      </template>
    </div>

    <div class="grid gap-1.5" role="group" :aria-label="t('adjust.result.group')">
      <div
        v-for="(row, index) in view.rows"
        :key="row.loudness"
        class="grid items-center gap-2.5 text-[13px]"
        :class="ROW_COLUMNS"
        :data-testid="`row-${row.loudness}`"
      >
        <IconButton
          :label="row.play"
          size="sm"
          :on="row.isPlaying"
          data-testid="row-play"
          @click="toggle(row.loudness, row.recording)"
        >
          <path :d="row.isPlaying ? STOP_PATH : PLAY_PATH" />
        </IconButton>
        <span class="grid leading-tight">
          <b class="font-semibold">{{ loudnessName(row.loudness) }}</b>
          <small class="text-[11px] text-zinc-500">{{ row.goal }}</small>
        </span>
        <div class="relative h-3.5 overflow-hidden rounded border border-zinc-500 bg-zinc-100">
          <div
            v-if="row.noise !== null"
            class="absolute inset-y-0 left-0 z-[1] bg-[repeating-linear-gradient(135deg,#71717a59_0_3px,transparent_3px_6px)]"
            :style="{ width: row.noise }"
          ></div>
          <div
            class="absolute inset-y-0 z-[1] border-x-2 border-dashed border-zinc-900 bg-[#4f8f5b]/20"
            :style="row.zone"
          ></div>
          <div
            class="absolute inset-y-0 left-0"
            :class="[row.fill, GROW, PEAK_DELAYS[index]]"
            :style="{ width: row.level }"
            data-testid="row-fill"
          ></div>
        </div>
        <span class="text-right font-mono tabular-nums">{{ row.value }}</span>
        <span
          class="flex items-center gap-2 text-xs font-semibold"
          :class="[FADE, JUDGMENT_DELAYS[index]]"
          data-testid="row-judgment"
        >
          <span class="size-2.5 shrink-0 rounded-sm" :class="row.fill"></span>
          {{ row.judgment }}
        </span>
      </div>
      <div class="grid gap-2.5 text-[10px] text-zinc-500" :class="ROW_COLUMNS" aria-hidden="true">
        <span class="@container relative col-start-3 h-3.5">
          <span
            v-for="tick in TICKS"
            :key="tick"
            class="absolute -translate-x-1/2 tabular-nums first:translate-x-0 last:-translate-x-full"
            :class="{ '@max-[9.5rem]:hidden': tick === CROWDED_TICK }"
            :style="{ left: percent(scalePosition(tick)) }"
            >{{ formatDecimal(tick, 0) }}</span
          >
        </span>
      </div>
    </div>

    <div>
      <button
        id="round-again"
        type="button"
        :class="TEXT_BUTTON"
        data-testid="round-again"
        @click="view.retake === null ? rounds.again() : rounds.retake(view.retake)"
      >
        {{
          view.retake === null
            ? t('adjust.result.again')
            : t('adjust.result.retake', { loudness: loudnessLow(view.retake) })
        }}
      </button>
    </div>
  </div>
</template>
