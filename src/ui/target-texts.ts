import { t } from '../lang';
import { formatDecimal } from '../lang/format';
import type { TargetRange } from '../level/verdict';

const whole = (level: number): string => formatDecimal(level, 0);

// The ends of the target range for a sentence, in whole dB with the real minus sign.
export function targetValues(target: TargetRange): Record<string, string> {
  return {
    peakFrom: whole(target.peak.from),
    peakTo: whole(target.peak.to),
    meanFrom: whole(target.mean.from),
    meanTo: whole(target.mean.to),
  };
}

// The line of the section "Target range": the range of the peaks, which the verdict judges.
export function targetSummary(target: TargetRange): string {
  return t('level.target.summary', { from: whole(target.peak.from), to: whole(target.peak.to) });
}
