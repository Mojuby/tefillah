import { Alert, Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import CircleDetailScreen from '@/app/circle/[id]';
import { removeMember } from '@/services/circle';

const mockState = { userId: 'owner', refetch: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn() }),
  useLocalSearchParams: () => ({ id: 'c1' }),
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('@/hooks/use-auth', () => ({ useAuth: () => ({ session: { user: { id: mockState.userId } } }) }));
jest.mock('@/components/ui/app-text', () => ({ Text: jest.requireActual('react-native').Text }));
jest.mock('@/services/circle', () => ({ removeMember: jest.fn(async () => ({ error: null })) }));
jest.mock('@/hooks/use-circle-detail', () => ({
  useCircleDetail: () => {
    const member = (user_id: string, display_name: string) => ({
      circle_id: 'c1', user_id, display_name, joined_at: '', timezone: 'UTC', prayed_today: true, nudged_today: false,
    });
    return {
      circle: { id: 'c1', name: 'Morning', created_by: 'owner', max_members: 10, new_owner_notified: true, created_at: '' },
      members: [member('owner', 'Ada'), member('friend', 'Ben')],
      invite: mockState.userId === 'owner' ? { token: 't', expires_at: '2999-01-01' } : null,
      loading: false, error: null, refetch: mockState.refetch,
    };
  },
}));

function render(userId: string): ReactTestRenderer {
  mockState.userId = userId;
  let screen!: ReactTestRenderer;
  act(() => { screen = create(<CircleDetailScreen />); });
  return screen;
}
const removeButtons = (s: ReactTestRenderer) =>
  s.root.findAll((n) => typeof n.props.onPress === 'function' && /^Remove /.test(n.props.accessibilityLabel ?? ''), { deep: false });

const showsInvite = (s: ReactTestRenderer) =>
  s.root.findAll((n) => n.type === Text && String(n.props.children).includes('Invite link')).length > 0;

describe('circle screen', () => {
  it('lets the owner remove others, after confirming', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const screen = render('owner');
    expect(showsInvite(screen)).toBe(true);
    const buttons = removeButtons(screen);
    expect(buttons.map((b) => b.props.accessibilityLabel)).toEqual(['Remove Ben']);
    act(() => buttons[0].props.onPress());
    expect(removeMember).not.toHaveBeenCalled();
    const confirm = alert.mock.calls[0][2]!.find((b) => b.text === 'Remove')!;
    await act(async () => { await confirm.onPress!(); });
    expect(removeMember).toHaveBeenCalledWith({ circleId: 'c1', userId: 'friend' });
    expect(mockState.refetch).toHaveBeenCalled();
    act(() => screen.unmount());
  });

  it('shows other members neither the invite link nor Remove', () => {
    const screen = render('friend');
    expect(removeButtons(screen)).toHaveLength(0);
    expect(showsInvite(screen)).toBe(false);
    act(() => screen.unmount());
  });
});
