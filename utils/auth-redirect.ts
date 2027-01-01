export type AuthRedirect =
  | { kind: 'code'; code: string }
  | { kind: 'error'; message: string }
  | { kind: 'none' };

/**
 * Parses the URL Supabase redirects to after an email link (password reset).
 * The link carries a one-time ?code=. Links that carry login tokens instead are
 * ignored on purpose: anyone can write such a link, and it would sign the person
 * into whatever account the tokens belong to.
 * Errors (e.g. expired link) arrive as error_description in either part.
 */
export function parseAuthRedirect(url: string): AuthRedirect {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');

  const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  const query =
    queryIndex >= 0 ? url.slice(queryIndex + 1, hashIndex > queryIndex ? hashIndex : undefined) : '';

  const params = new URLSearchParams(query);
  new URLSearchParams(fragment).forEach((value, key) => params.set(key, value));

  const errorDescription = params.get('error_description') ?? params.get('error');
  if (errorDescription) {
    return { kind: 'error', message: errorDescription.replace(/\+/g, ' ') };
  }

  const code = params.get('code');
  if (code) return { kind: 'code', code };

  return { kind: 'none' };
}
