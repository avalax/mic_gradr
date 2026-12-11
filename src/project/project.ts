import type { GainPlace } from '../adjust/adjust-store';
import type { Recording } from '../level/sample-tail';
import type { Loudness } from '../level/round';
import type { Profile, Recordings } from '../profile/profile';
import { isRecord } from '../storage/json';

import { fromBase64, toBase64 } from './base64';
import { decodeWav, encodeWav } from './wav';

export const PROJECT_FORMAT = 'mic_gradr-project/1';

// Each recording in the file: a WAV file written as Base64, as cam_gradr writes its still images.
const RECORDING_ENCODING = 'wav-base64';

interface EncodedRecording {
  encoding: typeof RECORDING_ENCODING;
  data: string;
}

// The project file: the one profile, and when it was saved. The three recordings of the profile
// stand beside it; they are missing in files that were saved without them.
interface Project {
  format: typeof PROJECT_FORMAT;
  savedAt: string;
  profile: Omit<Profile, 'recordings'>;
  recordings?: Readonly<Record<Loudness, EncodedRecording>>;
}

type ProblemKey =
  'invalidJson' | 'unknownFormat' | 'profileMissing' | 'profileField' | 'recordingInvalid';

// Why a file is no project: the key of its sentence and the values in it, translated when shown, so
// that the message follows a language switch.
export class ProjectFileError extends Error {
  readonly key: ProblemKey;
  readonly values: Readonly<Record<string, string>>;

  constructor(key: ProblemKey, values: Record<string, string> = {}) {
    super(key);
    this.name = 'ProjectFileError';
    this.key = key;
    this.values = values;
  }
}

const GAIN_PLACES: ReadonlySet<unknown> = new Set<GainPlace>(['os', 'device']);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isLevel = (value: unknown): boolean => value === null || isNumber(value);
const isTime = (value: unknown): boolean =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

function parseProfile(value: unknown): Omit<Profile, 'recordings'> {
  if (!isRecord(value)) {
    throw new ProjectFileError('profileMissing');
  }
  // Every field is checked; the first wrong one is named.
  const checks: readonly [keyof Profile, boolean][] = [
    ['device', typeof value.device === 'string'],
    ['gainPlace', GAIN_PLACES.has(value.gainPlace)],
    ['peak', isNumber(value.peak)],
    ['mean', isLevel(value.mean)],
    ['snr', isLevel(value.snr)],
    ['controlPosition', typeof value.controlPosition === 'string'],
    ['adjustedAt', isTime(value.adjustedAt)],
  ];
  const wrong = checks.find(([, valid]) => !valid);
  if (wrong !== undefined) {
    throw new ProjectFileError('profileField', { field: wrong[0] });
  }
  return {
    device: value.device as string,
    gainPlace: value.gainPlace as GainPlace,
    peak: value.peak as number,
    mean: value.mean as number | null,
    snr: value.snr as number | null,
    controlPosition: value.controlPosition as string,
    adjustedAt: value.adjustedAt as string,
  };
}

function readWav(data: string): Recording | null {
  try {
    return decodeWav(fromBase64(data));
  } catch {
    // No Base64.
    return null;
  }
}

function parseRecording(value: unknown): Recording {
  const recording =
    isRecord(value) && value.encoding === RECORDING_ENCODING && typeof value.data === 'string'
      ? readWav(value.data)
      : null;
  if (recording === null) {
    throw new ProjectFileError('recordingInvalid');
  }
  return recording;
}

function parseRecordings(value: unknown): Recordings | null {
  if (value === undefined) {
    return null;
  }
  if (!isRecord(value)) {
    throw new ProjectFileError('recordingInvalid');
  }
  return {
    quiet: parseRecording(value.quiet),
    usual: parseRecording(value.usual),
    loud: parseRecording(value.loud),
  };
}

const encodeRecording = (recording: Recording): EncodedRecording => ({
  encoding: RECORDING_ENCODING,
  data: toBase64(encodeWav(recording)),
});

// Reads the profile of a project file, with its recordings where the file has them; a file that
// is no project of this format throws a ProjectFileError. When it was saved is for the reader of the
// file; loading does not need it.
export function parseProject(text: string): { profile: Profile } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ProjectFileError('invalidJson');
  }
  if (!isRecord(data) || data.format !== PROJECT_FORMAT) {
    throw new ProjectFileError('unknownFormat', { format: PROJECT_FORMAT });
  }
  return {
    profile: { ...parseProfile(data.profile), recordings: parseRecordings(data.recordings) },
  };
}

// The text of the project file of a profile; the recordings only on request.
export function serializeProject(
  profile: Profile,
  options: { savedAt: string; withRecording: boolean },
): string {
  const { recordings, ...values } = profile;
  const project: Project = { format: PROJECT_FORMAT, savedAt: options.savedAt, profile: values };
  if (recordings !== null && options.withRecording) {
    project.recordings = {
      quiet: encodeRecording(recordings.quiet),
      usual: encodeRecording(recordings.usual),
      loud: encodeRecording(recordings.loud),
    };
  }
  return `${JSON.stringify(project, null, 2)}\n`;
}
