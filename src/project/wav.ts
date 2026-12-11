import type { Recording } from '../level/sample-tail';

import type { Bytes } from './base64';

// The sound recording as a WAV file: one channel, 16 bits per sample, the header of 44 bytes that
// every player reads. Reading takes only what writing gives.
const HEADER = 44;
const BYTES_PER_SAMPLE = 2;
const FULL_SCALE = 0x7f_ff;
// The sample rates a reading accepts, as wide as audio interfaces go.
const MIN_RATE = 8000;
const MAX_RATE = 384_000;

export function encodeWav({ sampleRate, samples }: Recording): Bytes {
  const length = samples.length * BYTES_PER_SAMPLE;
  const bytes = new Uint8Array(HEADER + length);
  const view = new DataView(bytes.buffer);
  const write = (offset: number, tag: string): void => {
    bytes.set(new TextEncoder().encode(tag), offset);
  };
  write(0, 'RIFF');
  view.setUint32(4, HEADER - 8 + length, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  // Integer samples (format 1), one channel.
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, length, true);
  for (const [index, sample] of samples.entries()) {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(HEADER + index * BYTES_PER_SAMPLE, Math.round(clamped * FULL_SCALE), true);
  }
  return bytes;
}

// The recording of a WAV file as `encodeWav` writes it; null for anything else.
export function decodeWav(bytes: Bytes): Recording | null {
  if (bytes.length <= HEADER) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number): string =>
    String.fromCodePoint(...bytes.subarray(offset, offset + 4));
  const length = bytes.length - HEADER;
  const sampleRate = view.getUint32(24, true);
  const valid = [
    tag(0) === 'RIFF',
    tag(8) === 'WAVE',
    tag(12) === 'fmt ',
    view.getUint32(16, true) === 16,
    view.getUint16(20, true) === 1,
    view.getUint16(22, true) === 1,
    sampleRate >= MIN_RATE && sampleRate <= MAX_RATE,
    view.getUint16(34, true) === 16,
    tag(36) === 'data',
    view.getUint32(40, true) === length && length % BYTES_PER_SAMPLE === 0,
  ];
  if (valid.includes(false)) {
    return null;
  }
  const samples = new Float32Array(length / BYTES_PER_SAMPLE);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = view.getInt16(HEADER + index * BYTES_PER_SAMPLE, true) / FULL_SCALE;
  }
  return { sampleRate, samples };
}
