/**
 * Builds the shareable invite link.
 *
 * Custom-scheme links (tefillah://...) are not tappable in WhatsApp, SMS or
 * most email apps, so when EXPO_PUBLIC_INVITE_BASE_URL is set (e.g. the
 * GitHub Pages docs/join.html page) we share an https link that opens the app
 * or sends the person to the Play Store.
 */
export function buildInviteLink(token: string): string {
  const base = process.env.EXPO_PUBLIC_INVITE_BASE_URL;
  if (base) {
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}t=${encodeURIComponent(token)}`;
  }
  return `tefillah://join/${token}`;
}
