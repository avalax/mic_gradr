import type { Recording } from '../level/sample-tail';
import type { PlaySound, SoundEvents } from '../microphone/sound-output';

// A loudspeaker for tests: it starts at once, and the test moves the playing recording on or lets it
// end. A stop ends it, as in the browser.
export function fakeSoundOutput() {
  const state = {
    played: [] as Recording[],
    events: null as SoundEvents | null,
    stopped: 0,
  };
  const play: PlaySound = (recording, events) => {
    state.played.push(recording);
    state.events = events;
    return Promise.resolve({
      stop: () => {
        state.stopped += 1;
        events.ended();
      },
    });
  };
  return { state, play };
}
