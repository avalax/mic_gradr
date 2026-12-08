import { MicrophoneError, toMicrophoneError } from './microphone-error';
import type { AudioDevice, MicrophoneApi, MicrophoneSession, TrackFacts } from './types';

export type MediaApi = Pick<MediaDevices, 'enumerateDevices' | 'getUserMedia' | 'addEventListener'>;

function requireMedia(media: MediaApi | undefined): MediaApi {
  if (media === undefined) {
    throw new MicrophoneError('unsupported');
  }
  return media;
}

// The measurement needs the signal of the input as it is: the browser is asked to switch off its
// gain control, noise and echo suppression. Whether it did, the facts of the track say.
const RAW_SIGNAL = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

// A processing the browser reports: on or off, or a mode by name ("all", "remote-only"), which means
// on; null where the browser reports nothing.
function isOn(setting: boolean | string | undefined): boolean | null {
  if (setting === undefined) {
    return null;
  }
  return typeof setting === 'string' || setting;
}

function factsOf(track: MediaStreamTrack | undefined, deviceId: string | null): TrackFacts {
  const settings = track?.getSettings() ?? {};
  return {
    deviceId: settings.deviceId ?? deviceId ?? '',
    autoGainControl: isOn(settings.autoGainControl),
    noiseSuppression: isOn(settings.noiseSuppression),
    echoCancellation: isOn(settings.echoCancellation),
  };
}

// Thin adapter around the microphone of the browser; the media API can be swapped out for tests.
export function createBrowserMicrophone(getMedia: () => MediaApi | undefined): MicrophoneApi {
  return {
    async enumerate(): Promise<AudioDevice[]> {
      try {
        const devices = await requireMedia(getMedia()).enumerateDevices();
        return devices
          .filter((device) => device.kind === 'audioinput')
          .map((device) => ({ id: device.deviceId, label: device.label }));
      } catch (error) {
        throw toMicrophoneError(error);
      }
    },

    async open(deviceId: string | null, onEnded: () => void): Promise<MicrophoneSession> {
      try {
        const stream = await requireMedia(getMedia()).getUserMedia({
          video: false,
          audio: { ...RAW_SIGNAL, ...(deviceId !== null && { deviceId: { exact: deviceId } }) },
        });
        const track = stream.getAudioTracks()[0];
        track?.addEventListener('ended', onEnded);
        return { stream, facts: factsOf(track, deviceId) };
      } catch (error) {
        throw toMicrophoneError(error);
      }
    },

    close(session: MicrophoneSession): void {
      for (const track of session.stream.getTracks()) {
        track.stop();
      }
    },

    watch(listener: () => void): void {
      getMedia()?.addEventListener('devicechange', listener);
    },
  };
}
