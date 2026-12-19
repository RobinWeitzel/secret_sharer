import { decompress } from './compression';
import { pbkdf2 } from './crypto';
import { base64ToBytes, bytesToText, type Bytes } from './encoding';

export const LEGACY_VERSION = 1;

const IV_LENGTH = 12;
const ITERATIONS = 100_000;

export async function openLegacy(sealed: Bytes, baseKey: Bytes, code: string): Promise<string> {
  const bits = await pbkdf2(code, baseKey, ITERATIONS, 'SHA-256', 256);
  const key = await crypto.subtle.importKey('raw', bits, 'AES-GCM', false, ['decrypt']);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: sealed.subarray(0, IV_LENGTH) },
    key,
    sealed.subarray(IV_LENGTH)
  );
  const compressed = base64ToBytes(bytesToText(new Uint8Array(plaintext)));
  return bytesToText(await decompress(compressed, 'gzip'));
}
