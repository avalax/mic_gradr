import type { GainPlace } from '../adjust/adjust-store';
import { t } from '../lang';
import { formatDecimal } from '../lang/format';
import { WINDOW_SECONDS } from '../level/meter';
import type { Readings } from '../level/meter';
import { distanceTo } from '../level/verdict';
import type { Adjustment, TargetRange, Verdict } from '../level/verdict';
import { ADJUSTED_AFTER_SECONDS } from '../microphone/microphone-store';

import type { OperatingSystem } from './operating-system';

// What the measurement says beyond the verdict, as the stage shows it under the meter.
export interface Measured {
  verdict: Verdict;
  readings: Readings;
  change: Adjustment;
  target: TargetRange;
}

// "3 clippings in the last 10 s".
function clipsText(count: number): string {
  return count === 1
    ? t('level.clipsInWindow.one', { seconds: WINDOW_SECONDS })
    : t('level.clipsInWindow.other', { count, seconds: WINDOW_SECONDS });
}

// The hint under the meter: what is wrong and what to change, without naming a control. None where
// nothing is to change, or where there is no speech yet to judge.
export function adviceOf({ verdict, readings, change, target }: Measured): string | null {
  const { speechPeak, noiseFloor, clips } = readings;
  const outside = speechPeak === null ? 0 : Math.abs(distanceTo(speechPeak, target.peak));
  const noise = noiseFloor === null ? '' : formatDecimal(noiseFloor, 0);
  switch (verdict) {
    case 'noSignal':
    case 'unreliable': {
      return t(`level.advice.${verdict}`);
    }
    case 'tooLow':
    case 'tooHigh': {
      return t(`level.advice.${verdict}`, { value: formatDecimal(outside) });
    }
    case 'clipping': {
      return t('level.advice.clipping', { clips: clipsText(clips), value: change.decibels });
    }
    case 'noiseTooHigh': {
      return t('level.advice.noiseTooHigh', { value: noise });
    }
    default: {
      return null;
    }
  }
}

export interface Instruction {
  title: string;
  text: string;
  // The instruction names the control of the operating system, and the system can open its settings.
  settingsLink: boolean;
}

// The instruction of the tab "Adjust level": which control to change, in which direction and by
// about how much, in the words of the place where the level is set. Where it has nothing to say about
// the control (no speech, a processed signal, too much noise), the stage shows the advice instead.
export function instructionOf(
  { verdict, readings, change }: Measured,
  adjusted: boolean,
  place: GainPlace,
  system: OperatingSystem,
): Instruction | null {
  const settingsLink = place === 'os' && system === 'windows';
  const { speechPeak, clips } = readings;
  const headroom = speechPeak === null ? '' : formatDecimal(-speechPeak);
  switch (verdict) {
    case 'noSignal':
    case 'tooLow':
    case 'tooHigh':
    case 'clipping': {
      const values = { value: change.decibels, clips: clipsText(clips) };
      return {
        title: t(`adjust.instruction.${place}.${verdict}.title`),
        text: t(`adjust.instruction.${place}.${verdict}.text`, values),
        settingsLink,
      };
    }
    case 'inTarget': {
      const state = adjusted ? 'adjusted' : 'holding';
      return {
        title: t(`adjust.instruction.${state}.title`),
        text: t(`adjust.instruction.${state}.text`, {
          value: headroom,
          seconds: ADJUSTED_AFTER_SECONDS,
        }),
        settingsLink: false,
      };
    }
    default: {
      return null;
    }
  }
}
