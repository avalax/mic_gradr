import { defineStore } from 'pinia';
import { readonly, ref, watch } from 'vue';

import { useMicrophoneStore } from '../microphone/microphone-store';
import { storedPreference } from '../ui/stored-preference';

// Where the input volume is set: the control of the operating system, or a knob on the audio
// interface or the microphone, when the control of the operating system stays as it is.
export type GainPlace = 'os' | 'device';

const isStoredPlace = (value: unknown): value is GainPlace | 'unknown' =>
  value === 'os' || value === 'device';

// The choice is kept per microphone: a headset and an audio interface are set in different places.
const placeOf = (deviceId: string) =>
  storedPreference<GainPlace | 'unknown'>(`gainPlace.${deviceId}`, isStoredPlace, 'unknown');

// The setting of the tab "Adjust level". The place of the control only decides the wording of the
// instruction; "in the operating system" is preset. The position of the control is what the user
// notes about it, for the profile; it lasts as long as the page.
export const useAdjustStore = defineStore('adjust', () => {
  const microphone = useMicrophoneStore();
  const gainPlace = ref<GainPlace>('os');
  const controlPosition = ref('');

  // A microphone that is measured brings its own choice; one measured for the first time keeps the
  // choice on the screen.
  watch(
    () => microphone.deviceId,
    (deviceId) => {
      if (deviceId === null) {
        return;
      }
      const stored = placeOf(deviceId).read();
      if (stored === 'unknown') {
        placeOf(deviceId).write(gainPlace.value);
      } else {
        gainPlace.value = stored;
      }
    },
    { immediate: true },
  );

  function chooseGainPlace(place: GainPlace): void {
    gainPlace.value = place;
    if (microphone.deviceId !== null) {
      placeOf(microphone.deviceId).write(place);
    }
  }

  function noteControlPosition(text: string): void {
    controlPosition.value = text;
  }

  return {
    gainPlace: readonly(gainPlace),
    chooseGainPlace,
    controlPosition: readonly(controlPosition),
    noteControlPosition,
  };
});
