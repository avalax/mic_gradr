import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { t } from '../lang';
import { addBlock, emptyMeter, historyOf, readMeter } from '../level/meter';
import type { Meter } from '../level/meter';
import { adjustment, judge, SPEECH_TARGET } from '../level/verdict';
import type { Adjustment, Signal, Verdict } from '../level/verdict';

import { createBrowserMicrophone } from './browser-microphone';
import { browserAudio, createAudioTap } from './level-tap';
import type { LevelTap, OpenTap } from './level-tap';
import { toMicrophoneError } from './microphone-error';
import type { MicrophoneErrorCode } from './microphone-error';
import type { AudioDevice, MicrophoneApi, MicrophoneSession, TrackFacts } from './types';

const holder: { api: MicrophoneApi; tap: OpenTap } = {
  api: createBrowserMicrophone(() => navigator.mediaDevices),
  tap: createAudioTap(browserAudio),
};

// Swap points for tests: the microphone of the browser and the reading of its levels.
export function setMicrophoneApi(next: MicrophoneApi): void {
  holder.api = next;
}

export function setLevelTap(next: OpenTap): void {
  holder.tap = next;
}

export type MeasureStatus = 'idle' | 'starting' | 'live' | 'error';

const HISTORY_SLOTS = 100;

// The level is adjusted once the verdict stayed "in the target range" this long without a break.
export const ADJUSTED_AFTER_SECONDS = 10;

function isProcessed(facts: TrackFacts | null): boolean {
  return (
    facts !== null &&
    [facts.autoGainControl, facts.noiseSuppression, facts.echoCancellation].includes(true)
  );
}

export const useMicrophoneStore = defineStore('microphone', () => {
  const devices = ref<AudioDevice[]>([]);
  const status = ref<MeasureStatus>('idle');
  // What went wrong last; its text is translated when read, so that it follows a language switch.
  const errorCode = ref<MicrophoneErrorCode | null>(null);
  const errorMessage = computed(() =>
    errorCode.value === null ? null : t(`microphone.errors.${errorCode.value}`),
  );
  const facts = ref<TrackFacts | null>(null);
  const meter = shallowRef<Meter>(emptyMeter());
  const readings = computed(() => readMeter(meter.value));
  // The peaks of the last 10 s, in slots of 100 ms.
  const history = computed(() => historyOf(meter.value, HISTORY_SLOTS));
  const signal = computed<Signal>(() => (isProcessed(facts.value) ? 'processed' : 'raw'));
  // The verdict on the running measurement; null while nothing is measured.
  const verdict = computed<Verdict | null>(() =>
    status.value === 'live' ? judge(readings.value, SPEECH_TARGET, signal.value) : null,
  );
  // What to change at the control, as a guide value.
  const change = computed<Adjustment>(() =>
    adjustment(readings.value, SPEECH_TARGET, signal.value),
  );
  // Audio time since the verdict last turned to "in the target range"; 0 outside of it.
  const secondsInTarget = ref(0);
  const adjusted = computed(
    () => verdict.value === 'inTarget' && secondsInTarget.value >= ADJUSTED_AFTER_SECONDS,
  );
  // The measured microphone; null while none is measured or the browser does not tell it.
  const deviceId = computed(() => {
    const id = facts.value?.deviceId ?? '';
    return id === '' ? null : id;
  });
  // The name of the measured microphone; empty while the browser does not tell it.
  const deviceLabel = computed(
    () => devices.value.find((device) => device.id === facts.value?.deviceId)?.label ?? '',
  );

  let session: MicrophoneSession | null = null;
  let tap: LevelTap | null = null;
  let watching = false;
  // Counts the starts: a start that a stop or a newer start overtook leaves no trace.
  let attempt = 0;

  function release(): void {
    tap?.stop();
    tap = null;
    if (session !== null) {
      holder.api.close(session);
      session = null;
    }
    facts.value = null;
  }

  function fail(code: MicrophoneErrorCode): void {
    release();
    errorCode.value = code;
    status.value = 'error';
  }

  async function refreshDevices(): Promise<void> {
    try {
      devices.value = await holder.api.enumerate();
    } catch {
      devices.value = [];
    }
  }

  // A microphone that is plugged in after "no microphone" starts the measurement by itself.
  function watchDevices(): void {
    if (watching) {
      return;
    }
    watching = true;
    holder.api.watch(() => {
      void refreshDevices();
      if (errorCode.value === 'notFound') {
        void start();
      }
    });
  }

  async function start(): Promise<void> {
    release();
    watchDevices();
    attempt += 1;
    const current = attempt;
    const isCurrent = (): boolean => current === attempt;
    status.value = 'starting';
    errorCode.value = null;
    resetValues();
    try {
      const opened = await holder.api.open(null, () => {
        if (isCurrent()) {
          fail('disconnected');
        }
      });
      if (!isCurrent()) {
        holder.api.close(opened);
        return;
      }
      session = opened;
      facts.value = opened.facts;
      const reading = await holder.tap(opened.stream, (levels, seconds) => {
        meter.value = addBlock(meter.value, levels, seconds);
        secondsInTarget.value = verdict.value === 'inTarget' ? secondsInTarget.value + seconds : 0;
      });
      if (!isCurrent()) {
        reading.stop();
        return;
      }
      tap = reading;
      // The names of the devices are only available once the microphone was allowed.
      await refreshDevices();
      status.value = 'live';
    } catch (error) {
      if (isCurrent()) {
        fail(toMicrophoneError(error).code);
      }
    }
  }

  // Forgets what was measured so far; a running measurement goes on from now.
  function resetValues(): void {
    meter.value = emptyMeter();
    secondsInTarget.value = 0;
  }

  // A measurement that is off has nothing to report: the error of a failed start goes with it.
  function stop(): void {
    attempt += 1;
    release();
    status.value = 'idle';
    errorCode.value = null;
  }

  return {
    status,
    errorCode,
    errorMessage,
    readings,
    history,
    verdict,
    adjustment: change,
    adjusted,
    deviceId,
    deviceLabel,
    start,
    stop,
    resetValues,
  };
});
