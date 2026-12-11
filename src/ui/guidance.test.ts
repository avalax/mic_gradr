import { describe, expect, it } from 'vitest';

import type { Readings } from '../level/meter';
import { SPEECH_TARGET } from '../level/verdict';
import type { Adjustment, Verdict } from '../level/verdict';

import { adviceOf, instructionOf } from './guidance';
import type { Measured } from './guidance';

const NONE: Adjustment = { direction: 'none', decibels: 0, atLeast: false };

// A measurement with the given verdict; the readings lie in the target range unless given.
function measured(
  verdict: Verdict,
  { change = NONE, ...readings }: Partial<Readings> & { change?: Adjustment } = {},
): Measured {
  return {
    verdict,
    readings: {
      current: -20,
      windowPeak: -8,
      speechPeak: -8,
      mean: -20,
      noiseFloor: -60,
      snr: 40,
      clips: 0,
      ...readings,
    },
    change,
    target: SPEECH_TARGET,
  };
}

const silence = { windowPeak: -Infinity, speechPeak: null, noiseFloor: null, snr: null };

describe('adviceOf', () => {
  it('names a silent microphone and a processed signal', () => {
    expect(adviceOf(measured('noSignal', silence))).toBe(
      'Das Mikrofon liefert Stille. Prüfe, ob es am Gerät oder im Betriebssystem stummgeschaltet ist.',
    );
    expect(adviceOf(measured('unreliable'))).toContain('entspricht nicht dem Eingang');
  });

  it('names how far the peaks lie outside the target range', () => {
    expect(adviceOf(measured('tooLow', { speechPeak: -23 }))).toBe(
      'Die Spitzen liegen 11,0 dB unter dem Zielbereich. Erhöhe die Eingangslautstärke oder verringere den Abstand zum Mikrofon.',
    );
    expect(adviceOf(measured('tooHigh', { speechPeak: -2.6 }))).toContain(
      'Die Spitzen liegen 3,4 dB über dem Zielbereich',
    );
  });

  it('counts the clippings of the window and names the least change', () => {
    const lower: Adjustment = { direction: 'lower', decibels: 6, atLeast: true };
    expect(adviceOf(measured('clipping', { clips: 3, change: lower }))).toBe(
      '3 Übersteuerungen in den letzten 10 s: Das Signal ist abgeschnitten. Verringere die Eingangslautstärke um mindestens 6 dB.',
    );
    expect(adviceOf(measured('clipping', { clips: 1, change: lower }))).toMatch(
      /^1 Übersteuerung in den letzten 10 s:/,
    );
  });

  it('names the noise floor when it is too high', () => {
    expect(adviceOf(measured('noiseTooHigh', { noiseFloor: -31.2, snr: 23 }))).toContain(
      'das Grundrauschen aber bei −31 dBFS',
    );
  });

  it('has nothing to say in the target range and without speech', () => {
    expect(adviceOf(measured('inTarget'))).toBeNull();
    expect(adviceOf(measured('noSpeech', { speechPeak: null }))).toBeNull();
  });
});

describe('instructionOf', () => {
  const lower: Adjustment = { direction: 'lower', decibels: 6, atLeast: false };
  const raise: Adjustment = { direction: 'raise', decibels: 14, atLeast: false };

  it('names the control of the operating system and opens its settings on Windows', () => {
    expect(instructionOf(measured('tooHigh', { change: lower }), false, 'os', 'windows')).toEqual({
      title: 'Regler im Betriebssystem senken',
      text: 'Um etwa 6 dB, bis die Spitzen im Zielbereich liegen. Sprich dabei weiter.',
      settingsLink: true,
    });
    expect(instructionOf(measured('tooLow', { change: raise }), false, 'os', 'macos')).toEqual({
      title: 'Regler im Betriebssystem erhöhen',
      text: 'Um etwa 14 dB, bis die Spitzen im Zielbereich liegen. Steht der Regler bereits auf 100, verringere den Abstand zum Mikrofon.',
      settingsLink: false,
    });
    expect(instructionOf(measured('noSignal', silence), false, 'os', 'windows')?.title).toBe(
      'Stummschaltung prüfen',
    );
  });

  it('names the knob on the device and leaves the operating system as it is', () => {
    const turnUp = instructionOf(measured('tooLow', { change: raise }), false, 'device', 'windows');
    expect(turnUp?.title).toBe('Regler am Gerät aufdrehen');
    expect(turnUp?.text).toContain(
      'Die Eingangslautstärke des Betriebssystems bleibt unverändert.',
    );
    expect(turnUp?.settingsLink).toBe(false);
    const clipped = instructionOf(
      measured('clipping', {
        clips: 3,
        change: { direction: 'lower', decibels: 6, atLeast: true },
      }),
      false,
      'device',
      'windows',
    );
    expect(clipped?.text).toBe(
      '3 Übersteuerungen in den letzten 10 s: Das Signal ist abgeschnitten, bevor es den Rechner erreicht. Der Regler des Betriebssystems behebt das nicht.',
    );
  });

  it('asks to keep speaking in the target range, until the level is adjusted', () => {
    expect(instructionOf(measured('inTarget'), false, 'os', 'windows')).toEqual({
      title: 'Keine Änderung erforderlich',
      text: 'Sprich weiter. Bleiben die Spitzen 10 s lang im Zielbereich, ist die Aussteuerung abgeschlossen.',
      settingsLink: false,
    });
    expect(
      instructionOf(measured('inTarget', { speechPeak: -8.4 }), true, 'os', 'windows'),
    ).toEqual({
      title: 'Aussteuerung abgeschlossen',
      text: 'Keine Änderung erforderlich. Reserve bis 0 dBFS: 8,4 dB.',
      settingsLink: false,
    });
  });

  it('leaves the stage to the advice where it cannot name a change of the control', () => {
    expect(instructionOf(measured('unreliable'), false, 'os', 'windows')).toBeNull();
    expect(instructionOf(measured('noiseTooHigh'), false, 'device', 'windows')).toBeNull();
  });
});
