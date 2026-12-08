// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { SPEECH_TARGET } from '../level/verdict';
import type { Verdict } from '../level/verdict';

import LevelMeter from './LevelMeter.vue';

function meter(current: number, peak: number | null, verdict: Verdict) {
  return mount(LevelMeter, { props: { current, peak, target: SPEECH_TARGET, verdict } });
}

describe('LevelMeter', () => {
  it('shows the level as a bar, the peak as a line and the target range between −12 and −6', () => {
    const wrapper = meter(-15, -8.4, 'inTarget');
    expect(wrapper.get('[data-testid="level-fill"]').attributes('style')).toContain('width: 75%');
    expect(wrapper.get('[data-testid="level-peak"]').attributes('style')).toContain('left: 86%');
    expect(wrapper.text()).toContain('Zielbereich');
    expect(wrapper.text()).toContain('−48');
    expect(wrapper.text()).toContain('0 dBFS');
  });

  it('tells a screen reader the level and the verdict', () => {
    const track = meter(-2.6, -2.6, 'tooHigh').get('[role="meter"]');
    expect(track.attributes('aria-label')).toBe('Spitzenpegel');
    expect(track.attributes('aria-valuenow')).toBe('-2.6');
    expect(track.attributes('aria-valuetext')).toBe('−2,6 dBFS, Pegel zu hoch');
  });

  it('keeps silence at the floor of the scale and has no line without speech', () => {
    const wrapper = meter(-Infinity, null, 'noSignal');
    expect(wrapper.get('[role="meter"]').attributes('aria-valuenow')).toBe('-60');
    expect(wrapper.get('[data-testid="level-fill"]').attributes('style')).toContain('width: 0%');
    expect(wrapper.find('[data-testid="level-peak"]').exists()).toBe(false);
  });

  it('repeats the verdict in the color of the bar', () => {
    const fill = (verdict: Verdict) =>
      meter(-10, -10, verdict).get('[data-testid="level-fill"]').classes();
    expect(fill('inTarget')).toContain('bg-[#4f8f5b]');
    expect(fill('tooHigh')).toContain('bg-[#c9962a]');
    expect(fill('clipping')).toContain('bg-[#b2402f]');
    expect(fill('tooLow')).toContain('bg-zinc-500');
  });
});
