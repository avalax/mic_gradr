// What went wrong with the microphone: the key of its text in the language files
// (microphone.errors), which is translated when shown, so that it follows a language switch.
export type MicrophoneErrorCode =
  'unsupported' | 'permissionDenied' | 'notFound' | 'inUse' | 'disconnected' | 'unknown';

export class MicrophoneError extends Error {
  readonly code: MicrophoneErrorCode;

  constructor(code: MicrophoneErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = 'MicrophoneError';
    this.code = code;
  }
}

const NAME_TO_CODE: Readonly<Record<string, MicrophoneErrorCode>> = {
  NotAllowedError: 'permissionDenied',
  SecurityError: 'permissionDenied',
  NotFoundError: 'notFound',
  OverconstrainedError: 'notFound',
  NotReadableError: 'inUse',
  AbortError: 'inUse',
};

export function toMicrophoneError(error: unknown): MicrophoneError {
  if (error instanceof MicrophoneError) {
    return error;
  }
  const name = error instanceof Error ? error.name : '';
  return new MicrophoneError(NAME_TO_CODE[name] ?? 'unknown', { cause: error });
}
