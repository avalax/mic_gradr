// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { SPEECH_TARGET } from '../level/verdict';

import LevelHistory from './LevelHistory.vue';

const history = (peaks: readonly number[]) =>
  mount(LevelHistory, { props: { history: peaks, range: SPEECH_TARGET.peak } });

describe('LevelHistory', () => {
  it('draws the peaks from left to right, 0 dBFS at the top and silence at the bottom', () => {
    const wrapper = history([-Infinity, -30, 0, 6]);
    expect(wrapper.get('polyline').attributes('points')).toBe('0,80 200,40 400,0 600,0');
    expect(wrapper.get('svg').attributes('aria-label')).toBe(
      'Verlauf des Spitzenpegels der letzten 10 Sekunden',
    );
  });

  it('marks the target range of the peaks as a band', () => {
    const band = history([-20, -20]).get('rect');
    expect(band.attributes('y')).toBe('8');
    expect(band.attributes('height')).toBe('8');
  });

  it('draws a single point at the left edge', () => {
    expect(history([-30]).get('polyline').attributes('points')).toBe('0,40');
  });
});
