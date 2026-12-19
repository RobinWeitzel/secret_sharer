import { concatBytes, textToBytes, type Bytes } from './encoding';

export const FORMAT_VERSION = 2;
export const BASE_KEY_LENGTH = 32;
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12;
export const TAG_LENGTH = 16;
export const PBKDF2_ITERATIONS = 600_000;
export const HKDF_INFO = 'secret-sharer/v2';

const HEADER_LENGTH = 1 + SALT_LENGTH;

export const randomBytes = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length));

export async function pbkdf2(code: string, salt: Bytes, iterations: number): Promise<ArrayBuffer> {
  const password = await crypto.subtle.importKey('raw', textToBytes(code), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, password, 256);
}

async function deriveKey(baseKey: Bytes, code: string, salt: Bytes): Promise<CryptoKey> {
  const stretchedCode = await pbkdf2(code, salt, PBKDF2_ITERATIONS);
  const keyMaterial = await crypto.subtle.importKey('raw', baseKey, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: stretchedCode, info: textToBytes(HKDF_INFO) },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function seal(plaintext: Bytes, baseKey: Bytes, code: string): Promise<Bytes> {
  const header = concatBytes(Uint8Array.of(FORMAT_VERSION), randomBytes(SALT_LENGTH));
  const iv = randomBytes(IV_LENGTH);
  const key = await deriveKey(baseKey, code, header.subarray(1));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, plaintext);
  return concatBytes(header, iv, new Uint8Array(ciphertext));
}

export async function open(sealed: Bytes, baseKey: Bytes, code: string): Promise<Bytes> {
  const header = sealed.subarray(0, HEADER_LENGTH);
  const iv = sealed.subarray(HEADER_LENGTH, HEADER_LENGTH + IV_LENGTH);
  const key = await deriveKey(baseKey, code, header.subarray(1));
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: header },
    key,
    sealed.subarray(HEADER_LENGTH + IV_LENGTH)
  );
  return new Uint8Array(plaintext);
}

export const sealedLength = (plaintextLength: number): number =>
  HEADER_LENGTH + IV_LENGTH + plaintextLength + TAG_LENGTH;
