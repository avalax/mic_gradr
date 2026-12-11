// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { AudioEnvironment } from './level-tap';
import { createSoundOutput } from './sound-output';

// An audio context whose clock the test moves and whose source the test lets end.
function fakeAudio() {
  const state = { time: 2, frames: [] as (() => void)[], ended: null as (() => void) | null };
  const channel = new Float32Array(4);
  const buffer = { getChannelData: vi.fn(() => channel) };
  const source = {
    buffer: null as unknown,
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(() => {
      state.ended?.();
    }),
    addEventListener: (_name: string, listener: () => void) => {
      state.ended = listener;
    },
  };
  const context = {
    destination: { name: 'loudspeaker' },
    get currentTime() {
      return state.time;
    },
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createBuffer: vi.fn(() => buffer),
    createBufferSource: () => source,
  };
  const environment: AudioEnvironment = {
    createContext: () => context as unknown as AudioContext,
    requestFrame: (callback) => {
      state.frames.push(callback);
      return state.frames.length;
    },
    cancelFrame: vi.fn(),
  };
  return { state, channel, buffer, source, context, environment };
}

describe('createSoundOutput', () => {
  const recording = { sampleRate: 8000, samples: Float32Array.from([0.1, 0.2, 0.3, 0.4]) };

  it('plays the recording once and reports the seconds played per frame, then its end', async () => {
    const audio = fakeAudio();
    const events = { frame: vi.fn(), ended: vi.fn() };
    await createSoundOutput(audio.environment)(recording, events);
    expect(audio.context.resume).toHaveBeenCalledOnce();
    expect(audio.context.createBuffer).toHaveBeenCalledWith(1, 4, 8000);
    expect([...audio.channel]).toEqual([...recording.samples]);
    expect(audio.source.buffer).toBe(audio.buffer);
    expect(audio.source.connect).toHaveBeenCalledWith(audio.context.destination);
    expect(audio.source.start).toHaveBeenCalledOnce();
    audio.state.time = 2.25;
    audio.state.frames.at(-1)?.();
    expect(events.frame).toHaveBeenCalledWith(0.25);
    expect(audio.state.frames).toHaveLength(2);
    audio.state.ended?.();
    expect(audio.environment.cancelFrame).toHaveBeenCalledWith(2);
    expect(audio.context.close).toHaveBeenCalledOnce();
    expect(events.ended).toHaveBeenCalledOnce();
  });

  it('ends a playback that is stopped', async () => {
    const audio = fakeAudio();
    const events = { frame: vi.fn(), ended: vi.fn() };
    const playing = await createSoundOutput(audio.environment)(recording, events);
    playing.stop();
    expect(audio.source.stop).toHaveBeenCalledOnce();
    expect(events.ended).toHaveBeenCalledOnce();
  });
});
