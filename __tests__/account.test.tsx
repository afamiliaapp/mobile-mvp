/**
 * @format
 */

import React from 'react';
import { Alert, Text, View } from 'react-native';
import { launchCamera } from 'react-native-image-picker';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { AuthContext } from '../App';
import { ThemeProvider } from '../context/ThemeContext';
import { UnreadProvider } from '../context/UnreadContext';
import UnreadDot from '../components/UnreadDot';
import Help from '../screens/Help';
import Notificationpage from '../screens/Notificationpage';
import Rewards from '../screens/Rewards';
import Subscription from '../screens/Subscription';
import SupportChat from '../screens/SupportChat';
import * as domain from '../services/domainService';
import * as features from '../services/featuresService';
import { apiRequest } from '../services/api';
import { timeAgo } from '../utils/dates';
import { takePhoto } from '../utils/photos';

const mockNavigate = jest.fn();
const mockCheckout = jest.fn();
jest.mock('../services/domainService');
jest.mock('../services/featuresService');
jest.mock('react-native-emoji-selector', () => 'EmojiSelector');
jest.mock('react-native-paystack-webview', () => ({
  PaystackProvider: ({ children }: any) => children,
  usePaystack: () => ({ popup: { checkout: mockCheckout } }),
}));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
    useFocusEffect: (effect: any) => useEffect(effect, [effect]),
  };
});

const api = features as jest.Mocked<typeof features>;
const dom = domain as jest.Mocked<typeof domain>;
const alert = jest.fn();
let tree: ReactTestRenderer.ReactTestRenderer;

const plain = (children: any): string =>
  [children]
    .flat(9)
    .map(c => (c?.props ? plain(c.props.children) : typeof c === 'boolean' ? '' : c ?? ''))
    .join('');
const texts = () =>
  tree.root.findAllByType(Text).map(t => plain(t.props.children));
async function press(label: string) {
  let node: any = tree.root
    .findAllByType(Text)
    .find(t => plain(t.props.children) === label);
  while (node && !node.props.onPress) node = node.parent;
  await act(async () => node.props.onPress());
}
async function show(screen: React.ReactNode) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthContext.Provider
        value={{
          isAuthenticated: true,
          profile: { id: 1, firstname: 'Ada', email: 'ada@example.com' },
        }}
      >
        <ThemeProvider>
          <NavigationContainer>
            <UnreadProvider>{screen}</UnreadProvider>
          </NavigationContainer>
        </ThemeProvider>
      </AuthContext.Provider>,
    );
  });
}

const ticket = {
  id: 3,
  title: 'Cannot sign in',
  status: 'closed' as const,
  created_at: '2026-12-30T10:00:00',
  updated_at: '2026-12-30T10:00:00',
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(alert);
  api.getUnreadCount.mockResolvedValue({ unread_count: 0 });
});
afterEach(async () => {
  await act(async () => tree?.unmount());
});

test('help lists the real tickets and opens one', async () => {
  api.getSupportTickets.mockResolvedValue([ticket]);
  await show(<Help />);
  expect(texts()).toEqual(expect.arrayContaining(['Hi Ada!', 'Cannot sign in']));
  await press('View');
  expect(mockNavigate).toHaveBeenCalledWith('SupportChat', { ticket });
  await press('Open Ticket');
  expect(texts()).toContain('No tickets found.');
});

test('a closed ticket can be read but not answered', async () => {
  api.getTicketMessages.mockResolvedValue([
    { id: 1, content: 'Hello', sender_type: 'user' },
  ]);
  await show(<SupportChat route={{ params: { ticket } }} />);
  expect(api.getTicketMessages).toHaveBeenCalledWith(3);
  expect(texts().join()).toMatch(/Hello.*This ticket is closed/);
});

test('paid plans are hidden until payments are set up', async () => {
  dom.getCurrentPlan.mockResolvedValue({
    plan_type: 'free',
    expires_at: null,
    paystack_public_key: null,
  });
  await show(<Subscription />);
  expect(texts()).toContain('Free plan');
  expect(texts().join()).not.toMatch(/₦|Yearly|October/);
});

test('subscribing pays in naira and shows the new plan', async () => {
  const free = {
    plan_type: 'free' as const,
    expires_at: null,
    paystack_public_key: 'pk_test',
  };
  dom.getCurrentPlan.mockResolvedValueOnce(free).mockResolvedValueOnce({
    ...free,
    plan_type: 'premium_monthly',
    expires_at: '2027-02-01T10:00:00',
  });
  await show(<Subscription />);
  await press('Premium (Pro)');
  await press('Subscribe');
  expect(mockCheckout).toHaveBeenCalledTimes(1);
  // The package multiplies by 100; the API expects 250000 kobo.
  expect(mockCheckout.mock.calls[0][0]).toMatchObject({
    amount: 2500,
    email: 'ada@example.com',
  });
  await act(async () =>
    mockCheckout.mock.calls[0][0].onSuccess({ reference: 'r1' }),
  );
  expect(dom.verifySubscription).toHaveBeenCalledWith({ reference: 'r1' });
  expect(texts().join()).toMatch(/Premium until/);
});

test('each reward tier claims its own badge', async () => {
  const tier = (id: number, min_points: number) => ({
    id, name: `Tier ${id}`, min_points, sort_order: id,
  });
  api.getRewardsSummary.mockResolvedValue({
    family_points: 0,
    user_points: 150,
    current_tier: tier(2, 100),
    next_tier: tier(3, 300),
    points_to_next_tier: 150,
  });
  api.getRewardActivities.mockResolvedValue([]);
  api.getRewardTiers.mockResolvedValue([tier(1, 0), tier(2, 100), tier(3, 300)]);
  api.getBadges.mockResolvedValue([
    { id: 11, name: 'Helper', points_cost: 50, tier_id: 1, claimed: true },
    { id: 12, name: 'Team', points_cost: 120, tier_id: 1, claimed: false },
    { id: 13, name: 'Champion', points_cost: 250, tier_id: 1, claimed: false },
  ]);
  await show(<Rewards />);
  const widths = tree.root
    .findAllByType(View)
    .map(v => [v.props.style].flat().find((s: any) => s?.width === '25%'));
  expect(widths.filter(Boolean)).toHaveLength(1);

  await press('Tier 1');
  expect(alert).not.toHaveBeenCalled();
  await press('Tier 3');
  expect(alert).toHaveBeenLastCalledWith('Champion', expect.stringMatching(/100 more/));
  await press('Tier 2');
  await act(async () => alert.mock.calls[1][2][1].onPress());
  expect(api.claimBadge).toHaveBeenCalledWith(12);
});

test('mark all as read clears the dot on the bell', async () => {
  api.getUnreadCount.mockResolvedValue({ unread_count: 2 });
  api.getNotifications.mockResolvedValue({
    items: [{ id: 1, title: 'New event', is_read: false }],
    unread_count: 2,
  });
  await show(
    <>
      <UnreadDot />
      <Notificationpage />
    </>,
  );
  const dot = () => tree.root.findByType(UnreadDot).findAllByType(View);
  expect(dot()).toHaveLength(1);
  expect(texts()).toContain('● New event');
  await press('Mark all as read');
  expect(api.markAllNotificationsRead).toHaveBeenCalled();
  expect(dot()).toHaveLength(0);
  expect(texts()).toContain('New event');
});

test('taking a photo and the age of a ticket', async () => {
  (launchCamera as jest.Mock).mockResolvedValueOnce({ didCancel: true });
  expect(await takePhoto()).toBeNull();
  (launchCamera as jest.Mock).mockResolvedValueOnce({
    assets: [{ uri: 'file:///a.jpg' }],
  });
  expect((await takePhoto())?.fileName).toBe('a.jpg');
  const now = new Date(2027, 0, 2, 12);
  expect(timeAgo(new Date(2027, 0, 2, 11), now)).toBe('1 hour ago');
  expect(timeAgo(new Date(2026, 11, 31, 11), now)).toBe('2 days ago');
});

test('a request without internet, or too slow, gives a clear message', async () => {
  const clear = {
    status: 0,
    message: 'Please check your connection and try again.',
  };
  const original = globalThis.fetch;
  jest.useFakeTimers();
  try {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('failed'));
    await expect(apiRequest('/x', { skipAuth: true })).rejects.toMatchObject(
      clear,
    );
    globalThis.fetch = jest.fn(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () => reject(new Error()));
        }),
    ) as any;
    const slow = expect(
      apiRequest('/x', { skipAuth: true }),
    ).rejects.toMatchObject(clear);
    jest.advanceTimersByTime(30000);
    await slow;
  } finally {
    globalThis.fetch = original;
    jest.useRealTimers();
  }
});
