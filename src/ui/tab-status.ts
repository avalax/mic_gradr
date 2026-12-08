import { t } from '../lang';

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
