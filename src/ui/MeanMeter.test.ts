// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { SPEECH_TARGET } from '../level/verdict';

import MeanMeter from './MeanMeter.vue';

const meter = (mean: number | null) =>
  mount(MeanMeter, { props: { mean, range: SPEECH_TARGET.mean } });

describe('MeanMeter', () => {
  it('shows the mean with its value, green inside its range', () => {
    const wrapper = meter(-19.2);
    expect(wrapper.get('[data-testid="mean-value"]').text()).toBe('−19,2 dBFS');
    const fill = wrapper.get('[data-testid="mean-fill"]');
    expect(fill.attributes('style')).toContain('width: 68%');
    expect(fill.classes()).toContain('bg-[#4f8f5b]');
  });

  it('is gray below its range, yellow above it and empty without speech', () => {
    expect(meter(-30).get('[data-testid="mean-fill"]').classes()).toContain('bg-zinc-500');
    expect(meter(-10).get('[data-testid="mean-fill"]').classes()).toContain('bg-[#c9962a]');
    const silent = meter(null);
    expect(silent.find('[data-testid="mean-fill"]').exists()).toBe(false);
    expect(silent.get('[data-testid="mean-value"]').text()).toBe('–');
  });
});
