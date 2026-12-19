import { compress, decompress } from './compression';
import { BASE_KEY_LENGTH, findFormat, open, randomBytes, seal, sealedLength } from './crypto';
import { bytesToText, textToBytes, type Bytes } from './encoding';
import { LEGACY_VERSION, openLegacy } from './legacyCrypto';

export interface Halves {
  data?: Bytes;
  key?: Bytes;
}

export type CompleteHalves = Required<Halves>;

export const hasAnyHalf = ({ data, key }: Halves): boolean => Boolean(data || key);

export const addsMissingHalf = (current: Halves, received: Halves): boolean =>
  Boolean((received.data && !current.data) || (received.key && !current.key));

export const isComplete = (halves: Halves): halves is CompleteHalves => !!halves.data && !!halves.key;

export async function encryptSecrets(secrets: string, code: string): Promise<CompleteHalves> {
  const key = randomBytes(BASE_KEY_LENGTH);
  const data = await seal(await compress(textToBytes(secrets)), key, code);
  return { data, key };
}

export async function decryptSecrets({ data, key }: CompleteHalves, code: string): Promise<string> {
  const version = data[0];
  if (version === LEGACY_VERSION) return openLegacy(data.subarray(1), key, code);
  const format = findFormat(version);
  if (!format) throw new Error(`Unsupported format version ${version}`);
  return bytesToText(await decompress(await open(format, data, key, code)));
}

export async function encryptedDataLength(secrets: string): Promise<number> {
  const compressed = await compress(textToBytes(secrets));
  return sealedLength(compressed.length);
}

export function mergeHalves(...sources: Halves[]): Halves {
  return sources.reduce<Halves>((merged, source) => ({
    data: source.data ?? merged.data,
    key: source.key ?? merged.key,
  }), {});
}
