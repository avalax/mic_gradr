import { t } from '../lang';
import { formatDecimal } from '../lang/format';
import type { Adjustment, Verdict } from '../level/verdict';

export type StatusLevel = 'off' | 'bad' | 'warn' | 'ok';

// Status of a tab: level, fill of the mini scale (0 to 4 bars) and a short result text. The text
// states the result; the scale only displays it.
export interface TabStatus {
  level: StatusLevel;
  fill: number;
  text: string;
}

const FULL = 4;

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

// The quality of a verdict on the mini scale and beside it.
export function verdictStatus(verdict: Verdict): { level: StatusLevel; fill: number } {
  return VERDICT_STATUS[verdict];
}

// The tab "Adjust level": what to change at the control, once the verdict says so, and that the
// level is adjusted; otherwise the verdict, or that nothing is measured.
export function adjustStatus(
  verdict: Verdict | null,
  change: Adjustment,
  adjusted: boolean,
): TabStatus {
  if (verdict === null) {
    return { level: 'off', fill: 0, text: t('app.status.noMeasurement') };
  }
  const status = verdictStatus(verdict);
  if (adjusted) {
    return { ...status, text: t('app.status.adjusted') };
  }
  if (change.direction === 'none') {
    return { ...status, text: t(`level.verdicts.${verdict}`) };
  }
  const key = change.direction === 'raise' ? 'raise' : change.atLeast ? 'lowerAtLeast' : 'lower';
  return { ...status, text: t(`app.status.${key}`, { value: change.decibels }) };
}

// The tab "Check level": the peak the verdict is about and the verdict in short, once there is speech.
export function levelStatus(verdict: Verdict | null, peak: number | null): TabStatus {
  if (verdict === null) {
    return { level: 'off', fill: 0, text: t('app.status.noMeasurement') };
  }
  const status = verdictStatus(verdict);
  if (peak === null) {
    return { ...status, text: t(`level.verdicts.${verdict}`) };
  }
  const text = t('app.status.peak', {
    value: formatDecimal(peak, 0),
    verdict: t(`level.short.${verdict}`),
  });
  return { ...status, text };
}
