import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AuthRetryableFetchError } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import ResetPasswordScreen from '@/app/reset-password';
import { supabase } from '@/lib/supabase';

jest.mock('expo-linking', () => ({
  // What Android reports when the app was opened from its icon, then a link was tapped.
  useURL: () => null,
  useLinkingURL: jest.fn(),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn() }) }));
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ updatePassword: jest.fn() }) }));
jest.mock('@/components/ui/app-text', () => {
  const { Text, TextInput } = jest.requireActual('react-native');
  return { Text, TextInput };
});
jest.mock('@/components/ui/form-screen', () => ({
  FormScreen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: jest.fn(), setSession: jest.fn(), exchangeCodeForSession: jest.fn() } },
}));

const auth = supabase.auth as unknown as Record<'getSession' | 'setSession', jest.Mock>;
const LINK = 'tefillah://reset-password#access_token=abc&refresh_token=def&type=recovery';

async function open(url: string | null) {
  (Linking.useLinkingURL as jest.Mock).mockReturnValue(url);
  let screen!: ReactTestRenderer;
  await act(async () => {
    screen = create(<ResetPasswordScreen />);
  });
  const text = JSON.stringify(screen.toJSON());
  act(() => screen.unmount());
  return text;
}

describe('reset password screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    auth.getSession.mockResolvedValue({ data: { session: null } });
    auth.setSession.mockResolvedValue({ error: null });
  });

  it('shows the form when the link is tapped while the app is already open', async () => {
    expect(await open(LINK)).toContain('Set a new password');
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: 'abc', refresh_token: 'def' });
  });

  it('offers a new link instead of spinning when there is no link', async () => {
    expect(await open(null)).toContain('Send a new link');
  });

  it('offers a retry, not a new link, when the connection fails', async () => {
    auth.setSession.mockResolvedValue({ error: new AuthRetryableFetchError('Aborted', 0) });
    const text = await open(LINK);
    expect(text).toContain('Try again');
    expect(text).not.toContain('Link expired');
  });

  it('offers a new link when opening the link throws', async () => {
    auth.setSession.mockRejectedValue(new Error('network'));
    expect(await open(LINK)).toContain('Send a new link');
  });
});
