export interface AudioDevice {
  id: string;
  // Empty while the browser hides the names (before the microphone was allowed once).
  label: string;
}

// What the browser reports about the track it delivers; null where it reports nothing.
export interface TrackFacts {
  deviceId: string;
  autoGainControl: boolean | null;
  noiseSuppression: boolean | null;
  echoCancellation: boolean | null;
  // In Hz, in samples per frame, in bits per sample and in seconds.
  sampleRate: number | null;
  channelCount: number | null;
  sampleSize: number | null;
  latency: number | null;
  // The source delivers no sound for now (muted on the device or in the operating system).
  muted: boolean;
}

// What the measurement asks the browser for.
export interface MicrophoneRequest {
  // The chosen microphone, or null for the default one.
  deviceId: string | null;
  // The signal with the processing of conferencing programs (gain control, noise and echo
  // suppression) instead of the signal of the input.
  processing: boolean;
}

// What the track reports after it was opened.
export interface TrackEvents {
  // The browser ended the track by itself (the device was unplugged).
  ended: () => void;
  muted: (muted: boolean) => void;
}

export interface MicrophoneSession {
  stream: MediaStream;
  facts: TrackFacts;
}

export interface MicrophoneApi {
  enumerate: () => Promise<AudioDevice[]>;
  // Opens the requested microphone and reports what happens to its track.
  open: (request: MicrophoneRequest, events: TrackEvents) => Promise<MicrophoneSession>;
  close: (session: MicrophoneSession) => void;
  // Calls the listener whenever a device is connected or disconnected.
  watch: (listener: () => void) => void;
}
