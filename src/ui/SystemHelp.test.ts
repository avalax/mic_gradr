// @vitest-environment happy-dom
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SystemHelp from './SystemHelp.vue';

const agent = (value: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(value);
const path = (wrapper: ReturnType<typeof mount>) => wrapper.get('[data-testid="system-path"]');

describe('SystemHelp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the way to the control of the system the browser runs on, with a link on Windows', () => {
    agent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)');
    const wrapper = mount(SystemHelp, { props: { place: 'os' } });
    expect(wrapper.get('h3').text()).toBe('Wo der Regler des Betriebssystems liegt');
    expect(wrapper.get('[aria-checked="true"]').text()).toBe('Windows');
    expect(path(wrapper).text()).toContain('Einstellungen › System › Sound › Eingabe');
    expect(path(wrapper).get('a').attributes('href')).toBe('ms-settings:sound');
    expect(wrapper.find('[data-testid="device-help"]').exists()).toBe(false);
  });

  it('shows the way on another system once it is chosen', async () => {
    agent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
    const wrapper = mount(SystemHelp, { props: { place: 'os' } });
    expect(path(wrapper).text()).toContain('Systemeinstellungen › Ton › Eingabe');
    expect(path(wrapper).find('a').exists()).toBe(false);
    await wrapper.get('[data-option="linux"]').trigger('click');
    expect(path(wrapper).text()).toContain('Lautstärkeregelung des Desktops');
  });

  it('puts the knob first when the level is set on the device', () => {
    const wrapper = mount(SystemHelp, { props: { place: 'device' } });
    expect(wrapper.get('[data-testid="device-help"]').text()).toContain(
      'meist mit „Gain“ beschriftet',
    );
  });
});
