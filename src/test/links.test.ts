import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildHalfURL, InvalidLinkError, readHalvesFromLink, websiteURL } from '../links';

const KEY = new Uint8Array(32).fill(251);
const DATA = new Uint8Array(60).fill(7);

function openPage(href: string): void {
  vi.stubGlobal('window', { location: { href } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('buildHalfURL', () => {
  it.each([
    'https://example.org/secret_sharer/encrypt.html',
    'https://example.org/secret_sharer/encrypt',
    'https://example.org/secret_sharer/encrypt.html?source=menu',
  ])('links to the decrypt page next to %s', (href) => {
    openPage(href);
    expect(buildHalfURL('key', KEY)).toMatch(/^https:\/\/example\.org\/secret_sharer\/decrypt\.html#k=[\w-]+$/);
  });

  it('names the website the documents belong to', () => {
    openPage('https://example.org/secret_sharer/encrypt');
    expect(websiteURL()).toBe('https://example.org/secret_sharer/');
  });

  it('creates links that read back to the same halves', () => {
    openPage('https://example.org/secret_sharer/encrypt.html');
    expect(readHalvesFromLink(buildHalfURL('data', DATA))).toEqual({ data: DATA, key: undefined });
    expect(readHalvesFromLink(buildHalfURL('key', KEY))).toEqual({ data: undefined, key: KEY });
  });
});

describe('readHalvesFromLink', () => {
  it('accepts links that point to another address', () => {
    openPage('https://example.org/secret_sharer/encrypt.html');
    const link = buildHalfURL('key', KEY).replace('example.org', 'old-domain.example');
    expect(readHalvesFromLink(link).key).toEqual(KEY);
  });

  it('returns no halves for unrelated links', () => {
    expect(readHalvesFromLink('https://example.com/menu')).toEqual({ data: undefined, key: undefined });
  });

  it.each([
    ['a truncated key', 'https://example.org/decrypt.html#k=AAAA'],
    ['truncated data', 'https://example.org/decrypt.html#d=AAAA'],
    ['malformed base64', 'https://example.org/decrypt.html#k=%%%'],
    ['text that is not a link', 'not a link'],
  ])('rejects %s', (_, link) => {
    expect(() => readHalvesFromLink(link)).toThrow(InvalidLinkError);
  });
});
