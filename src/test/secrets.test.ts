import { describe, expect, it } from 'vitest';
import { readHalvesFromLink } from '../links';
import { addsMissingHalf, decryptSecrets, encryptSecrets, isComplete, mergeHalves, type Halves } from '../secrets';
import { CURRENT_FORMAT } from '../crypto';
import { PRINTED_LEGACY_DOCUMENT, PRINTED_V2_DOCUMENT, PRINTED_V3_DOCUMENT } from './fixtures';

const SITE = 'https://robinweitzel.github.io/secret_sharer/decrypt.html';

function scan(...links: string[]): Halves {
  return mergeHalves(...links.map(readHalvesFromLink));
}

async function decryptScanned(halves: Halves, code: string): Promise<string> {
  if (!isComplete(halves)) throw new Error('Both halves are required');
  return decryptSecrets(halves, code);
}

describe('printed documents', () => {
  it('decrypts a document printed in format v3', async () => {
    const { data, key, code, plaintext } = PRINTED_V3_DOCUMENT;
    const halves = scan(`${SITE}#d=${data}`, `${SITE}#k=${key}`);
    await expect(decryptScanned(halves, code)).resolves.toBe(plaintext);
  });

  it('decrypts a document printed in format v2', async () => {
    const { data, key, code, plaintext } = PRINTED_V2_DOCUMENT;
    const halves = scan(`${SITE}#d=${data}`, `${SITE}#k=${key}`);
    await expect(decryptScanned(halves, code)).resolves.toBe(plaintext);
  });

  it('decrypts a document printed before format v2', async () => {
    const { data, key, code, plaintext } = PRINTED_LEGACY_DOCUMENT;
    const halves = scan(`${SITE}#data=${encodeURIComponent(data)}`, `${SITE}#key=${encodeURIComponent(key)}`);
    await expect(decryptScanned(halves, code)).resolves.toBe(plaintext);
  });

  it('decrypts regardless of which half was scanned first', async () => {
    const { data, key, code, plaintext } = PRINTED_V3_DOCUMENT;
    const halves = scan(`${SITE}#k=${key}`, `${SITE}#d=${data}`);
    await expect(decryptScanned(halves, code)).resolves.toBe(plaintext);
  });

  it('rejects a wrong security code', async () => {
    const { data, key, code } = PRINTED_V3_DOCUMENT;
    const halves = scan(`${SITE}#d=${data}`, `${SITE}#k=${key}`);
    await expect(decryptScanned(halves, code.toLowerCase())).rejects.toThrow();
  });
});

describe('encryptSecrets', () => {
  it('creates documents in format v3 with SHA-512 key derivation', async () => {
    const halves = await encryptSecrets('secret', 'Ab3$efgh');
    expect(halves.data[0]).toBe(3);
    expect(CURRENT_FORMAT).toMatchObject({ version: 3, hash: 'SHA-512' });
  });

  it('rejects documents in an unknown format version', async () => {
    const halves = await encryptSecrets('secret', 'Ab3$efgh');
    halves.data[0] = 9;
    await expect(decryptSecrets(halves, 'Ab3$efgh')).rejects.toThrow('Unsupported format version 9');
  });

  it('produces halves that decrypt to the original secrets', async () => {
    const secrets = 'Line 1\nÜmlaut ✓ 🔑\n' + 'x'.repeat(500);
    const halves = await encryptSecrets(secrets, 'Ab3$efgh');
    await expect(decryptSecrets(halves, 'Ab3$efgh')).resolves.toBe(secrets);
  });

  it('cannot decrypt with the key of a different document', async () => {
    const first = await encryptSecrets('first', 'Ab3$efgh');
    const second = await encryptSecrets('second', 'Ab3$efgh');
    await expect(decryptSecrets({ data: first.data, key: second.key }, 'Ab3$efgh')).rejects.toThrow();
  });
});

describe('combining halves', () => {
  const data = new Uint8Array([1]);
  const otherData = new Uint8Array([2]);
  const key = new Uint8Array([3]);

  it('keeps the latest value of each half', () => {
    expect(mergeHalves({ data, key }, { data: otherData })).toEqual({ data: otherData, key });
  });

  it('recognises whether a scan adds the missing half', () => {
    expect(addsMissingHalf({ data }, { key })).toBe(true);
    expect(addsMissingHalf({ data }, { data: otherData })).toBe(false);
    expect(addsMissingHalf({}, { data })).toBe(true);
  });
});
