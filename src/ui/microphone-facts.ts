import { t } from '../lang';
import { formatDecimal } from '../lang/format';
import type { AudioDevice, TrackFacts } from '../microphone/types';

import type { Fact } from './fact';

// The name of a microphone in the list; browsers hide the names until the microphone was allowed
// once.
export function microphoneName(device: AudioDevice, index: number): string {
  return device.label === ''
    ? t('microphone.settings.unnamed', { number: index + 1 })
    : device.label;
}

const NOT_REPORTED = (): string => t('microphone.settings.values.notReported');

// A reported number in its unit, or that the browser did not report it.
function reported(value: number | null, text: (value: number) => string): string {
  return value === null ? NOT_REPORTED() : text(value);
}

function channelsText(count: number): string {
  if (count === 1) {
    return t('microphone.settings.values.mono');
  }
  return count === 2 ? t('microphone.settings.values.stereo') : formatDecimal(count, 0);
}

// What the browser reports about the device, in the section "Microphone".
export function deviceFacts(facts: TrackFacts): Fact[] {
  const values = {
    sampleRate: reported(facts.sampleRate, (value) =>
      t('microphone.settings.values.hertz', { value: formatDecimal(value, 0) }),
    ),
    channelCount: reported(facts.channelCount, channelsText),
    sampleSize: reported(facts.sampleSize, (value) =>
      t('microphone.settings.values.bits', { value: formatDecimal(value, 0) }),
    ),
    latency: reported(facts.latency, (value) =>
      t('microphone.settings.values.milliseconds', { value: formatDecimal(value * 1000, 0) }),
    ),
    muted: t(`microphone.settings.values.${facts.muted ? 'yes' : 'no'}`),
  };
  return Object.entries(values).map(([key, value]) => ({
    key,
    label: t(`microphone.settings.facts.${key as keyof typeof values}`),
    value,
  }));
}

const onOff = (value: boolean | null): string =>
  value === null ? NOT_REPORTED() : t(`microphone.processing.${value ? 'on' : 'off'}`);

// What the browser really does with the signal, in the section "Processing by the browser".
export function processingFacts(facts: TrackFacts): Fact[] {
  const keys = ['autoGainControl', 'noiseSuppression', 'echoCancellation'] as const;
  return keys.map((key) => ({
    key,
    label: t(`microphone.processing.facts.${key}`),
    value: onOff(facts[key]),
  }));
}

// The line of the section "Microphone" in the menu: the microphone, and while it is measured its
// sample rate and channels, where the browser reports them ("USB Audio · 48 kHz · mono").
export function microphoneSummary(
  devices: readonly AudioDevice[],
  selected: string | null,
  facts: TrackFacts | null,
): string {
  const index = devices.findIndex((device) => device.id === selected);
  const device = devices[index];
  const name =
    device === undefined ? t('microphone.settings.default') : microphoneName(device, index);
  const parts = [name];
  const sampleRate = facts?.sampleRate ?? null;
  const channelCount = facts?.channelCount ?? null;
  if (sampleRate !== null) {
    const kilohertz = sampleRate / 1000;
    const digits = Number.isSafeInteger(kilohertz) ? 0 : 1;
    parts.push(
      t('microphone.settings.values.kilohertz', { value: formatDecimal(kilohertz, digits) }),
    );
  }
  if (channelCount !== null) {
    parts.push(shortChannels(channelCount));
  }
  return parts.join(' · ');
}

function shortChannels(count: number): string {
  if (count === 1) {
    return t('microphone.settings.values.monoShort');
  }
  return count === 2
    ? t('microphone.settings.values.stereoShort')
    : t('microphone.settings.values.channels', { count });
}
