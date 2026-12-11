// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import { judgeRound } from '../level/round';
import type { Takes } from '../level/round';
import { SPEECH_TARGET } from '../level/verdict';
import { sampleTake, sampleTakes } from '../test-support/takes';

import { goalText, judgmentOf, livePlace, roundInstructionOf } from './round-view';

describe('livePlace', () => {
  it('places a level while it is measured, without speech below', () => {
    const range = { from: -12, to: -6 };
    expect(livePlace(null, 0, range)).toBe('below');
    expect(livePlace(-20, 0, range)).toBe('below');
    expect(livePlace(-9, 0, range)).toBe('inside');
    expect(livePlace(-2, 0, range)).toBe('above');
    expect(livePlace(-9, 1, range)).toBe('clipped');
  });
});

describe('goalText', () => {
  it('names the range, without a lower end where there is no noise floor', () => {
    expect(goalText({ from: -36, to: -12 })).toBe('Ziel −36 bis −12 dBFS');
    expect(goalText({ from: -Infinity, to: -12 })).toBe('Ziel bis −12 dBFS');
  });
});

describe('judgmentOf', () => {
  const quiet = { from: -36, to: -12 };
  const loud = { from: -6, to: -3 };

  it('judges each recording in the words of its loudness', () => {
    expect(judgmentOf('quiet', 'inside', quiet, -17)).toBe('Rauschabstand 39 dB');
    expect(judgmentOf('quiet', 'inside', { from: -Infinity, to: -12 }, -17)).toBe('im Ziel');
    expect(judgmentOf('quiet', 'below', quiet, -40)).toBe('zu nah am Rauschen');
    expect(judgmentOf('quiet', 'above', quiet, -10)).toBe('über −12 dBFS');
    expect(judgmentOf('usual', 'inside', SPEECH_TARGET.peak, -9)).toBe('im Zielbereich');
    expect(judgmentOf('usual', 'above', SPEECH_TARGET.peak, -2)).toBe('zu hoch');
    expect(judgmentOf('usual', 'below', SPEECH_TARGET.peak, -20)).toBe('zu niedrig');
    expect(judgmentOf('loud', 'inside', loud, -4.5)).toBe('im Ziel');
    expect(judgmentOf('loud', 'below', loud, -9)).toBe('unter −6 dBFS');
    expect(judgmentOf('loud', 'clipped', loud, 0)).toBe('übersteuert');
  });
});

describe('roundInstructionOf', () => {
  const instruction = (takes: Takes, place: 'os' | 'device' = 'os') =>
    roundInstructionOf(judgeRound(takes, SPEECH_TARGET), takes, place, 'windows');

  it('names the control, the direction and the amount, and opens the settings on Windows', () => {
    expect(instruction(sampleTakes(-17, -4, -1.2))).toEqual({
      title: 'Regler im Betriebssystem senken',
      text: 'Um etwa 5 dB. Normal liegt dann im Zielbereich, laut unter −3 dBFS. Nimm danach erneut auf.',
      settingsLink: true,
    });
    expect(instruction(sampleTakes(-31, -20, -14.5), 'device')).toEqual({
      title: 'Regler am Gerät aufdrehen',
      text:
        'Um etwa 11 dB, bis normal im Zielbereich liegt. Laut bleibt dann unter −3 dBFS. Nimm ' +
        'danach erneut auf. Die Eingangslautstärke des Betriebssystems bleibt unverändert.',
      settingsLink: false,
    });
  });

  it('counts the clippings of the round', () => {
    const one = { ...sampleTakes(-20, -9, 0), loud: sampleTake(0, { clips: 1 }) };
    expect(instruction(one)?.text).toBe(
      '1 Übersteuerung beim Aufnehmen: Das Signal ist abgeschnitten. Senke um mindestens 3 dB und nimm erneut auf.',
    );
    const two = { ...one, usual: sampleTake(-1, { clips: 1 }) };
    expect(instruction(two, 'device')).toMatchObject({
      title: 'Regler am Gerät deutlich zurückdrehen',
      text: expect.stringMatching(
        /^2 Übersteuerungen beim Aufnehmen: .* bleibt unverändert\.$/,
      ) as string,
    });
  });

  it('asks to read loud quieter where the limit leaves no room', () => {
    expect(instruction(sampleTakes(-31, -20, -3))).toEqual({
      title: 'Laut etwas leiser lesen',
      text: 'Normal und laut liegen zu weit auseinander, um beide in ihren Bereich zu bringen. Lies laut etwas leiser und nimm erneut auf.',
      settingsLink: false,
    });
  });

  it('names the noise and the recording to repeat', () => {
    const noisy = { ...sampleTakes(), quiet: sampleTake(-26, { noiseFloor: -40 }) };
    expect(instruction(noisy)).toMatchObject({
      title: 'Abstand zum Mikrofon verringern',
      text: expect.stringContaining('nur 14 dB über dem Grundrauschen (−40 dBFS)') as string,
    });
    expect(instruction(sampleTakes(-10, -9, -4.5))).toMatchObject({
      title: '„leise“ neu aufnehmen',
      text: 'Die leise Aufnahme liegt über −12 dBFS. Lies den Text leiser und nimm „leise“ neu auf.',
    });
    expect(instruction(sampleTakes(-20, -9, -8))?.text).toBe(
      'Die laute Aufnahme liegt unter −6 dBFS. Lies den Text lauter und nimm „laut“ neu auf.',
    );
  });

  it('leaves the completed adjustment to its own text', () => {
    expect(instruction(sampleTakes())).toBeNull();
  });
});
