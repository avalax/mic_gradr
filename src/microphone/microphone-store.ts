import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import { t } from '../lang';
import { addBlock, emptyMeter, historyOf, readMeter } from '../level/meter';
import type { Meter } from '../level/meter';
import { createSampleTail } from '../level/sample-tail';
import type { Recording, SampleTail } from '../level/sample-tail';
import { adjustment, isValidTarget, judge } from '../level/verdict';
import type { Adjustment, Signal, TargetRange, Verdict } from '../level/verdict';

import { createBrowserMicrophone } from './browser-microphone';
import { browserAudio, createAudioTap } from './level-tap';
import type { LevelTap, OpenTap } from './level-tap';
import { toMicrophoneError } from './microphone-error';
import type { MicrophoneErrorCode } from './microphone-error';
import {
  RECORDING_CHOICES,
  processingPreference,
  recordingPreference,
  targetPreference,
} from './preference';
import type { RecordingSeconds } from './preference';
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

// The sound is kept as long as the longest recording the settings offer.
const KEPT_SECONDS = Math.max(...RECORDING_CHOICES);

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
  const opened = ref<TrackFacts | null>(null);
  // The track says when its source falls silent and speaks again.
  const muted = ref(false);
  // What the browser reports about the measured track; null while nothing is measured.
  const facts = computed<TrackFacts | null>(() =>
    opened.value === null ? null : { ...opened.value, muted: muted.value },
  );
  // The microphone chosen in the settings, or null for the default one; after the start the one the
  // browser opened.
  const selectedDeviceId = ref<string | null>(null);
  // The processing of conferencing programs, on request.
  const processing = ref(processingPreference.read() === 'on');
  // Where peaks and mean should lie; the one for speech unless the settings say otherwise.
  const target = ref<TargetRange>(targetPreference.read());
  // How many seconds before the completion the profile keeps as its sound recording.
  const recordingSeconds = ref(Number(recordingPreference.read()) as RecordingSeconds);
  const meter = shallowRef<Meter>(emptyMeter());
  const readings = computed(() => readMeter(meter.value));
  // The peaks of the last 10 s, in slots of 100 ms.
  const history = computed(() => historyOf(meter.value, HISTORY_SLOTS));
  // A processing the browser applies although the signal of the input was asked for makes the
  // measurement unreliable; asked for, it is what the user wants to see.
  const signal = computed<Signal>(() =>
    !processing.value && isProcessed(facts.value) ? 'processed' : 'raw',
  );
  // The verdict on the running measurement; null while nothing is measured.
  const verdict = computed<Verdict | null>(() =>
    status.value === 'live' ? judge(readings.value, target.value, signal.value) : null,
  );
  // What to change at the control, as a guide value.
  const change = computed<Adjustment>(() => adjustment(readings.value, target.value, signal.value));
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

  // The newest sound of the measurement; it begins afresh with the values.
  let tail: SampleTail | null = null;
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
    opened.value = null;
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
      const request = { deviceId: selectedDeviceId.value, processing: processing.value };
      const started = await holder.api.open(request, {
        ended: () => {
          if (isCurrent()) {
            fail('disconnected');
          }
        },
        muted: (now) => {
          if (isCurrent()) {
            muted.value = now;
          }
        },
      });
      if (!isCurrent()) {
        holder.api.close(started);
        return;
      }
      session = started;
      opened.value = started.facts;
      muted.value = started.facts.muted;
      selectedDeviceId.value = started.facts.deviceId === '' ? null : started.facts.deviceId;
      const reading = await holder.tap(started.stream, ({ levels, seconds, fresh, sampleRate }) => {
        // The sound first: the block that completes the adjustment belongs to its recording.
        tail ??= createSampleTail(sampleRate, KEPT_SECONDS);
        tail.push(fresh);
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
    tail = null;
  }

  // The sound of the last seconds the settings name, or less where the measurement is shorter; null
  // before the first block.
  function recording(): Recording | null {
    return tail === null ? null : tail.latest(recordingSeconds.value);
  }

  // A running measurement starts afresh with a new choice; one that is off takes it at its start.
  async function restartIfRunning(): Promise<void> {
    if (status.value === 'live' || status.value === 'starting') {
      await start();
    }
  }

  // Another microphone: it applies at once and starts the values afresh.
  async function selectDevice(id: string | null): Promise<void> {
    selectedDeviceId.value = id;
    await restartIfRunning();
  }

  async function setProcessing(on: boolean): Promise<void> {
    processing.value = on;
    processingPreference.write(on ? 'on' : 'off');
    await restartIfRunning();
  }

  // Another target range applies at once to verdict, display and instruction; one the settings would
  // not accept is refused and the one before stays.
  function setTarget(next: TargetRange): boolean {
    if (!isValidTarget(next)) {
      return false;
    }
    target.value = next;
    targetPreference.write(next);
    return true;
  }

  function setRecordingSeconds(seconds: RecordingSeconds): void {
    recordingSeconds.value = seconds;
    recordingPreference.write(String(seconds) as `${RecordingSeconds}`);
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
    devices,
    facts,
    selectedDeviceId,
    processing,
    target,
    recordingSeconds,
    start,
    selectDevice,
    setProcessing,
    setTarget,
    setRecordingSeconds,
    recording,
    stop,
    resetValues,
  };
});
