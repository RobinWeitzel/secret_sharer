import { BASE_KEY_LENGTH, IV_LENGTH, TAG_LENGTH } from './crypto';
import { base64ToBytes, bytesToBase64Url, concatBytes, type Bytes } from './encoding';
import { LEGACY_VERSION } from './legacyCrypto';
import type { Halves } from './secrets';

type HalfType = keyof Halves;

const PARAMETERS: Record<HalfType, string> = { data: 'd', key: 'k' };
const LEGACY_PARAMETERS: Record<HalfType, string> = { data: 'data', key: 'key' };
const MIN_DATA_LENGTH = 1 + IV_LENGTH + TAG_LENGTH;

export class InvalidLinkError extends Error {}

export const websiteURL = (): string => new URL('./', window.location.href).href;

export function buildHalfURL(type: HalfType, bytes: Bytes): string {
  const url = new URL('decrypt.html', window.location.href);
  url.hash = `${PARAMETERS[type]}=${bytesToBase64Url(bytes)}`;
  return url.href;
}

function parseFragment(fragment: string): Halves {
  const parameters = new URLSearchParams(fragment.replace(/^#/, ''));
  const read = (name: string) => {
    const value = parameters.get(name);
    return value ? base64ToBytes(value) : undefined;
  };
  const legacyData = read(LEGACY_PARAMETERS.data);
  return {
    data: read(PARAMETERS.data) ?? (legacyData && concatBytes(Uint8Array.of(LEGACY_VERSION), legacyData)),
    key: read(PARAMETERS.key) ?? read(LEGACY_PARAMETERS.key),
  };
}

function validate(halves: Halves): Halves {
  const validData = !halves.data || halves.data.length >= MIN_DATA_LENGTH;
  const validKey = !halves.key || halves.key.length === BASE_KEY_LENGTH;
  if (!validData || !validKey) throw new InvalidLinkError('The scanned link is incomplete');
  return halves;
}

export function readHalvesFromLink(link: string): Halves {
  try {
    return validate(parseFragment(new URL(link).hash));
  } catch (error) {
    throw new InvalidLinkError('The scanned link could not be read', { cause: error });
  }
}

export function takeHalvesFromLocation(): Halves {
  try {
    return readHalvesFromLink(window.location.href);
  } finally {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
