import { describe, expect, it } from 'vitest';

import { adjustStatus, notesStatus } from './tab-status';

describe('notesStatus', () => {
  it('is empty without notes', () => {
    expect(notesStatus(0)).toEqual({ level: 'off', fill: 0, text: 'Noch keine Notiz' });
  });

  it('fills one bar per note up to the full scale and names the count', () => {
    expect(notesStatus(2)).toEqual({ level: 'ok', fill: 2, text: 'Gespeichert: 2' });
    expect(notesStatus(9)).toEqual({ level: 'ok', fill: 4, text: 'Gespeichert: 9' });
  });
});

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
