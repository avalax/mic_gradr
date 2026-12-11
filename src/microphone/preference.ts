import { isValidTarget, SPEECH_TARGET } from '../level/verdict';
import type { TargetRange } from '../level/verdict';
import { isRecord } from '../storage/json';
import { storedPreference } from '../ui/stored-preference';

type Processing = 'off' | 'on';

const isProcessing = (value: unknown): value is Processing => value === 'off' || value === 'on';

// Whether the measurement asks for the processing of conferencing programs; without a choice it
// asks for the signal of the input ("off").
export const processingPreference = storedPreference('processing', isProcessing, 'off');

// The lengths of each recording of the tab "Adjust level" the settings offer, in seconds; without a
// choice 5 s.
export const RECORDING_CHOICES = [3, 5, 10] as const;
export type RecordingSeconds = (typeof RECORDING_CHOICES)[number];

const RECORDING_TEXTS: ReadonlySet<unknown> = new Set(RECORDING_CHOICES.map(String));
const isRecordingText = (value: unknown): value is `${RecordingSeconds}` =>
  RECORDING_TEXTS.has(value);

export const recordingPreference = storedPreference('recording', isRecordingText, '5');

type Range = TargetRange['peak'];

const isRange = (value: unknown): value is Range =>
  isRecord(value) && typeof value.from === 'number' && typeof value.to === 'number';

function parseTarget(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// A text counts only when it holds a target range the settings would accept.
function isTargetText(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  const target = parseTarget(value);
  return (
    isRecord(target) &&
    isRange(target.peak) &&
    isRange(target.mean) &&
    isValidTarget({ peak: target.peak, mean: target.mean })
  );
}

const targetText = storedPreference('target', isTargetText, JSON.stringify(SPEECH_TARGET));

// The target range of the settings, kept as JSON; without a valid choice the one for speech.
export const targetPreference = {
  read: (): TargetRange => {
    const { peak, mean } = JSON.parse(targetText.read()) as TargetRange;
    return { peak: { from: peak.from, to: peak.to }, mean: { from: mean.from, to: mean.to } };
  },
  write: (target: TargetRange): void => {
    targetText.write(JSON.stringify(target));
  },
};
