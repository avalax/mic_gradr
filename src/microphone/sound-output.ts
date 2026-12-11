import type { Recording } from '../level/sample-tail';

import type { AudioEnvironment } from './level-tap';

// What a playing recording reports: the seconds played so far, once per frame of the screen, and its
// end, also after a stop.
export interface SoundEvents {
  frame: (seconds: number) => void;
  ended: () => void;
}

export interface Playing {
  stop: () => void;
}

// Plays a recording once through the loudspeaker of the device.
export type PlaySound = (recording: Recording, events: SoundEvents) => Promise<Playing>;

// Plays through an audio context of its own, closed at the end, so that a playback leaves the
// measurement alone. Started from a click, the context may run; a browser that created it suspended
// resumes it.
export function createSoundOutput(environment: AudioEnvironment): PlaySound {
  return async (recording, events) => {
    const context = environment.createContext();
    await context.resume();
    const buffer = context.createBuffer(1, recording.samples.length, recording.sampleRate);
    buffer.getChannelData(0).set(recording.samples);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const start = context.currentTime;
    let handle = 0;
    const frame = (): void => {
      events.frame(context.currentTime - start);
      handle = environment.requestFrame(frame);
    };
    source.addEventListener('ended', () => {
      environment.cancelFrame(handle);
      void context.close();
      events.ended();
    });
    source.start();
    handle = environment.requestFrame(frame);
    return {
      stop(): void {
        source.stop();
      },
    };
  };
}
