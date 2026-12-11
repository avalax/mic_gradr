import { t } from '../lang';
import { formatDateTime, formatDecimal } from '../lang/format';
import { distanceTo, SPEECH_TARGET } from '../level/verdict';
import type { Profile } from '../profile/profile';

export interface Fact {
  key: string;
  label: string;
  value: string;
}

// Where the peak of the profile lies against the target range. A profile comes into being in it,
// but a loaded file may say otherwise, and the table names what it holds.
function peakPlace(peak: number): 'tooHigh' | 'tooLow' | 'inTarget' {
  const distance = distanceTo(peak, SPEECH_TARGET.peak);
  if (distance > 0) {
    return 'tooHigh';
  }
  return distance < 0 ? 'tooLow' : 'inTarget';
}

const microphoneName = (profile: Profile): string =>
  profile.device === '' ? t('microphone.band.unnamed') : profile.device;

const adjustedAt = (profile: Profile): string =>
  t('profile.values.adjustedAt', { time: formatDateTime(profile.adjustedAt) });

const peakText = (peak: number): string =>
  t('profile.values.peak', {
    value: formatDecimal(peak),
    verdict: t(`level.short.${peakPlace(peak)}`),
  });

const level = (value: number | null, digits: number, key: 'dbfs' | 'db'): string =>
  value === null
    ? t('level.values.none')
    : t(`level.values.${key}`, { value: formatDecimal(value, digits) });

// The table of the profile, translated when shown.
export function profileFacts(profile: Profile): Fact[] {
  const fact = (key: keyof Profile, value: string): Fact => ({
    key,
    label: t(`profile.facts.${key}`),
    value,
  });
  return [
    fact('device', microphoneName(profile)),
    fact('gainPlace', t(`adjust.place.${profile.gainPlace}.label`)),
    fact('peak', peakText(profile.peak)),
    fact('mean', level(profile.mean, 1, 'dbfs')),
    fact('snr', level(profile.snr, 0, 'db')),
    fact(
      'controlPosition',
      profile.controlPosition === '' ? t('profile.values.notGiven') : profile.controlPosition,
    ),
    fact('adjustedAt', adjustedAt(profile)),
  ];
}

// What the project file holds: the profile, named by its microphone, and when it was adjusted.
export function projectFacts(profile: Profile | null): Fact[] {
  if (profile === null) {
    return [{ key: 'profile', label: t('project.facts.profile'), value: t('project.none') }];
  }
  return [
    { key: 'profile', label: t('project.facts.profile'), value: microphoneName(profile) },
    { key: 'adjustedAt', label: t('project.facts.adjustedAt'), value: adjustedAt(profile) },
  ];
}
