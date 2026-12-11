// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { setLocale } from '../lang';
import { SPEECH_TARGET } from '../level/verdict';
import { sampleProfile } from '../test-support/profiles';

import { profileFacts, projectFacts } from './profile-facts';

const values = (facts: { key: string; value: string }[]) =>
  Object.fromEntries(facts.map((fact) => [fact.key, fact.value]));

describe('profileFacts', () => {
  it('names every entry of the profile', () => {
    const facts = profileFacts(sampleProfile(), SPEECH_TARGET);
    expect(facts.map((fact) => fact.label)).toEqual([
      'Mikrofon',
      'Ort des Reglers',
      'Spitze',
      'Mittelwert',
      'Rauschabstand',
      'Stellung des Reglers',
      'Ausgesteuert',
    ]);
    expect(values(facts)).toEqual({
      device: 'Mikrofon (USB Audio Device)',
      gainPlace: 'Im Betriebssystem',
      peak: '−8,4 dBFS · im Zielbereich',
      mean: '−19,2 dBFS',
      snr: '39 dB',
      controlPosition: '47',
      adjustedAt: expect.stringMatching(/^08\.12\.2026, \d\d:36 Uhr$/) as string,
    });
  });

  it('names what is missing, and where a loaded peak lies outside the target range', () => {
    const missing = values(
      profileFacts(
        sampleProfile({ device: '', mean: null, snr: null, controlPosition: '', peak: -3 }),
        SPEECH_TARGET,
      ),
    );
    expect(missing).toMatchObject({
      device: 'Mikrofon',
      peak: '−3,0 dBFS · zu hoch',
      mean: '–',
      snr: '–',
      controlPosition: 'nicht angegeben',
    });
    expect(values(profileFacts(sampleProfile({ peak: -20 }), SPEECH_TARGET)).peak).toBe(
      '−20,0 dBFS · zu niedrig',
    );
  });

  it('judges the peak against the target range of the settings', () => {
    const quieter = { peak: { from: -20, to: -14 }, mean: { from: -32, to: -24 } };
    expect(values(profileFacts(sampleProfile(), quieter)).peak).toBe('−8,4 dBFS · zu hoch');
  });

  it('follows the language', () => {
    setLocale('en');
    expect(
      values(profileFacts(sampleProfile({ gainPlace: 'device' }), SPEECH_TARGET)),
    ).toMatchObject({
      gainPlace: 'On the audio interface or microphone',
      adjustedAt: expect.stringMatching(/^Dec 8, 2026, \d+:36 [AP]M$/) as string,
    });
  });
});

describe('projectFacts', () => {
  it('names the profile the file holds, or that there is none', () => {
    expect(values(projectFacts(null, true))).toEqual({ profile: 'keines' });
    expect(values(projectFacts(sampleProfile(), true))).toEqual({
      profile: 'Mikrofon (USB Audio Device)',
      adjustedAt: expect.stringMatching(/^08\.12\.2026/) as string,
      recording: 'leise, normal, laut · je 10 s, enthalten',
    });
  });

  it('names whether the file takes the recordings, and when there are none', () => {
    expect(values(projectFacts(sampleProfile(), false)).recording).toBe(
      'leise, normal, laut · je 10 s, nicht enthalten',
    );
    expect(values(projectFacts(sampleProfile({ recordings: null }), true)).recording).toBe('keine');
  });
});
