import { describe, expect, it } from 'vitest';
import { generateSecurityCode, SECURITY_CODE_LENGTH } from '../securityCode';

const codes = Array.from({ length: 500 }, generateSecurityCode);

describe('generateSecurityCode', () => {
  it('generates codes of the required length', () => {
    expect(codes.every((code) => code.length === SECURITY_CODE_LENGTH)).toBe(true);
  });

  it.each([
    ['an uppercase letter', /[A-Z]/],
    ['a lowercase letter', /[a-z]/],
    ['a digit', /[0-9]/],
    ['a special character', /[^A-Za-z0-9]/],
  ])('always includes %s', (_, pattern) => {
    expect(codes.every((code) => pattern.test(code))).toBe(true);
  });

  it('never uses characters that are easily confused', () => {
    expect(codes.some((code) => /[0Oo1Il]/.test(code))).toBe(false);
  });

  it('generates different codes', () => {
    expect(new Set(codes).size).toBe(codes.length);
  });
});
