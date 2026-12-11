import { MicrophoneError, toMicrophoneError } from './microphone-error';
import type {
  AudioDevice,
  MicrophoneApi,
  MicrophoneRequest,
  MicrophoneSession,
  TrackEvents,
  TrackFacts,
} from './types';

export type MediaApi = Pick<MediaDevices, 'enumerateDevices' | 'getUserMedia' | 'addEventListener'>;

function requireMedia(media: MediaApi | undefined): MediaApi {
  if (media === undefined) {
    throw new MicrophoneError('unsupported');
  }
  return media;
}

// The measurement needs the signal of the input as it is: the browser is asked to switch off its
// gain control, noise and echo suppression. Whether it did, the facts of the track say. On request
// it switches them on, as conferencing programs in the browser do.
const processingOf = (on: boolean) => ({
  echoCancellation: on,
  noiseSuppression: on,
  autoGainControl: on,
});

// A processing the browser reports: on or off, or a mode by name ("all", "remote-only"), which means
// on; null where the browser reports nothing.
function isOn(setting: boolean | string | undefined): boolean | null {
  if (setting === undefined) {
    return null;
  }
  return typeof setting === 'string' || setting;
}

// How the browser delivers the samples; null where it does not say. The DOM types of TypeScript do
// not know `latency` and `sampleSize` of audio yet.
function formatOf(
  settings: MediaTrackSettings & { latency?: number; sampleSize?: number },
): Pick<TrackFacts, 'sampleRate' | 'channelCount' | 'sampleSize' | 'latency'> {
  return {
    sampleRate: settings.sampleRate ?? null,
    channelCount: settings.channelCount ?? null,
    sampleSize: settings.sampleSize ?? null,
    latency: settings.latency ?? null,
  };
}

function factsOf(track: MediaStreamTrack | undefined, deviceId: string | null): TrackFacts {
  const settings = track?.getSettings() ?? {};
  return {
    deviceId: settings.deviceId ?? deviceId ?? '',
    autoGainControl: isOn(settings.autoGainControl),
    noiseSuppression: isOn(settings.noiseSuppression),
    echoCancellation: isOn(settings.echoCancellation),
    ...formatOf(settings),
    muted: track?.muted ?? false,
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

    async open(request: MicrophoneRequest, events: TrackEvents): Promise<MicrophoneSession> {
      const { deviceId, processing } = request;
      try {
        const stream = await requireMedia(getMedia()).getUserMedia({
          video: false,
          audio: {
            ...processingOf(processing),
            ...(deviceId !== null && { deviceId: { exact: deviceId } }),
          },
        });
        const track = stream.getAudioTracks()[0];
        track?.addEventListener('ended', events.ended);
        track?.addEventListener('mute', () => {
          events.muted(true);
        });
        track?.addEventListener('unmute', () => {
          events.muted(false);
        });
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
