import { describe, expect, it } from 'vitest';

import { judgeRound } from '../level/round';
import { SPEECH_TARGET } from '../level/verdict';
import { sampleTake, sampleTakes } from '../test-support/takes';

import { adjustStatus, levelStatus } from './tab-status';

const live = { live: true, round: 2, recording: false };

describe('adjustStatus', () => {
  it('names a measurement that is not running', () => {
    expect(adjustStatus({ ...live, live: false, result: null })).toEqual({
      level: 'off',
      fill: 0,
      text: 'Keine Messung',
    });
  });

  it('names the round while it records', () => {
    expect(adjustStatus({ ...live, result: null })).toEqual({
      level: 'off',
      fill: 0,
      text: 'Runde 2 · Aufnahme',
    });
    expect(adjustStatus({ ...live, recording: true, result: null }).text).toBe(
      'Runde 2 · Aufnahme läuft',
    );
  });

  it('names the change at the control after a round, and rates it on the mini scale', () => {
    const status = (quiet: number, usual: number, loud: number) =>
      adjustStatus({ ...live, result: judgeRound(sampleTakes(quiet, usual, loud), SPEECH_TARGET) });
    expect(status(-17, -4, -1.2)).toEqual({
      level: 'warn',
      fill: 2,
      text: 'Regler um etwa 5 dB senken',
    });
    expect(status(-31, -20, -14.5).text).toBe('Regler um etwa 11 dB erhöhen');
    const clipped = { ...sampleTakes(-14, -1, 0), loud: sampleTake(0, { clips: 2 }) };
    expect(adjustStatus({ ...live, result: judgeRound(clipped, SPEECH_TARGET) })).toEqual({
      level: 'bad',
      fill: 1,
      text: 'Regler um mindestens 8 dB senken',
    });
  });

  it('names the verdict where nothing is to change, and the adjusted level', () => {
    const status = (quiet: number) =>
      adjustStatus({ ...live, result: judgeRound(sampleTakes(quiet), SPEECH_TARGET) });
    expect(status(-10)).toEqual({ level: 'warn', fill: 2, text: 'Aufnahme wiederholen' });
    expect(status(-20)).toEqual({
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
