import { describe, expect, it, vi } from 'vitest';

import { createBrowserMicrophone } from './browser-microphone';
import type { MediaApi } from './browser-microphone';

function fakeTrack(settings: MediaTrackSettings & { latency?: number; sampleSize?: number }) {
  const listeners = new Map<string, () => void>();
  return {
    getSettings: () => settings,
    muted: false,
    addEventListener: vi.fn((type: string, listener: () => void) => {
      listeners.set(type, listener);
    }),
    stop: vi.fn(),
    // Fires an event of the track, as the browser does.
    fire: (type: string) => listeners.get(type)?.(),
  };
}

// The events of the track, each a spy.
const events = () => ({ ended: vi.fn(), muted: vi.fn() });
const RAW = (deviceId: string | null) => ({ deviceId, processing: false });

function fakeMedia(tracks: ReturnType<typeof fakeTrack>[]) {
  const stream = {
    getAudioTracks: () => tracks,
    getTracks: () => tracks,
  } as unknown as MediaStream;
  const media = {
    getUserMedia: vi.fn(() => Promise.resolve(stream)),
    enumerateDevices: vi.fn(() =>
      Promise.resolve([
        { kind: 'audioinput', deviceId: 'usb', label: 'USB' },
        { kind: 'videoinput', deviceId: 'cam', label: 'Kamera' },
        { kind: 'audiooutput', deviceId: 'speaker', label: 'Lautsprecher' },
      ] as MediaDeviceInfo[]),
    ),
    addEventListener: vi.fn(),
  };
  return { media, stream };
}

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('createBrowserMicrophone', () => {
  it('lists only the microphones', async () => {
    const { media } = fakeMedia([]);
    const microphone = createBrowserMicrophone(() => media);
    expect(await microphone.enumerate()).toEqual([{ id: 'usb', label: 'USB' }]);
  });

  it('asks for the signal without processing and reports what the browser delivers', async () => {
    const track = fakeTrack({
      deviceId: 'usb',
      autoGainControl: false,
      noiseSuppression: false,
      echoCancellation: 'all',
      sampleRate: 48_000,
      channelCount: 1,
      sampleSize: 16,
      latency: 0.01,
    });
    const { media } = fakeMedia([track]);
    const on = events();
    const microphone = createBrowserMicrophone(() => media);
    const session = await microphone.open(RAW('usb'), on);
    expect(media.getUserMedia).toHaveBeenCalledWith({
      video: false,
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        deviceId: { exact: 'usb' },
      },
    });
    expect(session.facts).toEqual({
      deviceId: 'usb',
      autoGainControl: false,
      noiseSuppression: false,
      echoCancellation: true,
      sampleRate: 48_000,
      channelCount: 1,
      sampleSize: 16,
      latency: 0.01,
      muted: false,
    });
    track.fire('ended');
    expect(on.ended).toHaveBeenCalledOnce();
    track.fire('mute');
    track.fire('unmute');
    expect(on.muted.mock.calls).toEqual([[true], [false]]);
  });

  it('asks for the processing of conferencing programs on request', async () => {
    const { media } = fakeMedia([fakeTrack({})]);
    const microphone = createBrowserMicrophone(() => media);
    await microphone.open({ deviceId: null, processing: true }, events());
    expect(media.getUserMedia).toHaveBeenCalledWith({
      video: false,
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  });

  it('takes the default microphone and leaves unreported facts open', async () => {
    const { media } = fakeMedia([fakeTrack({})]);
    const microphone = createBrowserMicrophone(() => media);
    const session = await microphone.open(RAW(null), events());
    expect(media.getUserMedia).toHaveBeenCalledWith({
      video: false,
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    expect(session.facts).toEqual({
      deviceId: '',
      autoGainControl: null,
      noiseSuppression: null,
      echoCancellation: null,
      sampleRate: null,
      channelCount: null,
      sampleSize: null,
      latency: null,
      muted: false,
    });
  });

  it('keeps the chosen device where the browser names none and the stream has no track', async () => {
    const { media } = fakeMedia([]);
    const microphone = createBrowserMicrophone(() => media);
    const session = await microphone.open(RAW('usb'), events());
    expect(session.facts.deviceId).toBe('usb');
  });

  it('stops every track when it closes', async () => {
    const track = fakeTrack({});
    const { media } = fakeMedia([track]);
    const microphone = createBrowserMicrophone(() => media);
    microphone.close(await microphone.open(RAW(null), events()));
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('passes on the changes of the devices', () => {
    const { media } = fakeMedia([]);
    const listener = vi.fn();
    createBrowserMicrophone(() => media).watch(listener);
    expect(media.addEventListener).toHaveBeenCalledWith('devicechange', listener);
  });

  it('names the errors of the browser', async () => {
    const { media } = fakeMedia([]);
    media.getUserMedia.mockRejectedValueOnce(named('NotAllowedError'));
    media.enumerateDevices.mockRejectedValueOnce(named('NotReadableError'));
    const microphone = createBrowserMicrophone(() => media);
    await expect(microphone.open(RAW(null), events())).rejects.toMatchObject({
      code: 'permissionDenied',
    });
    await expect(microphone.enumerate()).rejects.toMatchObject({ code: 'inUse' });
  });

  it('knows a browser without access to media as unsupported', async () => {
    const browser: { media?: MediaApi } = {};
    const microphone = createBrowserMicrophone(() => browser.media);
    await expect(microphone.open(RAW(null), events())).rejects.toMatchObject({
      code: 'unsupported',
    });
    await expect(microphone.enumerate()).rejects.toMatchObject({ code: 'unsupported' });
    expect(() => {
      microphone.watch(vi.fn());
    }).not.toThrow();
  });
});
