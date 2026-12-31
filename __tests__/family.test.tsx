/**
 * @format
 */

import React from 'react';
import { Alert, Linking, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { AuthContext } from '../App';
import AddExpenseModal from '../components/AddExpenseModal';
import FamilyInvitations, {
  inviteTokenFrom,
} from '../components/FamilyInvitations';
import { BudgetProvider } from '../context/BudgetContext';
import { ChoreProvider } from '../context/ChoreContext';
import { EventsProvider } from '../context/Eventscontext';
import { FamilyProvider, useFamily } from '../context/FamilyContext';
import { MealProvider } from '../context/MealContext';
import { ThemeProvider } from '../context/ThemeContext';
import Chores from '../screens/Chores';
import * as domain from '../services/domainService';
import * as family from '../services/familyService';
import { ApiError } from '../services/api';

jest.mock('../services/domainService');
jest.mock('../services/familyService');
const api = domain as jest.Mocked<typeof domain>;
const fam = family as jest.Mocked<typeof family>;
const alert = jest.fn();

const member = (id: number, name: string, role: string) => ({
  id: id + 100,
  user_id: id,
  space_id: 1,
  role,
  joined_at: '2026-12-01T10:00:00',
  user: { id, name } as any,
});

let tree: ReactTestRenderer.ReactTestRenderer;
let state: ReturnType<typeof useFamily>;
const Probe = () => {
  state = useFamily();
  return null;
};

async function show(screen: React.ReactNode, isAuthenticated = true) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthContext.Provider value={{ isAuthenticated, profile: { id: 1 } }}>
        <ThemeProvider>
          <NavigationContainer>
            <FamilyProvider>
              <EventsProvider>
                <BudgetProvider>
                  <MealProvider>
                    <ChoreProvider>
                      <Probe />
                      {screen}
                    </ChoreProvider>
                  </MealProvider>
                </BudgetProvider>
              </EventsProvider>
            </FamilyProvider>
          </NavigationContainer>
        </ThemeProvider>
      </AuthContext.Provider>,
    );
  });
}

const press = (label: string) =>
  act(async () => {
    let node: any = tree.root.findAll(
      n => (n.type as any) === Text && n.props.children === label,
    )[0];
    while (node && !node.props.onPress) node = node.parent;
    node.props.onPress();
  });

const answer = (label: string) =>
  act(async () => {
    const buttons = alert.mock.calls.at(-1)[2];
    buttons.find((b: any) => b.text === label).onPress();
  });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(Alert, 'alert').mockImplementation(alert);
  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  api.getBudgets.mockResolvedValue([]);
  api.getChores.mockResolvedValue([]);
  api.getEvents.mockResolvedValue([]);
  api.getMeals.mockResolvedValue([]);
  fam.getMyInvites.mockResolvedValue([]);
  fam.getSpace.mockResolvedValue({
    id: 1,
    name: 'Ada Home',
    members: [member(1, 'Ada', 'manager'), member(2, 'Ben', 'Brother')],
  } as any);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
});

test('editing a chore keeps its people and adds the one picked', async () => {
  const editItem = {
    id: '3',
    title: 'Dishes',
    description: '',
    assignees: [{ userId: 1, name: 'Ada' }],
    dueDate: 'No due date',
    dueTime: '--:--',
    status: 'open',
  };
  api.updateChore.mockResolvedValue({ id: 3, title: 'Dishes' } as any);
  await show(
    <Chores
      route={{ params: { editItem } }}
      navigation={{ setParams: jest.fn() }}
    />,
  );
  await act(async () => {
    const inputs = tree.root.findAllByType(TextInput);
    inputs.find(i => i.props.onFocus)!.props.onFocus();
  });
  await press('Ben');
  await press('Update Chore');
  expect(api.updateChore.mock.calls[0][1]).toMatchObject({
    assignee_ids: [1, 2],
  });
});

test('the expense form offers real members', async () => {
  const onSave = jest.fn();
  await show(
    <AddExpenseModal isVisible onClose={jest.fn()} onSave={onSave} />,
  );
  await press('Select member');
  await press('Ben');
  const inputs = tree.root.findAllByType(TextInput);
  await act(async () => {
    inputs[0].props.onChangeText('Rice');
  });
  const amount = tree.root
    .findAllByType(TextInput)
    .find(i => i.props.keyboardType === 'numeric')!;
  await act(async () => amount.props.onChangeText('5'));
  await press('Save');
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ paidBy: 'Ben', paidById: 2 }),
  );
});

test('a rename that fails puts the old name back', async () => {
  await show(null);
  expect(state.isManager).toBe(true);
  expect(state.others.map(p => p.name)).toEqual(['Ben']);
  fam.renameSpace.mockRejectedValue(new TypeError('Network request failed'));
  await act(async () => state.renameSpace('New'));
  expect(state.spaceName).toBe('Ada Home');
  expect(alert.mock.calls[0][0]).toBe('Name Not Saved');
});

test('an invitation is only accepted after the user agrees', async () => {
  fam.getMyInvites.mockResolvedValue([
    { id: 7, space_name: 'Obi Home', inviter_name: 'Cleo' },
  ]);
  await show(<FamilyInvitations />);
  expect(alert.mock.calls[0][1]).toContain('You will leave "Ada Home"');
  expect(fam.acceptInvite).not.toHaveBeenCalled();
  await answer('Join');
  expect(fam.acceptInvite).toHaveBeenCalledWith(7, true);
});

test('declining or postponing never joins', async () => {
  fam.getMyInvites.mockResolvedValue([
    { id: 7, space_name: 'Obi Home' },
    { id: 8, space_name: 'Eze Home' },
  ]);
  await show(<FamilyInvitations />);
  await answer('Later');
  await answer('Decline');
  expect(fam.acceptInvite).not.toHaveBeenCalled();
  expect(fam.declineInvite.mock.calls).toEqual([[8]]);
});

test('a link opened before signing in is kept, also while offline', async () => {
  jest
    .spyOn(Linking, 'getInitialURL')
    .mockResolvedValue('afamilia://invite/abc-1_2');
  await show(<FamilyInvitations />, false);
  expect(alert).not.toHaveBeenCalled();
  await act(async () => tree.unmount());

  jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
  fam.inspectInviteLink.mockRejectedValueOnce(new TypeError('offline'));
  await show(<FamilyInvitations />);
  expect(alert).not.toHaveBeenCalled();
  await act(async () => tree.unmount());

  fam.inspectInviteLink.mockResolvedValue({ space_name: 'Obi Home' });
  await show(<FamilyInvitations />);
  await answer('Join');
  expect(fam.joinWithLink).toHaveBeenCalledWith('abc-1_2', true);
  expect(await AsyncStorage.getAllKeys()).not.toContain('@pending_invite_link');
});

test('an expired link is explained once and forgotten', async () => {
  await AsyncStorage.setItem('@pending_invite_link', 'old');
  fam.inspectInviteLink.mockRejectedValue(
    new ApiError('Gone', 410, { detail: 'Link has expired' }),
  );
  await show(<FamilyInvitations />);
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0][1]).toBe('Link has expired');
  expect(await AsyncStorage.getItem('@pending_invite_link')).toBeNull();
});

test('only invite links are read', () => {
  expect(inviteTokenFrom('afamilia://invite/abc')).toBe('abc');
  expect(inviteTokenFrom('https://example.com/invite/abc')).toBeNull();
  expect(inviteTokenFrom('afamilia://other/abc')).toBeNull();
  expect(inviteTokenFrom(null)).toBeNull();
});
