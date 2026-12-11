// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { browserAudio, createAudioTap } from './level-tap';
import type { AudioEnvironment, TapBlock } from './level-tap';

// An audio context whose clock the test moves and whose analyser holds samples the test sets.
function fakeAudio() {
  const state = { time: 0, samples: new Float32Array(4096), frames: [] as (() => void)[] };
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const analyser = {
    fftSize: 0,
    getFloatTimeDomainData: (target: Float32Array) => {
      target.set(state.samples);
    },
  };
  const context = {
    sampleRate: 48_000,
    get currentTime() {
      return state.time;
    },
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
    createMediaStreamSource: vi.fn(() => source),
    createAnalyser: () => analyser,
  };
  const environment: AudioEnvironment = {
    createContext: () => context as unknown as AudioContext,
    requestFrame: (callback) => {
      state.frames.push(callback);
      return state.frames.length;
    },
    cancelFrame: vi.fn(),
  };
  // Runs the frame the tap asked for last.
  const nextFrame = (): void => {
    state.frames.at(-1)?.();
  };
  return { state, source, analyser, context, environment, nextFrame };
}

describe('createAudioTap', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the levels once per frame with the audio time since the last block', async () => {
    const audio = fakeAudio();
    const onBlock = vi.fn();
    await createAudioTap(audio.environment)({} as MediaStream, onBlock);
    expect(audio.context.resume).toHaveBeenCalledOnce();
    expect(audio.analyser.fftSize).toBe(4096);
    expect(audio.source.connect).toHaveBeenCalledWith(audio.analyser);
    audio.state.samples.fill(0.5);
    audio.state.samples[4095] = -0.25;
    audio.state.time = 0.02;
    audio.nextFrame();
    expect(onBlock).toHaveBeenCalledOnce();
    const [block] = onBlock.mock.calls[0] as [TapBlock];
    expect(block.levels.peak).toBe(0.5);
    expect(block.seconds).toBeCloseTo(0.02, 9);
    expect(block.sampleRate).toBe(48_000);
    // The samples of the last 20 ms are new, the newest last.
    expect(block.fresh).toHaveLength(960);
    expect(block.fresh.at(-1)).toBe(-0.25);
  });

  it('hands over at most what the analyser holds after a late frame', async () => {
    const audio = fakeAudio();
    const onBlock = vi.fn();
    await createAudioTap(audio.environment)({} as MediaStream, onBlock);
    audio.state.time = 1;
    audio.nextFrame();
    const [block] = onBlock.mock.calls[0] as [TapBlock];
    expect(block.seconds).toBe(1);
    expect(block.fresh).toHaveLength(4096);
  });

  it('skips a frame without new audio time, so that no sample counts twice', async () => {
    const audio = fakeAudio();
    const onBlock = vi.fn();
    await createAudioTap(audio.environment)({} as MediaStream, onBlock);
    audio.nextFrame();
    expect(onBlock).not.toHaveBeenCalled();
    audio.state.time = 0.04;
    audio.nextFrame();
    expect(onBlock).toHaveBeenCalledOnce();
  });

  it('stops reading and lets go of the audio when it stops', async () => {
    const audio = fakeAudio();
    const tap = await createAudioTap(audio.environment)({} as MediaStream, vi.fn());
    tap.stop();
    expect(audio.environment.cancelFrame).toHaveBeenCalledWith(1);
    expect(audio.source.disconnect).toHaveBeenCalledOnce();
    expect(audio.context.close).toHaveBeenCalledOnce();
  });
});

describe('browserAudio', () => {
  it('uses the audio context and the frames of the browser', () => {
    const context = {};
    vi.stubGlobal(
      'AudioContext',
      vi.fn(function AudioContext() {
        return context;
      }),
    );
    const request = vi.fn(() => 7);
    const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', request);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    expect(browserAudio.createContext()).toBe(context);
    const callback = vi.fn();
    expect(browserAudio.requestFrame(callback)).toBe(7);
    expect(request).toHaveBeenCalledWith(callback);
    browserAudio.cancelFrame(7);
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
