import { describe, expect, it } from 'vitest';

import { sampleProfile, sampleRecording } from '../test-support/profiles';

import { PROJECT_FORMAT, ProjectFileError, parseProject, serializeProject } from './project';

const SAVED_AT = '2026-12-08T14:00:00.000Z';

// The entries of the profile as the file holds them, without the recordings.
function entries(changes: Parameters<typeof sampleProfile>[0] = {}) {
  const { recordings: _recordings, ...values } = sampleProfile(changes);
  return values;
}

const file = (profile: unknown, recordings?: unknown) =>
  JSON.stringify({ format: PROJECT_FORMAT, profile, recordings });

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
  it('writes the profile with its three recordings and reads them back', () => {
    const profile = sampleProfile();
    const text = serializeProject(profile, { savedAt: SAVED_AT, withRecording: true });
    const data = JSON.parse(text) as {
      recordings: Record<string, { encoding: string; data: string }>;
    };
    expect(data).toMatchObject({ format: 'mic_gradr-project/1', savedAt: SAVED_AT });
    expect(Object.keys(data.recordings)).toEqual(['quiet', 'usual', 'loud']);
    expect(data.recordings.usual?.encoding).toBe('wav-base64');
    // A WAV file begins with "RIFF".
    expect(data.recordings.loud?.data.startsWith('UklGR')).toBe(true);
    expect(parseProject(text)).toEqual({ profile });
  });

  it('leaves the recordings out on request, and reads a file without them', () => {
    for (const profile of [sampleProfile(), sampleProfile({ recordings: null })]) {
      const withRecording = profile.recordings === null;
      const text = serializeProject(profile, { savedAt: SAVED_AT, withRecording });
      expect(JSON.parse(text)).not.toHaveProperty('recordings');
      expect(parseProject(text)).toEqual({ profile: { ...profile, recordings: null } });
    }
  });

  it('reads a profile without mean and signal-to-noise ratio', () => {
    const profile = entries({ mean: null, snr: null, controlPosition: '' });
    expect(parseProject(file(profile)).profile).toEqual({ ...profile, recordings: null });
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

  it('names recordings it cannot read', () => {
    const valid = JSON.parse(
      serializeProject(
        sampleProfile({
          recordings: {
            quiet: sampleRecording(),
            usual: sampleRecording(),
            loud: sampleRecording(),
          },
        }),
        {
          savedAt: SAVED_AT,
          withRecording: true,
        },
      ),
    ) as { recordings: Record<string, unknown> };
    const recordings: unknown[] = [
      'UklGR',
      { ...valid.recordings, quiet: 'UklGR' },
      { ...valid.recordings, usual: { encoding: 'mp3', data: '' } },
      { ...valid.recordings, loud: { encoding: 'wav-base64', data: 3 } },
      { ...valid.recordings, loud: { encoding: 'wav-base64', data: '%%%' } },
      { ...valid.recordings, loud: { encoding: 'wav-base64', data: btoa('RIFF') } },
      { quiet: valid.recordings.quiet, usual: valid.recordings.usual },
    ];
    for (const value of recordings) {
      expect(problem(file(entries(), value))).toEqual({ key: 'recordingInvalid', values: {} });
    }
  });
});
