import { describe, expect, it } from 'vitest';

import { sampleRecording } from '../test-support/profiles';

import { decodeWav, encodeWav } from './wav';

const text = (bytes: Uint8Array, offset: number): string =>
  String.fromCodePoint(...bytes.subarray(offset, offset + 4));

describe('WAV file', () => {
  it('writes one channel of 16-bit samples after a header every player reads', () => {
    const bytes = encodeWav(sampleRecording());
    expect(bytes).toHaveLength(44 + 160_000);
    expect([text(bytes, 0), text(bytes, 8), text(bytes, 12), text(bytes, 36)]).toEqual([
      'RIFF',
      'WAVE',
      'fmt ',
      'data',
    ]);
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(24, true)).toBe(8000);
    expect(view.getUint32(28, true)).toBe(16_000);
    expect(decodeWav(bytes)).toEqual(sampleRecording());
  });

  it('keeps samples beyond full scale at full scale', () => {
    const decoded = decodeWav(
      encodeWav({ sampleRate: 48_000, samples: Float32Array.from([2, -2, 0.5]) }),
    );
    expect([...(decoded?.samples ?? [])]).toEqual([1, -1, Math.fround(16_384 / 32_767)]);
  });

  it('reads nothing but what it writes', () => {
    const valid = (): Uint8Array<ArrayBuffer> =>
      encodeWav({ sampleRate: 48_000, samples: Float32Array.from([0.1, 0.2]) });
    // One byte of each entry of the header changed: the tags, the size of the format, integer
    // samples, one channel, a sample rate below and above the accepted ones, 16 bits, the length.
    const changes: [offset: number, value: number][] = [
      [0, 0x58],
      [8, 0x58],
      [12, 0x58],
      [16, 18],
      [20, 3],
      [22, 2],
      [25, 0],
      [26, 0x10],
      [34, 24],
      [36, 0x58],
      [40, 2],
    ];
    for (const [offset, value] of changes) {
      const bytes = valid();
      bytes[offset] = value;
      expect(decodeWav(bytes)).toBeNull();
    }
    const odd = new Uint8Array(49);
    odd.set(valid().subarray(0, 44));
    new DataView(odd.buffer).setUint32(40, 5, true);
    expect(decodeWav(odd)).toBeNull();
  });
});
