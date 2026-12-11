import type { GainPlace } from '../adjust/adjust-store';
import { MIN_APART } from '../adjust/estimate';
import type { Estimate } from '../adjust/estimate';
import { t } from '../lang';
import { formatDecimal } from '../lang/format';
import { LOUD_LIMIT_DB, QUIET_ABOVE_NOISE_DB } from '../level/round';
import type { Loudness, Place, Range, RoundResult, Takes } from '../level/round';
import type { Adjustment } from '../level/verdict';

import type { OperatingSystem } from './operating-system';

// The colours of every range of the app: green inside, yellow above, gray below, red when clipped.
export const PLACE_FILL: Readonly<Record<Place, string>> = {
  inside: 'bg-[#4f8f5b]',
  above: 'bg-[#c9962a]',
  below: 'bg-zinc-500',
  clipped: 'bg-[#b2402f]',
};

const whole = (decibels: number): string => formatDecimal(decibels, 0);

export const loudnessName = (loudness: Loudness): string => t(`adjust.loudness.${loudness}.name`);
export const loudnessLow = (loudness: Loudness): string => t(`adjust.loudness.${loudness}.low`);

// Where a level lies against a range, while it is measured: without speech below it.
export function livePlace(peak: number | null, clips: number, range: Range): Place {
  if (clips > 0) {
    return 'clipped';
  }
  if (peak === null || peak < range.from) {
    return 'below';
  }
  return peak > range.to ? 'above' : 'inside';
}

// "Ziel −36 bis −12 dBFS"; without a noise floor the quiet range has no lower end.
export function goalText(range: Range): string {
  return Number.isFinite(range.from)
    ? t('adjust.tile.goal', { from: whole(range.from), to: whole(range.to) })
    : t('adjust.tile.goalTo', { to: whole(range.to) });
}

// The judgment of one recording of the result, in the words of its loudness.
export function judgmentOf(loudness: Loudness, place: Place, range: Range, peak: number): string {
  if (place === 'clipped') {
    return t('adjust.result.judgment.clipped');
  }
  if (loudness === 'usual') {
    const key = ({ inside: 'usualInside', above: 'usualAbove', below: 'usualBelow' } as const)[
      place
    ];
    return t(`adjust.result.judgment.${key}`);
  }
  if (place === 'above') {
    return t('adjust.result.judgment.above', { value: whole(range.to) });
  }
  if (place === 'below') {
    return loudness === 'quiet'
      ? t('adjust.result.judgment.nearNoise')
      : t('adjust.result.judgment.below', { value: whole(range.from) });
  }
  // Inside: the quiet recording names its distance from the noise, where there is a noise floor.
  return loudness === 'quiet' && Number.isFinite(range.from)
    ? t('adjust.result.judgment.snr', { value: whole(peak - range.from + QUIET_ABOVE_NOISE_DB) })
    : t('adjust.result.judgment.inside');
}

export interface RoundInstruction {
  title: string;
  text: string;
  // The instruction names the control of the operating system, and the system can open its settings.
  settingsLink: boolean;
}

function clipsText(count: number): string {
  return count === 1 ? t('adjust.result.clips.one') : t('adjust.result.clips.other', { count });
}

// The change at the control in words: with the position the estimate leads to, or with the two
// positions too close for an estimate.
function changeText(change: Adjustment, estimate: Estimate | null): string {
  const limit = whole(LOUD_LIMIT_DB);
  const value = change.decibels;
  if (estimate === null) {
    return t(`adjust.result.instruction.${change.direction as 'lower' | 'raise'}`, {
      value,
      limit,
    });
  }
  if (estimate.kind === 'tooClose') {
    const { position, other } = estimate;
    return t('adjust.result.instruction.tooClose', { value, position, other, apart: MIN_APART });
  }
  const key = change.direction === 'raise' ? 'raiseTo' : 'lowerTo';
  return t(`adjust.result.instruction.${key}`, { value, limit, position: estimate.estimate });
}

// What to do after a round, in the words of the place of the control. The completed adjustment has
// a text of its own with its links, which the result view writes.
export function roundInstructionOf(
  result: RoundResult,
  takes: Takes,
  place: GainPlace,
  system: OperatingSystem,
  estimate: Estimate | null,
): RoundInstruction | null {
  const { verdict, change, ranges, retake } = result;
  const settingsLink = place === 'os' && system === 'windows';
  const note = place === 'device' ? ` ${t('adjust.result.instruction.deviceNote')}` : '';
  if (verdict === 'clipping') {
    const clips = takes.quiet.clips + takes.usual.clips + takes.loud.clips;
    return {
      title: t(`adjust.result.instruction.${place}.clipping`),
      text:
        t('adjust.result.instruction.clipping', {
          clips: clipsText(clips),
          value: change.decibels,
        }) + note,
      settingsLink,
    };
  }
  if (verdict === 'tooHigh' || verdict === 'tooLow') {
    if (change.direction === 'none') {
      return {
        title: t('adjust.result.instruction.spreadTitle'),
        text: t('adjust.result.instruction.spread'),
        settingsLink: false,
      };
    }
    return {
      title: t(`adjust.result.instruction.${place}.${change.direction}`),
      text: changeText(change, estimate) + note,
      settingsLink,
    };
  }
  if (verdict === 'noiseTooHigh') {
    const noise = ranges.quiet.from - QUIET_ABOVE_NOISE_DB;
    return {
      title: t('adjust.result.instruction.noiseTitle'),
      text: t('adjust.result.instruction.noise', {
        value: whole(takes.quiet.peak - noise),
        noise: whole(noise),
      }),
      settingsLink: false,
    };
  }
  if (retake !== null) {
    const loudness = loudnessLow(retake);
    return {
      title: t('adjust.result.instruction.retakeTitle', { loudness }),
      text:
        retake === 'quiet'
          ? t('adjust.result.instruction.retakeQuiet', { value: whole(ranges.quiet.to) })
          : t('adjust.result.instruction.retakeLoud', { value: whole(ranges.loud.from) }),
      settingsLink: false,
    };
  }
  return null;
}
