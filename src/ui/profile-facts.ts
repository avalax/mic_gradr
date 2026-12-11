import { t } from '../lang';
import { formatDateTime, formatDecimal } from '../lang/format';
import { distanceTo } from '../level/verdict';
import type { Recording } from '../level/sample-tail';
import type { TargetRange } from '../level/verdict';
import type { Profile } from '../profile/profile';

import type { Fact } from './fact';

// Where the peak of the profile lies against the target range of the settings. A profile comes into
// being in it, but a loaded file or a changed range may say otherwise, and the table names that.
function peakPlace(peak: number, target: TargetRange): 'tooHigh' | 'tooLow' | 'inTarget' {
  const distance = distanceTo(peak, target.peak);
  if (distance > 0) {
    return 'tooHigh';
  }
  return distance < 0 ? 'tooLow' : 'inTarget';
}

const microphoneName = (profile: Profile): string =>
  profile.device === '' ? t('microphone.band.unnamed') : profile.device;

const adjustedAt = (profile: Profile): string =>
  t('profile.values.adjustedAt', { time: formatDateTime(profile.adjustedAt) });

const peakText = (peak: number, target: TargetRange): string =>
  t('profile.values.peak', {
    value: formatDecimal(peak),
    verdict: t(`level.short.${peakPlace(peak, target)}`),
  });

const level = (value: number | null, digits: number, key: 'dbfs' | 'db'): string =>
  value === null
    ? t('level.values.none')
    : t(`level.values.${key}`, { value: formatDecimal(value, digits) });

// The table of the profile, translated when shown.
export function profileFacts(profile: Profile, target: TargetRange): Fact[] {
  const fact = (key: keyof Profile, value: string): Fact => ({
    key,
    label: t(`profile.facts.${key}`),
    value,
  });
  return [
    fact('device', microphoneName(profile)),
    fact('gainPlace', t(`adjust.place.${profile.gainPlace}.label`)),
    fact('peak', peakText(profile.peak, target)),
    fact('mean', level(profile.mean, 1, 'dbfs')),
    fact('snr', level(profile.snr, 0, 'db')),
    fact(
      'controlPosition',
      profile.controlPosition === '' ? t('profile.values.notGiven') : profile.controlPosition,
    ),
    fact('adjustedAt', adjustedAt(profile)),
  ];
}

// The length of the sound recording, in whole seconds, and whether the file takes it.
function recordingText(recording: Recording | null, included: boolean): string {
  if (recording === null) {
    return t('project.values.noRecording');
  }
  const seconds = formatDecimal(recording.samples.length / recording.sampleRate, 0);
  return t(`project.values.${included ? 'included' : 'excluded'}`, { seconds });
}

// What the project file holds: the profile, named by its microphone, when it was adjusted, and its
// sound recording as the checkbox includes it.
export function projectFacts(profile: Profile | null, withRecording: boolean): Fact[] {
  if (profile === null) {
    return [{ key: 'profile', label: t('project.facts.profile'), value: t('project.none') }];
  }
  return [
    { key: 'profile', label: t('project.facts.profile'), value: microphoneName(profile) },
    { key: 'adjustedAt', label: t('project.facts.adjustedAt'), value: adjustedAt(profile) },
    {
      key: 'recording',
      label: t('project.facts.recording'),
      value: recordingText(profile.recording, withRecording),
    },
  ];
}
