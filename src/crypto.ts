import { concatBytes, textToBytes, type Bytes } from './encoding';

export type HashName = 'SHA-256' | 'SHA-512';

export interface FormatParameters {
  version: number;
  hash: HashName;
  iterations: number;
  stretchedCodeBits: number;
  info: string;
}

const FORMATS: FormatParameters[] = [
  { version: 2, hash: 'SHA-256', iterations: 600_000, stretchedCodeBits: 256, info: 'secret-sharer/v2' },
  { version: 3, hash: 'SHA-512', iterations: 600_000, stretchedCodeBits: 512, info: 'secret-sharer/v3' },
];

export const CURRENT_FORMAT = FORMATS[FORMATS.length - 1];
export const BASE_KEY_LENGTH = 32;
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12;
export const TAG_LENGTH = 16;

const HEADER_LENGTH = 1 + SALT_LENGTH;

export const randomBytes = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length));

export const findFormat = (version: number): FormatParameters | undefined =>
  FORMATS.find((format) => format.version === version);

export async function pbkdf2(code: string, salt: Bytes, iterations: number, hash: HashName, bits: number): Promise<ArrayBuffer> {
  const password = await crypto.subtle.importKey('raw', textToBytes(code), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash }, password, bits);
}

async function deriveKey(format: FormatParameters, baseKey: Bytes, code: string, salt: Bytes): Promise<CryptoKey> {
  const stretchedCode = await pbkdf2(code, salt, format.iterations, format.hash, format.stretchedCodeBits);
  const keyMaterial = await crypto.subtle.importKey('raw', baseKey, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: format.hash, salt: stretchedCode, info: textToBytes(format.info) },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function seal(plaintext: Bytes, baseKey: Bytes, code: string): Promise<Bytes> {
  const header = concatBytes(Uint8Array.of(CURRENT_FORMAT.version), randomBytes(SALT_LENGTH));
  const iv = randomBytes(IV_LENGTH);
  const key = await deriveKey(CURRENT_FORMAT, baseKey, code, header.subarray(1));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, plaintext);
  return concatBytes(header, iv, new Uint8Array(ciphertext));
}

export async function open(format: FormatParameters, sealed: Bytes, baseKey: Bytes, code: string): Promise<Bytes> {
  const header = sealed.subarray(0, HEADER_LENGTH);
  const iv = sealed.subarray(HEADER_LENGTH, HEADER_LENGTH + IV_LENGTH);
  const key = await deriveKey(format, baseKey, code, header.subarray(1));
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData: header },
    key,
    sealed.subarray(HEADER_LENGTH + IV_LENGTH)
  );
  return new Uint8Array(plaintext);
}

export const sealedLength = (plaintextLength: number): number =>
  HEADER_LENGTH + IV_LENGTH + plaintextLength + TAG_LENGTH;
