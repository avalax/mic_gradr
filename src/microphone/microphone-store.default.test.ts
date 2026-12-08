import { createPinia, setActivePinia } from 'pinia';
import { describe, expect, it } from 'vitest';

import { useMicrophoneStore } from './microphone-store';

// Without swapped parts the store uses the microphone of the browser. Here, outside a browser,
// there is none: the start ends with "unsupported".
describe('useMicrophoneStore with the parts of the browser', () => {
  it('reports a browser without access to a microphone', async () => {
    setActivePinia(createPinia());
    const store = useMicrophoneStore();
    await store.start();
    expect(store.errorCode).toBe('unsupported');
  });
});
