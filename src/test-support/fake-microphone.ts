import type { SampleLevels } from '../level/decibel';
import type { BlockListener, OpenTap } from '../microphone/level-tap';
import type {
  AudioDevice,
  MicrophoneApi,
  MicrophoneRequest,
  MicrophoneSession,
  TrackFacts,
} from '../microphone/types';

const RAW: TrackFacts = {
  deviceId: 'usb',
  autoGainControl: false,
  noiseSuppression: false,
  echoCancellation: false,
  sampleRate: 48_000,
  channelCount: 1,
  sampleSize: 16,
  latency: 0.01,
  muted: false,
};

const DEVICES: readonly AudioDevice[] = [
  { id: 'usb', label: 'Mikrofon (USB Audio Device)' },
  { id: 'array', label: 'Mikrofonarray (Realtek Audio)' },
];

// A microphone for tests: it opens at once (or with the given error) and lets the test end the track
// or connect a device.
export function fakeMicrophone(facts: Partial<TrackFacts> = {}) {
  const state = {
    failure: null as Error | null,
    devices: [...DEVICES],
    opened: 0,
    closed: 0,
    ended: null as (() => void) | null,
    muted: null as ((muted: boolean) => void) | null,
    // What the last start asked for.
    request: null as MicrophoneRequest | null,
    deviceChange: null as (() => void) | null,
    // A promise the next open waits for, so that a test can act while the start is under way.
    gate: null as Promise<unknown> | null,
  };
  const api: MicrophoneApi = {
    enumerate: () =>
      state.failure === null ? Promise.resolve([...state.devices]) : Promise.reject(state.failure),
    open: async (request, events) => {
      state.request = request;
      await state.gate;
      if (state.failure !== null) {
        throw state.failure;
      }
      state.opened += 1;
      state.ended = events.ended;
      state.muted = events.muted;
      const deviceId = request.deviceId ?? facts.deviceId ?? RAW.deviceId;
      return {
        stream: {} as MediaStream,
        facts: { ...RAW, ...facts, deviceId },
      } satisfies MicrophoneSession;
    },
    close: () => {
      state.closed += 1;
    },
    watch: (listener) => {
      state.deviceChange = listener;
    },
  };
  return { api, state };
}

const SAMPLE_RATE = 48_000;
const BLOCK_SAMPLES = 960;

// A reading of levels for tests: the test hands in the blocks itself.
export function fakeTap() {
  const state = {
    listener: null as BlockListener | null,
    stopped: 0,
    gate: null as Promise<unknown> | null,
  };
  const open: OpenTap = async (_stream, onBlock) => {
    await state.gate;
    state.listener = onBlock;
    return {
      stop: () => {
        state.stopped += 1;
      },
    };
  };
  // Blocks of 20 ms at the given levels in dBFS, for the given time. The fresh samples of a block
  // all have its peak, so that a recording shows which blocks it holds.
  function feed(seconds: number, peak: number, rms: number): void {
    const levels: SampleLevels = { peak: 10 ** (peak / 20), rms: 10 ** (rms / 20) };
    for (let block = 0; block < Math.round(seconds / 0.02); block += 1) {
      const fresh = new Float32Array(BLOCK_SAMPLES).fill(levels.peak);
      state.listener?.({ levels, seconds: 0.02, fresh, sampleRate: SAMPLE_RATE });
    }
  }
  // Speech as it comes: syllables at the given levels with pauses at −60 dBFS.
  function speak(seconds: number, peak: number, rms: number): void {
    for (let syllable = 0; syllable < Math.round(seconds / 0.2); syllable += 1) {
      feed(0.14, peak, rms);
      feed(0.06, -57, -60);
    }
  }
  return { open, state, feed, speak };
}
