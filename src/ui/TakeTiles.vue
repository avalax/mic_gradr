<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed, nextTick, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useRoundStore } from '../adjust/round-store';
import { formatDecimal } from '../lang/format';
import { scalePosition } from '../level/decibel';
import { LOUDNESSES, placeOf, rangeOf } from '../level/round';
import type { Loudness, Range } from '../level/round';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { TEXT_BUTTON } from './control-styles';
import { focusById } from './focus';
import IconButton from './IconButton.vue';
import { PLAY_PATH, SPEAKER_PATH, STOP_PATH, WAVE_PATHS } from './icons';
import LineIcon from './LineIcon.vue';
import { usePlayback } from './playback';
import { goalText, livePlace, loudnessLow, loudnessName, PLACE_FILL } from './round-view';
import { rovingTarget } from './roving';

// The three recordings of a round as tiles side by side, one column of the level each, on a shared
// scale from −60 dBFS at the bottom to 0 dBFS at the top. The head of a tile names its state and
// chooses it (a radio group); the chosen tile follows the microphone and records, a recorded one
// plays. While a recording runs nothing plays, so that the loudspeaker does not reach the microphone.
type TileState = 'ready' | 'redo' | 'silent' | 'recording' | 'done' | 'next' | 'open';

const { t } = useI18n();
const rounds = useRoundStore();
const { takes, chosen, recording, silent } = storeToRefs(rounds);
const { readings, target } = storeToRefs(useMicrophoneStore());
const playback = usePlayback();
const { playing } = playback;

const TICKS = [0, -6, -12, -24, -36, -48, -60] as const;

// The quiet range starts above the noise floor: the one of the quiet recording, or while it is
// being recorded the one measured now.
function rangeFor(loudness: Loudness): Range {
  const quiet = takes.value.quiet;
  const noise = quiet === undefined ? readings.value.noiseFloor : quiet.noiseFloor;
  return rangeOf(loudness, target.value, noise);
}

const missing = computed(() =>
  LOUDNESSES.filter((loudness) => loudness !== chosen.value && takes.value[loudness] === undefined),
);

function stateOf(loudness: Loudness): TileState {
  if (recording.value === loudness) {
    return 'recording';
  }
  if (chosen.value === loudness) {
    if (silent.value === loudness) {
      return 'silent';
    }
    return takes.value[loudness] === undefined ? 'ready' : 'redo';
  }
  if (takes.value[loudness] !== undefined) {
    return 'done';
  }
  return missing.value[0] === loudness ? 'next' : 'open';
}

const LABEL: Readonly<Record<TileState, string>> = {
  ready: 'adjust.tile.ready',
  redo: 'adjust.tile.redo',
  silent: 'adjust.tile.silent',
  recording: 'adjust.tile.recording',
  done: 'adjust.tile.done',
  next: 'adjust.tile.next',
  open: 'adjust.tile.open',
};

const percent = (value: number): string => `${String(value)}%`;

const tiles = computed(() =>
  LOUDNESSES.map((loudness, index) => {
    const state = stateOf(loudness);
    const range = rangeFor(loudness);
    const take = takes.value[loudness];
    const isChosen = loudness === chosen.value;
    let column: { level: number; hold: number | null; fill: string } | null = null;
    let value: number | null = null;
    if (isChosen) {
      const { current, speechPeak, clips } = readings.value;
      column = {
        level: scalePosition(current),
        hold: speechPeak === null ? null : scalePosition(speechPeak),
        fill: PLACE_FILL[livePlace(speechPeak, clips, range)],
      };
      value = speechPeak;
    } else if (take !== undefined) {
      const peak = scalePosition(take.peak);
      column = { level: peak, hold: peak, fill: PLACE_FILL[placeOf(take, range)] };
      value = take.peak;
    }
    const from = scalePosition(range.from);
    const isPlaying = playing.value === loudness;
    return {
      loudness,
      index,
      state,
      isChosen,
      take,
      isPlaying,
      play: t(`adjust.play.${isPlaying ? 'stop' : 'start'}`, { loudness: loudnessLow(loudness) }),
      label: t(LABEL[state]),
      zone: { bottom: percent(from), height: percent(Math.max(0, scalePosition(range.to) - from)) },
      column,
      value:
        value === null
          ? t('level.values.none')
          : t('level.values.dbfs', { value: formatDecimal(value) }),
      goal: goalText(range),
    };
  }),
);

function onHeadKey(event: KeyboardEvent, index: number): void {
  const next = rovingTarget(event.key, index, LOUDNESSES.length, true);
  if (next === null) {
    return;
  }
  event.preventDefault();
  for (const [position, loudness] of LOUDNESSES.entries()) {
    if (position === next) {
      rounds.choose(loudness);
      focusById(`tile-${loudness}`);
    }
  }
}

function record(): void {
  playback.stop();
  rounds.record();
}

// When a recording ends, the next loudness is chosen: the focus follows to its button, so that the
// keyboard does not lose its place with the button that went away.
watch(recording, async (now, before) => {
  if (now === null && before !== null) {
    await nextTick();
    focusById(`record-${chosen.value}`);
  }
});
</script>

<template>
  <div
    class="grid grid-cols-[34px_repeat(3,minmax(0,1fr))] grid-rows-[auto_190px_auto_auto_auto] items-center justify-items-center gap-x-7 gap-y-1.5 pr-3"
    role="radiogroup"
    :aria-label="t('adjust.tile.group')"
    data-testid="take-tiles"
  >
    <div class="relative col-start-1 row-start-2 h-full self-stretch justify-self-stretch">
      <span
        v-for="tick in TICKS"
        :key="tick"
        class="absolute right-0 translate-y-1/2 text-[10px] tabular-nums text-zinc-500"
        :style="{ bottom: percent(scalePosition(tick)) }"
        aria-hidden="true"
        >{{ formatDecimal(tick, 0) }}</span
      >
    </div>
    <template v-for="tile in tiles" :key="tile.loudness">
      <div
        class="-mx-3 -my-2.5 self-stretch justify-self-stretch rounded-lg"
        :class="[
          tile.isChosen ? 'border-2 border-zinc-800 bg-surface' : 'border border-zinc-300',
          tile.state === 'done' ? 'bg-surface' : '',
          tile.state === 'next' || tile.state === 'open' ? 'border-dashed' : '',
        ]"
        :style="{ gridColumn: tile.index + 2, gridRow: '1 / -1' }"
      ></div>
      <button
        :id="`tile-${tile.loudness}`"
        type="button"
        role="radio"
        :aria-checked="tile.isChosen"
        :tabindex="tile.isChosen ? 0 : -1"
        class="focus-ring-inset z-[1] -mx-3 -mt-2.5 flex min-h-10 items-center justify-center gap-2 self-stretch justify-self-stretch rounded-t-lg px-1.5 text-[13px] font-semibold"
        :class="{
          'bg-zinc-800 text-zinc-50': tile.state === 'done',
          'border-b border-zinc-300': tile.isChosen,
          'text-zinc-500': tile.state === 'next' || tile.state === 'open',
        }"
        :style="{ gridColumn: tile.index + 2, gridRow: 1 }"
        :data-testid="`tile-${tile.loudness}`"
        :data-state="tile.state"
        @click="rounds.choose(tile.loudness)"
        @keydown="onHeadKey($event, tile.index)"
      >
        <LineIcon class="size-[18px]">
          <path :d="SPEAKER_PATH" />
          <path v-for="wave in WAVE_PATHS.slice(0, tile.index + 1)" :key="wave" :d="wave" />
        </LineIcon>
        {{ loudnessName(tile.loudness) }}
        <small class="font-normal">{{ tile.label }}</small>
      </button>
      <div
        class="relative z-[1] h-full w-[88px] overflow-hidden rounded border border-zinc-500 bg-zinc-100"
        :style="{ gridColumn: tile.index + 2, gridRow: 2 }"
        :data-testid="`column-${tile.loudness}`"
      >
        <div
          class="absolute inset-x-0 z-[1] border-y-2 border-dashed border-zinc-900 bg-[#4f8f5b]/20"
          :style="tile.zone"
        ></div>
        <template v-if="tile.column !== null">
          <div
            class="absolute inset-x-0 bottom-0"
            :class="tile.column.fill"
            :style="{ height: percent(tile.column.level) }"
            data-testid="column-fill"
          ></div>
          <div
            v-if="tile.column.hold !== null"
            class="absolute inset-x-0 z-[2] h-[3px] translate-y-1/2 bg-zinc-900"
            :style="{ bottom: percent(tile.column.hold) }"
          ></div>
        </template>
      </div>
      <span
        class="z-[1] font-mono text-[13px] tabular-nums"
        :style="{ gridColumn: tile.index + 2, gridRow: 3 }"
        :data-testid="`value-${tile.loudness}`"
        >{{ tile.value }}</span
      >
      <span
        class="z-[1] text-center text-xs text-zinc-500"
        :style="{ gridColumn: tile.index + 2, gridRow: 4 }"
        >{{ tile.goal }}</span
      >
      <span class="z-[1] min-h-7" :style="{ gridColumn: tile.index + 2, gridRow: 5 }">
        <button
          v-if="tile.isChosen"
          :id="`record-${tile.loudness}`"
          type="button"
          :class="TEXT_BUTTON"
          :data-testid="`record-${tile.loudness}`"
          @click="tile.state === 'recording' ? rounds.abort() : record()"
        >
          <span
            class="mr-1.5 inline-block size-2.5 bg-current align-[-1px]"
            :class="tile.state === 'recording' ? 'rounded-sm' : 'rounded-full'"
          ></span>
          {{ t(tile.state === 'recording' ? 'adjust.tile.abort' : 'adjust.tile.record') }}
        </button>
        <IconButton
          v-else-if="tile.take !== undefined"
          :label="tile.play"
          size="sm"
          :on="tile.isPlaying"
          :disabled="recording !== null"
          :data-testid="`play-${tile.loudness}`"
          @click="playback.toggle(tile.loudness, tile.take.recording)"
        >
          <path :d="tile.isPlaying ? STOP_PATH : PLAY_PATH" />
        </IconButton>
      </span>
    </template>
  </div>
</template>
