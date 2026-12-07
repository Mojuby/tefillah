import { parseAuthRedirect } from '@/utils/auth-redirect';

describe('parseAuthRedirect', () => {
  it('reads implicit-flow tokens from the fragment', () => {
    expect(
      parseAuthRedirect('tefillah://reset-password#access_token=abc&refresh_token=def&type=recovery')
    ).toEqual({ kind: 'tokens', accessToken: 'abc', refreshToken: 'def' });
  });

  it('reads a PKCE code from the query', () => {
    expect(parseAuthRedirect('tefillah://reset-password?code=xyz')).toEqual({ kind: 'code', code: 'xyz' });
  });

  it('surfaces errors such as an expired link', () => {
    expect(
      parseAuthRedirect('tefillah://reset-password#error=access_denied&error_description=Email+link+is+invalid+or+has+expired')
    ).toEqual({ kind: 'error', message: 'Email link is invalid or has expired' });
  });

  it('returns none for a bare URL', () => {
    expect(parseAuthRedirect('tefillah://reset-password')).toEqual({ kind: 'none' });
  });
});
