export const SECURITY_CODE_LENGTH = 8;

const CHARACTER_GROUPS = [
  'ABCDEFGHJKLMNPQRSTUVWXYZ',
  'abcdefghijkmnpqrstuvwxyz',
  '23456789',
  '!@#$%&*?',
];
const ALPHABET = CHARACTER_GROUPS.join('');

function randomIndex(max: number): number {
  const unbiasedLimit = 256 - (256 % max);
  const byte = new Uint8Array(1);
  do {
    crypto.getRandomValues(byte);
  } while (byte[0] >= unbiasedLimit);
  return byte[0] % max;
}

function randomCode(): string {
  return Array.from({ length: SECURITY_CODE_LENGTH }, () => ALPHABET[randomIndex(ALPHABET.length)]).join('');
}

function containsEveryGroup(code: string): boolean {
  return CHARACTER_GROUPS.every((group) => [...code].some((char) => group.includes(char)));
}

export function generateSecurityCode(): string {
  let code = randomCode();
  while (!containsEveryGroup(code)) {
    code = randomCode();
  }
  return code;
}
