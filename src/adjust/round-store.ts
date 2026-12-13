import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';

import { judgeRound, LOUDNESSES } from '../level/round';
import type { Loudness, RoundResult, Take, Takes } from '../level/round';
import { useMicrophoneStore } from '../microphone/microphone-store';

import { useAdjustStore } from './adjust-store';
import { estimateOf } from './estimate';
import type { Estimate, RoundNote } from './estimate';

// The tab "Adjust level" either records or shows the result of a round.
export type RoundStep = 'recording' | 'result';

// The round as its result shows it: the three recordings and their judgment, the position of the
// control noted with it and, for the control of the operating system, the estimate of the position.
export interface ShownRound {
  takes: Takes;
  result: RoundResult;
  position: string;
  estimate: Estimate | null;
}

// A round whose three recordings all lie in their ranges, with the position noted with it: the
// profile takes it.
export interface Completion {
  round: number;
  takes: Takes;
  position: string;
}

// The rounds of the tab "Adjust level": the same text recorded quiet, usual and loud, then the result,
// then the next round, until the level lies in the target range. A recording lasts as long as the
// settings say, in audio time of the running measurement. When the result of a round appears, the
// position of the control the user entered is noted with it; afterwards the field belongs to the
// next round. A round that completes the adjustment asks for no change: while its result is shown,
// the field stays with it, so that a position entered late reaches its note and the profile.
export const useRoundStore = defineStore('round', () => {
  const microphone = useMicrophoneStore();
  const adjust = useAdjustStore();
  const round = ref(1);
  const step = ref<RoundStep>('recording');
  const takes = shallowRef<Partial<Record<Loudness, Take>>>({});
  // The loudness the next recording is for.
  const chosen = ref<Loudness>('quiet');
  // The loudness being recorded; null while nothing records.
  const recording = ref<Loudness | null>(null);
  // The loudness whose last recording held no speech.
  const silent = ref<Loudness | null>(null);
  // The round that completed the adjustment last; null before one did.
  const completedRound = ref<number | null>(null);
  // The rounds with a result, each with its position and its usual peak; the newest one last.
  const notes = shallowRef<RoundNote[]>([]);
  // The position noted with the round whose result appeared last.
  const noted = ref('');
  const listeners: ((completion: Completion) => void)[] = [];

  // How far the running recording is, from 0 to 1.
  const progress = computed(() =>
    recording.value === null
      ? 0
      : Math.min(1, microphone.measuredSeconds / microphone.recordingSeconds),
  );
  // The three recordings, once all are there.
  const complete = computed<Takes | null>(() => {
    const { quiet, usual, loud } = takes.value;
    if (quiet === undefined || usual === undefined || loud === undefined) {
      return null;
    }
    return { quiet, usual, loud };
  });
  // The round as the result step shows it, judged against the target range of the settings; null
  // while the tab records, also while one loudness is recorded anew.
  const shown = computed<ShownRound | null>(() => {
    const all = complete.value;
    if (all === null || step.value !== 'result') {
      return null;
    }
    const result = judgeRound(all, microphone.target);
    const estimate =
      adjust.gainPlace === 'os'
        ? estimateOf(notes.value, microphone.target.peak, result.change)
        : null;
    return { takes: all, result, position: noted.value, estimate };
  });

  function clear(): void {
    takes.value = {};
    chosen.value = 'quiet';
    recording.value = null;
    silent.value = null;
    step.value = 'recording';
  }

  // Records the chosen loudness: the values begin afresh, so that they hold this recording alone.
  function record(): void {
    if (microphone.status !== 'live' || recording.value !== null) {
      return;
    }
    silent.value = null;
    recording.value = chosen.value;
    microphone.resetValues();
  }

  function finish(loudness: Loudness): void {
    recording.value = null;
    const readings = microphone.takeReadings();
    if (readings.peak === null) {
      silent.value = loudness;
      return;
    }
    const sound = microphone.recordingOf(microphone.recordingSeconds);
    takes.value = {
      ...takes.value,
      [loudness]: { ...readings, peak: readings.peak, recording: sound },
    };
    // The next missing loudness is chosen; when none is missing, the result follows.
    for (const each of LOUDNESSES) {
      if (takes.value[each] === undefined) {
        chosen.value = each;
        return;
      }
    }
    step.value = 'result';
    const all = takes.value as Takes;
    const completes = judgeRound(all, microphone.target).verdict === 'inTarget';
    if (completes) {
      completedRound.value = round.value;
    }
    note(all, completes);
  }

  // Notes the position in the field with the round whose result is shown; a round that completes the
  // adjustment goes to the profile with it.
  function note(all: Takes, completes: boolean): void {
    noted.value = adjust.controlPosition.trim();
    notes.value = [
      ...notes.value.filter((each) => each.round !== round.value),
      { round: round.value, position: noted.value, peak: all.usual.peak },
    ];
    if (completes) {
      for (const listener of listeners) {
        listener({ round: round.value, takes: all, position: noted.value });
      }
    }
  }

  // A position entered while the result of a completing round is shown belongs to that round.
  watch(
    () => adjust.controlPosition,
    () => {
      const current = shown.value;
      if (current?.result.verdict === 'inTarget') {
        note(current.takes, true);
      }
    },
    { flush: 'sync' },
  );

  // The block that reaches the length ends the recording, so that it belongs to it.
  watch(
    () => microphone.measuredSeconds,
    (seconds) => {
      if (recording.value !== null && seconds >= microphone.recordingSeconds) {
        finish(recording.value);
      }
    },
    { flush: 'sync' },
  );

  function abort(): void {
    recording.value = null;
  }

  function choose(loudness: Loudness): void {
    if (recording.value !== null) {
      return;
    }
    chosen.value = loudness;
    silent.value = null;
  }

  // Records one loudness of the round anew, from its result.
  function retake(loudness: Loudness): void {
    step.value = 'recording';
    choose(loudness);
  }

  // Who wants to know when a round completes the adjustment (the profile).
  function onComplete(listener: (completion: Completion) => void): void {
    listeners.push(listener);
  }

  // The next round, after the control was changed.
  function again(): void {
    round.value += 1;
    clear();
  }

  // A stopped measurement ends a recording without keeping it.
  watch(
    () => microphone.status,
    (status) => {
      if (status !== 'live') {
        recording.value = null;
      }
    },
  );

  // Another microphone starts again with round 1.
  let measured: string | null = null;
  watch(
    () => microphone.deviceId,
    (deviceId) => {
      if (deviceId === null) {
        return;
      }
      if (measured !== null && deviceId !== measured) {
        round.value = 1;
        notes.value = [];
        clear();
      }
      measured = deviceId;
    },
  );

  return {
    round,
    step,
    takes,
    chosen,
    recording,
    silent,
    progress,
    complete,
    shown,
    completedRound,
    notes,
    record,
    abort,
    choose,
    retake,
    again,
    onComplete,
  };
});
