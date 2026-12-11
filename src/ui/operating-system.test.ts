import { describe, expect, it } from 'vitest';

import { detectSystem } from './operating-system';

describe('detectSystem', () => {
  it('reads the system from the user agent of the browser', () => {
    expect(
      detectSystem('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0'),
    ).toBe('windows');
    expect(
      detectSystem('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/158'),
    ).toBe('macos');
    expect(
      detectSystem('Mozilla/5.0 (X11; Linux x86_64; rv:159.0) Gecko/20100101 Firefox/159'),
    ).toBe('linux');
  });

  it('takes Windows where the agent names none of the three', () => {
    expect(detectSystem('')).toBe('windows');
  });
});
