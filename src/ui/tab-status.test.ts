import { describe, expect, it } from 'vitest';

import { adjustStatus, levelStatus } from './tab-status';

describe('adjustStatus', () => {
  it('names a measurement that is not running', () => {
    expect(adjustStatus(null)).toEqual({ level: 'off', fill: 0, text: 'Keine Messung' });
  });

  it('names the verdict and rates it on the mini scale', () => {
    expect(adjustStatus('inTarget')).toEqual({
      level: 'ok',
      fill: 4,
      text: 'Pegel im Zielbereich',
    });
    expect(adjustStatus('tooHigh')).toEqual({ level: 'warn', fill: 2, text: 'Pegel zu hoch' });
    expect(adjustStatus('clipping')).toEqual({ level: 'bad', fill: 1, text: 'Übersteuerung' });
    expect(adjustStatus('noSpeech')).toEqual({ level: 'off', fill: 0, text: 'Keine Sprache' });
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
