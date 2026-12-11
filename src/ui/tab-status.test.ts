import { describe, expect, it } from 'vitest';

import type { Adjustment } from '../level/verdict';

import { adjustStatus, levelStatus } from './tab-status';

const NONE: Adjustment = { direction: 'none', decibels: 0, atLeast: false };

describe('adjustStatus', () => {
  it('names a measurement that is not running', () => {
    expect(adjustStatus(null, NONE, false)).toEqual({
      level: 'off',
      fill: 0,
      text: 'Keine Messung',
    });
  });

  it('names the change at the control, and rates the verdict on the mini scale', () => {
    expect(
      adjustStatus('tooHigh', { direction: 'lower', decibels: 6, atLeast: false }, false),
    ).toEqual({ level: 'warn', fill: 2, text: 'Regler um etwa 6 dB senken' });
    expect(
      adjustStatus('tooLow', { direction: 'raise', decibels: 14, atLeast: false }, false).text,
    ).toBe('Regler um etwa 14 dB erhöhen');
    expect(
      adjustStatus('clipping', { direction: 'lower', decibels: 6, atLeast: true }, false),
    ).toEqual({ level: 'bad', fill: 1, text: 'Regler um mindestens 6 dB senken' });
  });

  it('names the verdict where nothing is to change at the control', () => {
    expect(adjustStatus('inTarget', NONE, false)).toEqual({
      level: 'ok',
      fill: 4,
      text: 'Pegel im Zielbereich',
    });
    expect(adjustStatus('noSpeech', NONE, false)).toEqual({
      level: 'off',
      fill: 0,
      text: 'Keine Sprache',
    });
  });

  it('names an adjusted level', () => {
    expect(adjustStatus('inTarget', NONE, true)).toEqual({
      level: 'ok',
      fill: 4,
      text: 'Aussteuerung abgeschlossen',
    });
  });
});

describe('levelStatus', () => {
  it('names the peak in whole dBFS and the verdict in short', () => {
    expect(levelStatus('inTarget', -8.4)).toEqual({
      level: 'ok',
      fill: 4,
      text: 'Spitze −8 dBFS · im Zielbereich',
    });
    expect(levelStatus('tooHigh', -2.6).text).toBe('Spitze −3 dBFS · zu hoch');
  });

  it('names the state without a measurement or without speech', () => {
    expect(levelStatus(null, null).text).toBe('Keine Messung');
    expect(levelStatus('noSpeech', null).text).toBe('Keine Sprache');
  });
});
