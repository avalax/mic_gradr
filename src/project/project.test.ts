import { describe, expect, it } from 'vitest';

import { sampleProfile } from '../test-support/profiles';

import { PROJECT_FORMAT, ProjectFileError, parseProject, serializeProject } from './project';

const file = (profile: unknown) => JSON.stringify({ format: PROJECT_FORMAT, profile });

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
  it('writes the profile with its format and reads it back', () => {
    const profile = sampleProfile();
    const text = serializeProject({
      format: PROJECT_FORMAT,
      savedAt: '2026-12-08T14:00:00.000Z',
      profile,
    });
    expect(JSON.parse(text)).toMatchObject({ format: 'mic_gradr-project/1' });
    expect(parseProject(text)).toEqual({ profile });
  });

  it('reads a profile without mean and signal-to-noise ratio', () => {
    const profile = sampleProfile({ mean: null, snr: null, controlPosition: '' });
    expect(parseProject(file(profile)).profile).toEqual(profile);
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
      expect(problem(file({ ...sampleProfile(), [field]: value }))).toEqual({
        key: 'profileField',
        values: { field },
      });
    }
  });
});
