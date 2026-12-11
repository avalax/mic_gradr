import { measureSamples } from '../level/decibel';
import type { SampleLevels } from '../level/decibel';

// One block of samples as the tap reads it.
export interface TapBlock {
  levels: SampleLevels;
  // The audio time the block stands for, in seconds.
  seconds: number;
  // The samples that are new since the block before (at most what the analyser holds), at the
  // sample rate of the reading: joined, they give the sound without gaps.
  fresh: Float32Array;
  sampleRate: number;
}

export type BlockListener = (block: TapBlock) => void;

export interface LevelTap {
  stop: () => void;
}

// Starts reading the levels of a stream; the result stops the reading again.
export type OpenTap = (stream: MediaStream, onBlock: BlockListener) => Promise<LevelTap>;

// What the tap needs from the browser, swapped out in tests.
export interface AudioEnvironment {
  createContext: () => AudioContext;
  requestFrame: (callback: () => void) => number;
  cancelFrame: (handle: number) => void;
}

// Samples the analyser holds: 85 ms at 48 kHz. Measured in Chrome and Firefox, two frames lay at
// most 40 ms apart, so every sample is read at least once.
const ANALYSER_SIZE = 4096;

// Reads the newest samples of the stream once per frame of the screen. The blocks overlap; the time
// each stands for is the audio time since the previous one, so the meter counts every second once,
// and the samples of that time are the fresh ones. Measured with a sine in Chrome and Firefox, the
// fresh samples of 6 s joined without a single jump: the analyser and the clock of the context agree.
// A frame later than the analyser reaches (a hidden page has none) leaves a gap.
export function createAudioTap(environment: AudioEnvironment): OpenTap {
  return async (stream, onBlock) => {
    const context = environment.createContext();
    // Started from a click, the context may run; a browser that created it suspended resumes it.
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = ANALYSER_SIZE;
    source.connect(analyser);
    const samples = new Float32Array(ANALYSER_SIZE);
    let last = context.currentTime;
    let handle = 0;
    const read = (): void => {
      const now = context.currentTime;
      // In some frames no audio time has passed (measured: 7 of 182); their samples were read
      // already and would count twice.
      if (now > last) {
        analyser.getFloatTimeDomainData(samples);
        const count = Math.min(ANALYSER_SIZE, Math.round((now - last) * context.sampleRate));
        onBlock({
          levels: measureSamples(samples),
          seconds: now - last,
          fresh: samples.slice(ANALYSER_SIZE - count),
          sampleRate: context.sampleRate,
        });
        last = now;
      }
      handle = environment.requestFrame(read);
    };
    handle = environment.requestFrame(read);
    return {
      stop(): void {
        environment.cancelFrame(handle);
        source.disconnect();
        void context.close();
      },
    };
  };
}

export const browserAudio: AudioEnvironment = {
  createContext: () => new AudioContext(),
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => {
    cancelAnimationFrame(handle);
  },
};
