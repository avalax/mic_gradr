import type { Page } from '@playwright/test';

interface Options {
  // Peak of the syllables in dBFS.
  peak: number;
  // Name of the microphone as the browser lists it.
  label: string;
}

// Runs in the browser and must therefore be self-contained. A microphone that speaks: a tone in
// syllables of 300 ms with pauses of 300 ms in between, the same in every browser. The pauses are
// silent, so that the speech stands far above the noise floor.
function installInPage({ peak, label }: Options): void {
  let amplitude = 10 ** (peak / 20);
  const media = navigator.mediaDevices;

  media.getUserMedia = async () => {
    const context = new AudioContext();
    await context.resume();
    const tone = context.createOscillator();
    tone.frequency.value = 440;
    const gain = context.createGain();
    gain.gain.value = 0;
    const output = context.createMediaStreamDestination();
    tone.connect(gain);
    gain.connect(output);
    tone.start();
    let speaking = false;
    setInterval(() => {
      speaking = !speaking;
      gain.gain.setValueAtTime(speaking ? amplitude : 0, context.currentTime);
    }, 300);
    // The track reports what a microphone without processing reports.
    const [track] = output.stream.getAudioTracks();
    if (track !== undefined) {
      const reported = track.getSettings();
      track.getSettings = () => ({
        ...reported,
        deviceId: 'synthetic',
        autoGainControl: false,
        noiseSuppression: false,
        echoCancellation: false,
      });
    }
    return output.stream;
  };
  media.enumerateDevices = () =>
    Promise.resolve([
      {
        kind: 'audioinput',
        deviceId: 'synthetic',
        groupId: 'synthetic',
        label,
        toJSON: () => ({}),
      },
    ]);

  // Control for the tests: the speaker comes closer or turns the control.
  Object.assign(globalThis, {
    setSyntheticPeak: (next: number) => {
      amplitude = 10 ** (next / 20);
    },
  });
}

// Replaces the microphone of the page before the app loads.
export async function installMicrophoneStub(
  page: Page,
  { peak, label = 'Synthetisches Mikrofon' }: { peak: number; label?: string },
): Promise<void> {
  await page.addInitScript(installInPage, { peak, label });
}

// Changes the level of the synthetic speech.
export async function setSyntheticPeak(page: Page, peak: number): Promise<void> {
  await page.evaluate((next) => {
    (globalThis as unknown as { setSyntheticPeak: (value: number) => void }).setSyntheticPeak(next);
  }, peak);
}
