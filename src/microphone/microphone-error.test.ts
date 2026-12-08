import { describe, expect, it } from 'vitest';

import { MicrophoneError, toMicrophoneError } from './microphone-error';

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('toMicrophoneError', () => {
  it('names the errors of the browser by what they mean for the user', () => {
    expect(toMicrophoneError(named('NotAllowedError')).code).toBe('permissionDenied');
    expect(toMicrophoneError(named('SecurityError')).code).toBe('permissionDenied');
    expect(toMicrophoneError(named('NotFoundError')).code).toBe('notFound');
    expect(toMicrophoneError(named('OverconstrainedError')).code).toBe('notFound');
    expect(toMicrophoneError(named('NotReadableError')).code).toBe('inUse');
    expect(toMicrophoneError(named('AbortError')).code).toBe('inUse');
  });

  it('keeps its own errors and calls everything else unknown, keeping the cause', () => {
    const own = new MicrophoneError('unsupported');
    expect(toMicrophoneError(own)).toBe(own);
    const other = new Error('strange');
    expect(toMicrophoneError(other).code).toBe('unknown');
    expect(toMicrophoneError(other).cause).toBe(other);
    expect(toMicrophoneError('text').code).toBe('unknown');
  });
});
