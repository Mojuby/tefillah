import { buildInviteLink } from '@/utils/invite';

describe('buildInviteLink', () => {
  const original = process.env.EXPO_PUBLIC_INVITE_BASE_URL;
  afterEach(() => {
    process.env.EXPO_PUBLIC_INVITE_BASE_URL = original;
  });

  it('falls back to the app scheme', () => {
    delete process.env.EXPO_PUBLIC_INVITE_BASE_URL;
    expect(buildInviteLink('abc123')).toBe('tefillah://join/abc123');
  });

  it('uses the https landing page when configured', () => {
    process.env.EXPO_PUBLIC_INVITE_BASE_URL = 'https://example.github.io/tefillah/join.html';
    expect(buildInviteLink('abc123')).toBe('https://example.github.io/tefillah/join.html?t=abc123');
  });
});
