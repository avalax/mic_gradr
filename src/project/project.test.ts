import { describe, expect, it } from 'vitest';

import { sampleProfile } from '../test-support/profiles';

import { PROJECT_FORMAT, ProjectFileError, parseProject, serializeProject } from './project';

const SAVED_AT = '2026-12-08T14:00:00.000Z';

// The entries of the profile as the file holds them, without the sound recording.
function entries(changes: Parameters<typeof sampleProfile>[0] = {}) {
  const { recording: _recording, ...values } = sampleProfile(changes);
  return values;
}

const file = (profile: unknown, recording?: unknown) =>
  JSON.stringify({ format: PROJECT_FORMAT, profile, recording });

function problem(text: string): { key: string; values: Readonly<Record<string, string>> } {
  try {
    parseProject(text);
  } catch (error) {
    expect(error).toBeInstanceOf(ProjectFileError);
    const { key, values } = error as ProjectFileError;
    return { key, values };
  }
  throw new Error('The file was read.');
}

describe('project file', () => {
  it('writes the profile with its sound recording and reads both back', () => {
    const profile = sampleProfile();
    const text = serializeProject(profile, { savedAt: SAVED_AT, withRecording: true });
    const data = JSON.parse(text) as { recording: { encoding: string; data: string } };
    expect(data).toMatchObject({ format: 'mic_gradr-project/1', savedAt: SAVED_AT });
    expect(data.recording.encoding).toBe('wav-base64');
    // A WAV file begins with "RIFF".
    expect(data.recording.data.startsWith('UklGR')).toBe(true);
    expect(parseProject(text)).toEqual({ profile });
  });

  it('leaves the sound recording out on request, and reads a file without one', () => {
    for (const profile of [sampleProfile(), sampleProfile({ recording: null })]) {
      const withRecording = profile.recording === null;
      const text = serializeProject(profile, { savedAt: SAVED_AT, withRecording });
      expect(JSON.parse(text)).not.toHaveProperty('recording');
      expect(parseProject(text)).toEqual({ profile: { ...profile, recording: null } });
    }
  });

  it('reads a profile without mean and signal-to-noise ratio', () => {
    const profile = entries({ mean: null, snr: null, controlPosition: '' });
    expect(parseProject(file(profile)).profile).toEqual({ ...profile, recording: null });
  });

  it('names a file that is no JSON or of another format', () => {
    expect(problem('{')).toEqual({ key: 'invalidJson', values: {} });
    expect(problem('[]').key).toBe('unknownFormat');
    expect(problem(JSON.stringify({ format: 'cam_gradr-project/2' }))).toEqual({
      key: 'unknownFormat',
      values: { format: 'mic_gradr-project/1' },
    });
  });

  it('names a missing profile and the first wrong entry of the profile', () => {
    expect(problem(file(undefined)).key).toBe('profileMissing');
    const wrong: [string, unknown][] = [
      ['device', 3],
      ['gainPlace', 'desk'],
      ['peak', null],
      ['peak', NaN],
      ['mean', '−19'],
      ['snr', true],
      ['controlPosition', null],
      ['adjustedAt', 'gestern'],
      ['adjustedAt', 12],
    ];
    for (const [field, value] of wrong) {
      expect(problem(file({ ...entries(), [field]: value }))).toEqual({
        key: 'profileField',
        values: { field },
      });
    }
  });

  it('names a sound recording it cannot read', () => {
    const recordings: unknown[] = [
      'UklGR',
      { encoding: 'mp3', data: '' },
      { encoding: 'wav-base64', data: 3 },
      { encoding: 'wav-base64', data: '%%%' },
      { encoding: 'wav-base64', data: btoa('RIFF') },
    ];
    for (const recording of recordings) {
      expect(problem(file(entries(), recording))).toEqual({ key: 'recordingInvalid', values: {} });
    }
  });
});
