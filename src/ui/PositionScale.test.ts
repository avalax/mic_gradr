// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import PositionScale from './PositionScale.vue';

describe('PositionScale', () => {
  const ticks = (wrapper: ReturnType<typeof mount>) =>
    wrapper.findAll('[data-testid="position-tick"]').map((tick) => tick.text());

  it('shows the entered position, the estimate and the positions of the target range', () => {
    const wrapper = mount(PositionScale, {
      props: { estimate: { kind: 'estimate', position: 80, estimate: 47, from: 27, to: 67 } },
    });
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      'Regler von 0 bis 100, eingetragene Stellung 80, Richtwert 47, Zielbereich bei Stellung 27 bis 67',
    );
    expect(wrapper.get('[data-testid="estimate-mark"]').text()).toBe('Richtwert 47');
    expect(wrapper.get('[data-testid="estimate-zone"]').attributes('style')).toBe(
      'left: 27%; width: 40%;',
    );
    expect(ticks(wrapper)).toEqual(['0', '80', '100']);
  });

  it('shows only the entered position where the positions lie too close, without crowding an end', () => {
    const wrapper = mount(PositionScale, {
      props: { estimate: { kind: 'tooClose', position: 95, other: 100 } },
    });
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe(
      'Regler von 0 bis 100, eingetragene Stellung 95',
    );
    expect(wrapper.find('[data-testid="estimate-mark"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="estimate-zone"]').exists()).toBe(false);
    expect(ticks(wrapper)).toEqual(['0', '100']);
  });
});
