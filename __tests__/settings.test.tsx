/**
 * @format
 */

import React from 'react';
import { Alert, Switch, Text, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AuthContext } from '../App';
import DeleteAccount from '../components/DeleteAccount';
import Themesettings from '../components/Themesettings';
import { ChoreProvider, useChores } from '../context/ChoreContext';
import { FamilyProvider } from '../context/FamilyContext';
import { ThemeProvider } from '../context/ThemeContext';
import Settings from '../screens/Settings';
import * as auth from '../services/authService';
import * as domain from '../services/domainService';
import * as family from '../services/familyService';
import * as settings from '../services/settingsService';
import { ApiError } from '../services/api';
import { profileProgress } from '../utils/profileProgress';

jest.mock('../services/authService');
jest.mock('../services/domainService');
jest.mock('../services/familyService');
jest.mock('../services/settingsService');
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
}));

const api = settings as jest.Mocked<typeof settings>;
const alert = jest.fn();
const logout = jest.fn();
const familyChoice = {
  children_view_finance: false,
  guests_view_photos: true,
  relatives_upload_photos: true,
  children_complete_chores: true,
  approve_points: false,
  show_birthdays: true,
  show_relationships: true,
};
const mine = {
  push_notifications: true,
  email_notifications: false,
  quiet_start: null,
  quiet_end: null,
  utc_offset_minutes: 0,
};

let tree: ReactTestRenderer.ReactTestRenderer;

async function show(screen: React.ReactNode) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthContext.Provider
        value={{ isAuthenticated: true, profile: { id: 1 }, logout }}
      >
        <ThemeProvider>
          <FamilyProvider>{screen}</FamilyProvider>
        </ThemeProvider>
      </AuthContext.Provider>,
    );
  });
}

async function press(label: string, index = 0) {
  let node: any = tree.root
    .findAllByType(Text)
    .filter(t => [t.props.children].flat().join('') === label)[index];
  while (node && !node.props.onPress) node = node.parent;
  await act(async () => node.props.onPress());
}

const switches = () => tree.root.findAllByType(Switch).map(s => s.props);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(Alert, 'alert').mockImplementation(alert);
  (family.getSpace as jest.Mock).mockResolvedValue({
    name: 'Home',
    members: [{ user_id: 1, role: 'Mother', joined_at: '' }],
  });
  api.getFamilySettings.mockResolvedValue({ ...familyChoice, can_edit: true });
  api.getMySettings.mockResolvedValue(mine);
  api.saveFamilySettings.mockImplementation(async c => ({
    ...familyChoice,
    ...c,
    can_edit: true,
  }));
  api.saveMySettings.mockImplementation(async c => ({ ...mine, ...c }));
});
afterEach(async () => {
  await act(async () => tree?.unmount());
});

test('a manager sees and saves the family settings', async () => {
  await show(<Settings />);
  expect(switches().map(s => s.value)).toEqual([
    false, true, true, true, false, true, true, true, false, false,
  ]);
  await act(async () => switches()[0].onValueChange(true));
  await press('Save');
  expect(api.saveFamilySettings).toHaveBeenCalledWith({
    ...familyChoice,
    children_view_finance: true,
  });
  expect(api.saveMySettings).toHaveBeenCalledWith({
    push_notifications: true,
    email_notifications: false,
  });
  expect(alert).toHaveBeenLastCalledWith('Settings Saved', expect.anything());
});

test('other members can only change their own settings', async () => {
  api.getFamilySettings.mockResolvedValue({ ...familyChoice, can_edit: false });
  await show(<Settings />);
  expect(switches().map(s => !!s.disabled)).toEqual([
    true, true, true, true, true, true, true, false, false, false,
  ]);
  await press('Save');
  expect(api.saveFamilySettings).not.toHaveBeenCalled();
  expect(api.saveMySettings).toHaveBeenCalled();
});

test('biometric login never looks turned on', async () => {
  await show(<Settings />);
  await act(async () => switches()[9].onValueChange(true));
  expect(switches()[9].value).toBe(false);
  expect(switches()[7].value).toBe(true);
  expect(alert).toHaveBeenCalledWith('Biometric Login', expect.anything());
});

test('the theme is remembered', async () => {
  await show(<Themesettings />);
  await press('Dark');
  expect(await AsyncStorage.getItem('@theme_mode')).toBe('dark');
  await act(async () => tree.unmount());
  await show(<Themesettings />);
  const active = tree.root
    .findAll(n => !!n.props.onPress && !!n.props.style?.[1])
    .map(n => n.findAllByType(Text)[0].props.children);
  expect(new Set(active)).toEqual(new Set(['Dark']));
});

test('deleting the account needs a confirmation and the password', async () => {
  const remove = auth.deleteAccount as jest.Mock;
  await show(<DeleteAccount />);
  await press('Delete your Account');
  await press('Delete');
  expect(remove).not.toHaveBeenCalled();

  await press('Confirm that I want to delete my account');
  await act(async () =>
    tree.root.findByType(TextInput).props.onChangeText('pw'),
  );
  const detail = 'Make another member a manager before you delete your account';
  remove.mockRejectedValueOnce(new ApiError(detail, 400, { detail }));
  await press('Delete');
  expect(alert).toHaveBeenLastCalledWith('Account Not Deleted', detail);
  expect(logout).not.toHaveBeenCalled();

  remove.mockResolvedValueOnce(undefined);
  await press('Delete');
  expect(remove).toHaveBeenLastCalledWith('pw');
  expect(logout).toHaveBeenCalledTimes(1);
});

test('a parent approves a finished chore', async () => {
  const chore = { id: 5, title: 'Dishes', status: 'closed', awaiting_approval: true };
  (domain.getChores as jest.Mock).mockResolvedValue([chore]);
  (domain.approveChore as jest.Mock).mockResolvedValue({
    ...chore,
    awaiting_approval: false,
  });
  let chores: any;
  const Probe = () => {
    chores = useChores();
    return null;
  };
  await show(
    <ChoreProvider>
      <Probe />
    </ChoreProvider>,
  );
  await act(async () => chores.toggleStatus('5'));
  expect(domain.toggleChore).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2];
  await act(async () =>
    buttons.find((b: any) => b.text === 'Approve').onPress(),
  );
  expect(domain.approveChore).toHaveBeenCalledWith('5');
  expect(chores.chores[0].awaitingApproval).toBe(false);
});

test('progress counts the details that are filled in', () => {
  expect(profileProgress({ email_verified: true, phone_number: '1' })).toEqual({
    done: 2,
    total: 5,
  });
  expect(profileProgress(null).done).toBe(0);
});
