import { t } from '../lang';
import type { Verdict } from '../level/verdict';

export type StatusLevel = 'off' | 'bad' | 'warn' | 'ok';

// Status of a tab: level, fill of the mini scale (0 to 4 bars) and a short result text. The text
// states the result; the scale only displays it.
export interface TabStatus {
  level: StatusLevel;
  fill: number;
  text: string;
}

const FULL = 4;

// The notes tab: empty without notes, then one bar per saved note up to the full scale.
export function notesStatus(count: number): TabStatus {
  if (count === 0) {
    return { level: 'off', fill: 0, text: t('app.status.noNotes') };
  }
  return { level: 'ok', fill: Math.min(count, FULL), text: t('app.status.saved', { count }) };
}

// The quality of each verdict on the mini scale: the target range is full and green, a level to
// change yellow, a lost signal red; without speech there is no result yet.
const VERDICT_STATUS: Readonly<Record<Verdict, { level: StatusLevel; fill: number }>> = {
  inTarget: { level: 'ok', fill: FULL },
  noiseTooHigh: { level: 'warn', fill: 2 },
  tooHigh: { level: 'warn', fill: 2 },
  tooLow: { level: 'warn', fill: 2 },
  unreliable: { level: 'warn', fill: 2 },
  clipping: { level: 'bad', fill: 1 },
  noSignal: { level: 'bad', fill: 1 },
  noSpeech: { level: 'off', fill: 0 },
};

// The tab "Adjust level": the verdict of the running measurement, or that nothing is measured.
export function adjustStatus(verdict: Verdict | null): TabStatus {
  if (verdict === null) {
    return { level: 'off', fill: 0, text: t('app.status.noMeasurement') };
  }
  return { ...VERDICT_STATUS[verdict], text: t(`level.verdicts.${verdict}`) };
}
