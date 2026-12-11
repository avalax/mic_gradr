// @vitest-environment happy-dom
import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { SPEECH_TARGET } from '../level/verdict';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from './microphone-store';

function setup(facts: Parameters<typeof fakeMicrophone>[0] = {}) {
  const microphone = fakeMicrophone(facts);
  const tap = fakeTap();
  setMicrophoneApi(microphone.api);
  setLevelTap(tap.open);
  return { microphone, tap, store: useMicrophoneStore() };
}

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('useMicrophoneStore', () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  it('measures nothing and judges nothing before the start', () => {
    const { store } = setup();
    expect(store.status).toBe('idle');
    expect(store.verdict).toBeNull();
    expect(store.errorMessage).toBeNull();
  });

  it('starts the measurement, names the microphone and judges what it hears', async () => {
    const { store, tap } = setup();
    const started = store.start();
    expect(store.status).toBe('starting');
    await started;
    expect(store.status).toBe('live');
    expect(store.deviceLabel).toBe('Mikrofon (USB Audio Device)');
    expect(store.verdict).toBe('noSignal');
    tap.speak(3, -8, -20);
    expect(store.verdict).toBe('inTarget');
    expect(store.readings.speechPeak).toBeCloseTo(-8, 6);
    tap.speak(4, -2, -14);
    expect(store.verdict).toBe('tooHigh');
  });

  it('cannot judge a signal the browser processes', async () => {
    const { store, tap } = setup({ autoGainControl: true });
    await store.start();
    tap.speak(3, -8, -20);
    expect(store.verdict).toBe('unreliable');
  });

  it('asks for the processing of conferencing programs on request and judges what it gets', async () => {
    const { store, tap, microphone } = setup({ autoGainControl: true });
    expect(store.processing).toBe(false);
    await store.start();
    expect(microphone.state.request).toEqual({ deviceId: null, processing: false });
    await store.setProcessing(true);
    expect(microphone.state.request).toEqual({ deviceId: 'usb', processing: true });
    expect(microphone.state.opened).toBe(2);
    tap.speak(3, -8, -20);
    expect(store.verdict).toBe('inTarget');
    // The choice stays in the browser.
    setActivePinia(createPinia());
    const again = useMicrophoneStore();
    expect(again.processing).toBe(true);
    await again.setProcessing(false);
    setActivePinia(createPinia());
    expect(useMicrophoneStore().processing).toBe(false);
  });

  it('judges against the target range of the settings and keeps it in the browser', async () => {
    const { store, tap } = setup();
    expect(store.target).toEqual(SPEECH_TARGET);
    await store.start();
    tap.speak(3, -8, -20);
    expect(store.verdict).toBe('inTarget');
    const quieter = { peak: { from: -20, to: -14 }, mean: { from: -32, to: -24 } };
    expect(store.setTarget(quieter)).toBe(true);
    expect(store.verdict).toBe('tooHigh');
    expect(store.adjustment).toEqual({ direction: 'lower', decibels: 9, atLeast: false });
    // A range the settings would not accept leaves the one before.
    expect(store.setTarget({ ...quieter, peak: { from: -14, to: -20 } })).toBe(false);
    expect(store.target).toEqual(quieter);
    setActivePinia(createPinia());
    expect(useMicrophoneStore().target).toEqual(quieter);
  });

  it('takes the target range for speech when the browser keeps none it would accept', () => {
    const stored = (text: string) => {
      localStorage.setItem('avalax.mic_gradr.target', text);
      setActivePinia(createPinia());
      return useMicrophoneStore().target;
    };
    expect(stored('{"peak":{"from":-12,"to":-6}')).toEqual(SPEECH_TARGET);
    expect(stored('[]')).toEqual(SPEECH_TARGET);
    expect(stored('{"peak":{"from":-12,"to":-6},"mean":{"from":-24}}')).toEqual(SPEECH_TARGET);
    expect(stored('{"peak":{"from":-6,"to":-12},"mean":{"from":-24,"to":-16}}')).toEqual(
      SPEECH_TARGET,
    );
    expect(
      stored('{"peak":{"from":-18,"to":-10,"x":1},"mean":{"from":-30,"to":-20},"y":2}'),
    ).toEqual({ peak: { from: -18, to: -10 }, mean: { from: -30, to: -20 } });
  });

  it('keeps the sound of the last seconds the settings name, up to the newest block', async () => {
    const { store, tap } = setup();
    expect(store.recordingSeconds).toBe(10);
    await store.start();
    expect(store.recording()).toBeNull();
    tap.feed(4, -20, -30);
    expect(store.recording()?.samples).toHaveLength(192_000);
    tap.feed(10, -8, -20);
    tap.feed(0.02, -1, -10);
    const recording = store.recording();
    expect(recording?.sampleRate).toBe(48_000);
    expect(recording?.samples).toHaveLength(480_000);
    // The oldest sample is 10 s old, the newest one belongs to the last block.
    expect(recording?.samples[0]).toBeCloseTo(10 ** (-8 / 20), 6);
    expect(recording?.samples.at(-1)).toBeCloseTo(10 ** (-1 / 20), 6);
    store.setRecordingSeconds(30);
    expect(store.recording()?.samples).toHaveLength(672_960);
    // Forgetting the values forgets the sound.
    store.resetValues();
    expect(store.recording()).toBeNull();
    setActivePinia(createPinia());
    expect(useMicrophoneStore().recordingSeconds).toBe(30);
  });

  it('opens the chosen microphone, at once while it measures and else at the start', async () => {
    const { store, microphone, tap } = setup();
    await store.selectDevice('array');
    expect(microphone.state.opened).toBe(0);
    await store.start();
    expect(microphone.state.request?.deviceId).toBe('array');
    expect(store.selectedDeviceId).toBe('array');
    tap.speak(3, -8, -20);
    await store.selectDevice(null);
    // A new microphone starts the values afresh.
    expect(store.readings.speechPeak).toBeNull();
    expect(microphone.state.request?.deviceId).toBeNull();
    expect(store.selectedDeviceId).toBe('usb');
  });

  it('reports the facts of the track and when its source falls silent', async () => {
    const { store, microphone } = setup();
    expect(store.facts).toBeNull();
    await store.start();
    expect(store.facts).toMatchObject({ sampleRate: 48_000, channelCount: 1, muted: false });
    microphone.state.muted?.(true);
    expect(store.facts?.muted).toBe(true);
    store.stop();
    expect(store.facts).toBeNull();
    // A track that was let go no longer reports.
    await store.start();
    const old = microphone.state.muted;
    await store.start();
    old?.(true);
    expect(store.facts?.muted).toBe(false);
  });

  it('names the change at the control as a guide value', async () => {
    const { store, tap } = setup();
    await store.start();
    tap.speak(3, -2, -14);
    expect(store.adjustment).toEqual({ direction: 'lower', decibels: 7, atLeast: false });
  });

  it('counts the level as adjusted after 10 s in the target range without a break', async () => {
    const { store, tap } = setup();
    await store.start();
    tap.speak(9.8, -8, -20);
    expect(store.verdict).toBe('inTarget');
    expect(store.adjusted).toBe(false);
    tap.speak(0.4, -8, -20);
    expect(store.adjusted).toBe(true);
    // Leaving the target range starts the count afresh.
    tap.speak(4, -2, -14);
    expect(store.adjusted).toBe(false);
    tap.speak(4, -8, -20);
    expect(store.verdict).toBe('inTarget');
    expect(store.adjusted).toBe(false);
    tap.speak(10, -8, -20);
    store.resetValues();
    tap.speak(3, -8, -20);
    expect(store.adjusted).toBe(false);
  });

  it('names the measured microphone only while it is measured and the browser tells it', async () => {
    const { store } = setup();
    expect(store.deviceId).toBeNull();
    await store.start();
    expect(store.deviceId).toBe('usb');
    store.stop();
    expect(store.deviceId).toBeNull();
    setActivePinia(createPinia());
    const hidden = setup({ deviceId: '' }).store;
    await hidden.start();
    expect(hidden.deviceId).toBeNull();
  });

  it('keeps the peaks of the last 10 s as a history and forgets the values on request', async () => {
    const { store, tap } = setup();
    await store.start();
    tap.speak(3, -8, -20);
    expect(store.history).toHaveLength(100);
    expect(Math.max(...store.history)).toBeCloseTo(-8, 6);
    store.resetValues();
    expect(store.readings.speechPeak).toBeNull();
    expect(store.status).toBe('live');
    tap.speak(3, -10, -22);
    expect(store.readings.speechPeak).toBeCloseTo(-10, 6);
  });

  it('starts every measurement afresh', async () => {
    const { store, tap } = setup();
    await store.start();
    tap.speak(3, -2, -14);
    store.stop();
    await store.start();
    expect(store.readings.speechPeak).toBeNull();
  });

  it('names a refused start and forgets it with the stop', async () => {
    const { store, microphone } = setup();
    microphone.state.failure = named('NotAllowedError');
    await store.start();
    expect(store.status).toBe('error');
    expect(store.errorCode).toBe('permissionDenied');
    expect(store.errorMessage).toContain('Zugriff auf das Mikrofon verweigert');
    expect(store.verdict).toBeNull();
    store.stop();
    expect(store.status).toBe('idle');
    expect(store.errorMessage).toBeNull();
  });

  it('names a failed reading of the levels', async () => {
    const { store, tap } = setup();
    tap.state.gate = Promise.reject(new Error('no audio context'));
    await store.start();
    expect(store.errorCode).toBe('unknown');
  });

  it('releases microphone and reading with the stop', async () => {
    const { store, microphone, tap } = setup();
    await store.start();
    store.stop();
    expect(microphone.state.closed).toBe(1);
    expect(tap.state.stopped).toBe(1);
    expect(store.status).toBe('idle');
  });

  it('reports an unplugged microphone and releases it', async () => {
    const { store, microphone, tap } = setup();
    await store.start();
    microphone.state.ended?.();
    expect(store.status).toBe('error');
    expect(store.errorCode).toBe('disconnected');
    expect(microphone.state.closed).toBe(1);
    expect(tap.state.stopped).toBe(1);
  });

  it('ignores the end of a track it has already let go', async () => {
    const { store, microphone } = setup();
    await store.start();
    const ended = microphone.state.ended;
    store.stop();
    ended?.();
    expect(store.status).toBe('idle');
  });

  it('starts by itself when a microphone is connected after none was found', async () => {
    const { store, microphone } = setup();
    microphone.state.failure = named('NotFoundError');
    await store.start();
    expect(store.errorCode).toBe('notFound');
    microphone.state.failure = null;
    microphone.state.deviceChange?.();
    await flushPromises();
    expect(store.status).toBe('live');
  });

  it('only refreshes the names when a device changes during the measurement', async () => {
    const { store, microphone } = setup();
    await store.start();
    microphone.state.devices = [{ id: 'usb', label: 'Headset (USB)' }];
    microphone.state.deviceChange?.();
    await flushPromises();
    expect(store.deviceLabel).toBe('Headset (USB)');
    expect(microphone.state.opened).toBe(1);
  });

  it('keeps measuring without the names of the devices', async () => {
    const { store, microphone } = setup();
    microphone.state.devices = [];
    await store.start();
    expect(store.status).toBe('live');
    expect(store.deviceLabel).toBe('');
    microphone.state.failure = new Error('enumeration refused');
    microphone.state.deviceChange?.();
    await flushPromises();
    expect(store.status).toBe('live');
  });

  it('closes a microphone that opens only after the stop', async () => {
    const { store, microphone } = setup();
    const { promise, resolve: open } = Promise.withResolvers<null>();
    microphone.state.gate = promise;
    const started = store.start();
    store.stop();
    open(null);
    await started;
    expect(store.status).toBe('idle');
    expect(microphone.state.opened).toBe(1);
    expect(microphone.state.closed).toBe(1);
  });

  it('stops a reading that begins only after the stop', async () => {
    const { store, tap } = setup();
    const { promise, resolve: begin } = Promise.withResolvers<null>();
    tap.state.gate = promise;
    const started = store.start();
    await flushPromises();
    store.stop();
    begin(null);
    await started;
    expect(store.status).toBe('idle');
    expect(tap.state.stopped).toBe(1);
  });

  it('ignores the failure of a start that a stop overtook', async () => {
    const { store, microphone } = setup();
    const { promise, reject } = Promise.withResolvers<null>();
    microphone.state.gate = promise;
    const fail = (): void => {
      reject(named('NotReadableError'));
    };
    const started = store.start();
    store.stop();
    fail();
    await started;
    expect(store.status).toBe('idle');
    expect(store.errorCode).toBeNull();
  });

  it('watches the devices only once', async () => {
    const { store, microphone } = setup();
    await store.start();
    const first = microphone.state.deviceChange;
    await store.start();
    expect(microphone.state.deviceChange).toBe(first);
  });
});
