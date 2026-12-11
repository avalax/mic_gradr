import { onBeforeUnmount, ref } from 'vue';

import type { Loudness } from '../level/round';
import type { Recording } from '../level/sample-tail';
import { browserAudio } from '../microphone/level-tap';
import { createSoundOutput } from '../microphone/sound-output';
import type { Playing, PlaySound } from '../microphone/sound-output';

const holder: { play: PlaySound } = { play: createSoundOutput(browserAudio) };

// Swap point for tests: the loudspeaker of the browser.
export function setSoundOutput(next: PlaySound): void {
  holder.play = next;
}

// A playback stopped while it was starting stops once it has started.
async function stopWhenStarted(starting: Promise<Playing>): Promise<void> {
  const started = await starting;
  started.stop();
}

// The playback of the recordings of a round in a view: one at a time, a second one stops the first,
// the same one again stops it, and leaving the view stops it, so that no sound plays without its
// button.
export function usePlayback() {
  const playing = ref<Loudness | null>(null);
  // The seconds of the playing recording played so far.
  const position = ref(0);
  let current: Promise<Playing> | null = null;

  function stop(): void {
    if (current !== null) {
      void stopWhenStarted(current);
    }
    current = null;
    playing.value = null;
  }

  function toggle(loudness: Loudness, recording: Recording): void {
    const same = playing.value === loudness;
    stop();
    if (same) {
      return;
    }
    playing.value = loudness;
    position.value = 0;
    const started = holder.play(recording, {
      frame: (seconds) => {
        if (current === started) {
          position.value = seconds;
        }
      },
      ended: () => {
        if (current === started) {
          current = null;
          playing.value = null;
        }
      },
    });
    current = started;
  }

  onBeforeUnmount(stop);
  return { playing, position, toggle, stop };
}
