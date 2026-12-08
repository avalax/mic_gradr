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
}

export interface MicrophoneSession {
  stream: MediaStream;
  facts: TrackFacts;
}

export interface MicrophoneApi {
  enumerate: () => Promise<AudioDevice[]>;
  // Opens the chosen microphone, or the default one for null, and calls `onEnded` when the browser
  // ends the track by itself (the device was unplugged).
  open: (deviceId: string | null, onEnded: () => void) => Promise<MicrophoneSession>;
  close: (session: MicrophoneSession) => void;
  // Calls the listener whenever a device is connected or disconnected.
  watch: (listener: () => void) => void;
}
