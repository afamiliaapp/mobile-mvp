/**
 * @format
 */

import React from 'react';
import { Alert, Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { launchImageLibrary } from 'react-native-image-picker';
import { AuthContext } from '../App';
import ChatRoom from '../components/ChatRoom';
import { BudgetProvider, useBudgets } from '../context/BudgetContext';
import { FamilyProvider } from '../context/FamilyContext';
import { ThemeProvider } from '../context/ThemeContext';
import * as domain from '../services/domainService';
import * as familyService from '../services/familyService';
import * as features from '../services/featuresService';
import { savePhoto } from '../utils/photos';

jest.mock('../services/domainService');
jest.mock('../services/familyService');
jest.mock('../services/featuresService');
const api = features as jest.Mocked<typeof features>;
const STORED = '/static/uploads/a.jpg';
const user = (id: number, name: string) => ({ id, user_id: id, role: 'member', display_name: name });
const auth: any = { isAuthenticated: true, profile: { id: 1 } };

let tree: ReactTestRenderer.ReactTestRenderer;
const shown = () =>
  tree.root.findAllByType(Text).map(t => [t.props.children].flat(9).join(''));
const press = (label: string) =>
  act(async () => {
    tree.root
      .findAllByType(TouchableOpacity)
      .filter(b => b.findAllByType(Text).some(t => t.props.children === label))
      .pop()!
      .props.onPress();
  });
const images = () =>
  tree.root.findAll(n => n.props.source?.uri).map(n => n.props.source.uri);
const icon = (name: string) =>
  tree.root.findAll(n => n.props.name === name && n.props.size)[0];
const pressIcon = (name: string) =>
  act(async () => {
    let node: any = icon(name);
    while (!node.props.onPress) node = node.parent;
    await node.props.onPress();
  });

async function show(screen: React.ReactNode) {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthContext.Provider value={auth}>
        <ThemeProvider>
          <FamilyProvider>{screen}</FamilyProvider>
        </ThemeProvider>
      </AuthContext.Provider>,
    );
  });
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  (familyService.getSpace as jest.Mock).mockResolvedValue({
    name: 'Home',
    members: [user(1, 'Ada'), user(2, 'Ben'), user(3, 'Cleo')],
  });
  (launchImageLibrary as jest.Mock).mockResolvedValue({
    assets: [{ uri: 'file:///cache/a.jpg', fileName: 'a.jpg', type: 'image/jpeg' }],
  });
  api.getChatMessages.mockResolvedValue([]);
  api.uploadPhoto.mockResolvedValue(STORED);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  jest.useRealTimers();
});

test('a chat photo is sent as its server address and survives a reload', async () => {
  let finish: any;
  api.sendChatMessage.mockReturnValue(new Promise(done => (finish = done)) as any);
  await show(<ChatRoom member={{ id: 5, name: 'Trip', group: true }} onBack={jest.fn()} />);
  await act(async () => {
    let node: any = icon('image');
    while (!node.props.onPress) node = node.parent;
    node.props.onPress();
  });
  expect(api.sendChatMessage).toHaveBeenCalledWith(5, { content: '[Photo]', media_url: STORED });

  // The five-second reload must not drop the photo while it is being sent
  await act(async () => jest.advanceTimersByTime(5000));
  expect(images()).toContain('file:///cache/a.jpg');

  await act(async () => finish({ id: 8, content: '[Photo]', media_url: STORED, sender_id: 1 }));
  expect(images()).not.toContain('file:///cache/a.jpg');
  expect(images().some(u => u.startsWith('http') && u.endsWith(STORED))).toBe(true);
});

test('group info shows, adds and removes the real members, and leaves', async () => {
  const ada = { id: 1, name: 'Ada L' };
  const ben = { id: 2, name: 'Ben L' };
  const cleo = { id: 3, name: 'Cleo L' };
  const channel = { id: 5, name: 'Trip', is_direct: false, can_remove_members: true };
  api.getChatChannel.mockResolvedValue({ ...channel, members: [ada, ben] });
  api.addChatMembers.mockResolvedValue({ ...channel, members: [ada, ben, cleo] });
  const onBack = jest.fn();
  await show(<ChatRoom member={{ id: 5, name: 'Trip', group: true }} onBack={onBack} />);
  await pressIcon('info');
  expect(shown()).toEqual(expect.arrayContaining(['Ada', 'Ben', '(2 Members)']));
  expect(shown()).not.toContain('Milendra');

  await press('Add');
  await press('Select member');
  await press('Cleo');
  await press('Add 1 Member');
  expect(api.addChatMembers).toHaveBeenCalledWith(5, [3]);
  expect(shown()).toContain('(3 Members)');

  await pressIcon('trash-2'); // the first one is Ben: nobody removes themselves here
  await press('Remove');
  expect(api.removeChatMember).toHaveBeenCalledWith(5, 2);
  expect(shown()).toContain('(2 Members)');

  api.removeChatMember.mockRejectedValueOnce(new Error('no'));
  await press('Leave');
  await press('Leave');
  expect(onBack).not.toHaveBeenCalled();
  expect(Alert.alert).toHaveBeenCalled();
});

test('a remote photo is downloaded before it is saved, and the copy removed', async () => {
  const fetch = jest.fn().mockResolvedValue({ info: () => ({ status: 200 }) });
  (ReactNativeBlobUtil.config as jest.Mock).mockReturnValue({ fetch });
  await savePhoto('https://api.test/static/uploads/a.jpg');
  expect(fetch).toHaveBeenCalledWith('GET', 'https://api.test/static/uploads/a.jpg');
  expect(CameraRoll.saveAsset).toHaveBeenCalledWith('file:///cache/a.jpg', { type: 'photo' });
  expect(ReactNativeBlobUtil.fs.unlink).toHaveBeenCalledWith('/cache/a.jpg');

  // An error page must not end up in the gallery
  fetch.mockResolvedValue({ info: () => ({ status: 404 }) });
  await expect(savePhoto('https://api.test/static/uploads/b.jpg')).rejects.toThrow();
  expect(CameraRoll.saveAsset).toHaveBeenCalledTimes(1);
});

test('a receipt is uploaded once and sent with its expense', async () => {
  const budget = { id: 1, name: 'Food', total_limit: 9, spend: 0, expenses: [] as any[] };
  const mocked = domain as jest.Mocked<typeof domain>;
  mocked.getBudgets.mockResolvedValue([budget]);
  let state: any;
  const Probe = () => {
    state = useBudgets();
    return null;
  };
  await show(
    <BudgetProvider>
      <Probe />
    </BudgetProvider>,
  );
  const receipt = { uri: 'file:///cache/a.jpg', fileName: 'a.jpg', type: 'image/jpeg' };
  mocked.getBudgets.mockResolvedValue([
    { ...budget, expenses: [{ id: 4, name: 'Rice', amount: 5, expense_date: '2026-12-31', receipt_url: STORED }] },
  ]);
  const save = (expenses: any[]) =>
    act(async () => state.updateBudget({ ...state.budgets[0], expenses }));
  await save([{ id: 'x', name: 'Rice', amount: 5, date: '2026-12-31', receipt }]);
  expect(mocked.createExpense).toHaveBeenCalledWith('1', expect.objectContaining({ receipt_url: STORED }));
  const [saved] = state.budgets[0].expenses;
  expect(saved.receipt.uri).toMatch(/^http.*a\.jpg$/);

  await save([{ ...saved, name: 'Beans' }]);
  expect(mocked.updateExpense).toHaveBeenCalledWith('1', '4', expect.objectContaining({ receipt_url: STORED }));
  expect(api.uploadPhoto).toHaveBeenCalledTimes(1);
});
