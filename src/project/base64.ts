// Bytes as Base64 text and back, as cam_gradr writes the binary parts of its project file: the sound
// recording stays plain JSON text.
export type Bytes = Uint8Array<ArrayBuffer>;

const CHUNK = 0x80_00;

export function toBase64(bytes: Bytes): string {
  let text = '';
  for (let offset = 0; offset < bytes.length; offset += CHUNK) {
    const part = bytes.subarray(offset, offset + CHUNK);
    text += String.fromCodePoint(...part);
  }
  return btoa(text);
}

// Throws on text that is not Base64.
export function fromBase64(text: string): Bytes {
  const binary = atob(text);
  // eslint-disable-next-line unicorn/prefer-code-point -- atob gives one byte per character, which charCodeAt reads; codePointAt would add an undefined case that cannot occur
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
