// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { setLocale } from '../lang';
import type { TrackFacts } from '../microphone/types';

import {
  deviceFacts,
  microphoneName,
  microphoneSummary,
  processingFacts,
} from './microphone-facts';

const FACTS: TrackFacts = {
  deviceId: 'usb',
  autoGainControl: false,
  noiseSuppression: true,
  echoCancellation: null,
  sampleRate: 48_000,
  channelCount: 1,
  sampleSize: 16,
  latency: 0.01,
  muted: false,
};

const UNREPORTED: TrackFacts = {
  ...FACTS,
  sampleRate: null,
  channelCount: null,
  sampleSize: null,
  latency: null,
};

const values = (facts: { key: string; value: string }[]) =>
  Object.fromEntries(facts.map((fact) => [fact.key, fact.value]));

const DEVICES = [
  { id: 'usb', label: 'Mikrofon (USB Audio Device)' },
  { id: 'array', label: '' },
];

describe('microphoneName', () => {
  it('names a microphone by its label, or by its place in the list while the browser hides it', () => {
    expect(microphoneName({ id: 'usb', label: 'USB' }, 0)).toBe('USB');
    expect(microphoneName({ id: 'x', label: '' }, 1)).toBe('Mikrofon 2');
  });
});

describe('deviceFacts', () => {
  it('names what the browser reports about the device', () => {
    const facts = deviceFacts(FACTS);
    expect(facts.map((fact) => fact.label)).toEqual([
      'Abtastrate',
      'Kanäle',
      'Auflösung',
      'Verzögerung',
      'Stummschaltung am Gerät',
    ]);
    expect(values(facts)).toEqual({
      sampleRate: '48.000 Hz',
      channelCount: '1 (Mono)',
      sampleSize: '16 Bit',
      latency: '10 ms',
      muted: 'nein',
    });
  });

  it('says what the browser does not report, and counts more channels', () => {
    expect(values(deviceFacts({ ...UNREPORTED, muted: true }))).toEqual({
      sampleRate: 'nicht gemeldet',
      channelCount: 'nicht gemeldet',
      sampleSize: 'nicht gemeldet',
      latency: 'nicht gemeldet',
      muted: 'ja',
    });
    expect(values(deviceFacts({ ...FACTS, channelCount: 2 })).channelCount).toBe('2 (Stereo)');
    expect(values(deviceFacts({ ...FACTS, channelCount: 4 })).channelCount).toBe('4');
  });
});

describe('processingFacts', () => {
  it('names each processing as on, off or not reported', () => {
    expect(values(processingFacts(FACTS))).toEqual({
      autoGainControl: 'aus',
      noiseSuppression: 'an',
      echoCancellation: 'nicht gemeldet',
    });
  });
});

describe('microphoneSummary', () => {
  it('names the default microphone before a choice', () => {
    expect(microphoneSummary([], null, null)).toBe('Standardmikrofon');
  });

  it('names the measured microphone with its sample rate and channels', () => {
    expect(microphoneSummary(DEVICES, 'usb', FACTS)).toBe(
      'Mikrofon (USB Audio Device) · 48 kHz · Mono',
    );
    expect(
      microphoneSummary(DEVICES, 'array', { ...FACTS, sampleRate: 44_100, channelCount: 2 }),
    ).toBe('Mikrofon 2 · 44,1 kHz · Stereo');
    expect(microphoneSummary(DEVICES, 'usb', { ...FACTS, channelCount: 6 })).toContain('6 Kanäle');
    expect(microphoneSummary(DEVICES, 'usb', UNREPORTED)).toBe('Mikrofon (USB Audio Device)');
  });

  it('follows the language', () => {
    setLocale('en');
    expect(microphoneSummary(DEVICES, 'usb', FACTS)).toBe(
      'Mikrofon (USB Audio Device) · 48 kHz · mono',
    );
    expect(microphoneSummary([], null, null)).toBe('Default microphone');
  });
});
