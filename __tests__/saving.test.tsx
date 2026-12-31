/**
 * @format
 */

import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { AuthContext } from '../App';
import AddBudgetModal from '../components/AddBudgetModal';
import TodaysSchedule from '../components/TodaysSchedule';
import { BudgetProvider, useBudgets } from '../context/BudgetContext';
import { ChoreProvider, useChores } from '../context/ChoreContext';
import { EventsProvider, useEvents } from '../context/Eventscontext';
import BudgetDashboard from '../screens/Budgetdashboard';
import Chores from '../screens/Chores';
import * as api from '../services/domainService';
import * as familyService from '../services/familyService';
import { ApiError } from '../services/api';
import { FamilyProvider } from '../context/FamilyContext';
import { ThemeProvider } from '../context/ThemeContext';
import { fromIsoDate, fromServerTime, toIsoDate } from '../utils/dates';

jest.mock('../services/domainService');
jest.mock('../services/familyService');
const mocked = api as jest.Mocked<typeof api>;
const offline = new TypeError('Network request failed');

const budget = {
  id: 1,
  name: 'Food',
  total_limit: 500,
  spend: 25,
  remaining: 475,
  expenses: [
    {
      id: 9,
      name: 'Milk',
      amount: 25,
      expense_date: '2026-12-16',
      category: 'Groceries',
    },
  ],
};
const chore = {
  id: 3,
  title: 'Dishes',
  status: 'closed',
  due_date: '2026-12-20',
  due_time: '18:00',
};

let tree: ReactTestRenderer.ReactTestRenderer;
let state: any;

async function show(
  Provider: React.ComponentType<any>,
  useState: () => any,
  screen: React.ReactNode = null,
) {
  const Probe = () => {
    state = useState();
    return null;
  };
  await act(async () => {
    tree = ReactTestRenderer.create(
      <AuthContext.Provider value={{ isAuthenticated: true, profile: {} }}>
        <ThemeProvider>
          <NavigationContainer>
            <FamilyProvider>
              <Provider>
                <Probe />
                {screen}
              </Provider>
            </FamilyProvider>
          </NavigationContainer>
        </ThemeProvider>
      </AuthContext.Provider>,
    );
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest
    .mocked(familyService.getSpace)
    .mockResolvedValue({ id: 1, name: 'Home', members: [] } as any);
  mocked.getBudgets.mockResolvedValue([budget]);
  mocked.getChores.mockResolvedValue([chore]);
  mocked.getEvents.mockResolvedValue([
    {
      id: 5,
      name: 'Lunch',
      description: '',
      date: toIsoDate(new Date()),
      time: '12:00',
      category: 'Family',
    },
  ]);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
});

test('dates use the phone time zone, not UTC', () => {
  expect(toIsoDate(new Date(2026, 11, 30, 0, 15))).toBe('2026-12-30');
  expect(toIsoDate(new Date(2026, 11, 30, 23, 45))).toBe('2026-12-30');
  expect(toIsoDate(fromIsoDate('2026-01-02')!)).toBe('2026-01-02');
  expect(fromIsoDate('30/12/2026')).toBeNull();
});

test('server times are read as UTC', () => {
  const expected = '2026-12-30T18:48:21.000Z';
  expect(fromServerTime('2026-12-30T18:48:21').toISOString()).toBe(expected);
  expect(fromServerTime('2026-12-30T18:48:21Z').toISOString()).toBe(expected);
  expect(fromServerTime('2026-12-30T19:48:21+01:00').toISOString()).toBe(
    expected,
  );
});

test('New budget on the dashboard is saved', async () => {
  mocked.createBudget.mockResolvedValue({ ...budget, id: 2, name: 'Travel' });
  await show(
    BudgetProvider,
    useBudgets,
    <BudgetDashboard onViewBudget={() => {}} />,
  );
  await act(async () =>
    tree.root.findByType(AddBudgetModal).props.onSave('Travel', 900),
  );
  expect(mocked.createBudget).toHaveBeenCalledWith({
    name: 'Travel',
    total_limit: 900,
  });
  expect(state.budgets.map((b: any) => b.name)).toEqual(['Travel', 'Food']);
});

test('a budget that cannot be saved is removed again with an alert', async () => {
  mocked.createBudget.mockRejectedValue(offline);
  await show(BudgetProvider, useBudgets);
  await act(async () => state.addBudget('Travel', 900));
  expect(state.budgets.map((b: any) => b.name)).toEqual(['Food']);
  expect(Alert.alert).toHaveBeenCalledWith(
    'Budget Not Saved',
    expect.stringContaining('connection'),
  );
});

test('expenses keep their chosen date and description, and edits are sent', async () => {
  await show(BudgetProvider, useBudgets);
  const [current] = state.budgets;
  await act(async () =>
    state.updateBudget({
      ...current,
      expenses: [
        {
          id: 'new',
          name: 'Rice',
          amount: 10,
          date: '1/2/2026',
          isoDate: '2026-01-02',
          description: 'Big bag',
          category: 'Groceries',
        },
        { ...current.expenses[0], amount: 40 },
      ],
    }),
  );
  expect(mocked.createExpense).toHaveBeenCalledTimes(1);
  expect(mocked.createExpense).toHaveBeenCalledWith(
    '1',
    expect.objectContaining({ expense_date: '2026-01-02', details: 'Big bag' }),
  );
  expect(mocked.updateExpense).toHaveBeenCalledTimes(1);
  expect(mocked.updateExpense).toHaveBeenCalledWith(
    '1',
    '9',
    expect.objectContaining({ amount: 40, expense_date: '2026-12-16' }),
  );
  expect(mocked.deleteExpense).not.toHaveBeenCalled();
  expect(mocked.updateBudget).not.toHaveBeenCalled();
});

test("Today's Schedule sends edits and deletes to the API", async () => {
  mocked.deleteEvent
    .mockRejectedValueOnce(offline)
    .mockResolvedValueOnce(undefined);
  await show(EventsProvider, useEvents, <TodaysSchedule />);
  const press = async (label: string) => {
    const nodes = tree.root.findAll(
      n =>
        typeof n.props.onPress === 'function' &&
        n.findAll(c => c.props.children === label).length > 0,
    );
    await act(async () => nodes[nodes.length - 1].props.onPress());
  };
  await press('View');
  const trash = () =>
    tree.root.findAll(
      n =>
        typeof n.props.onPress === 'function' &&
        n.findAll(c => /trash/.test(String(c.props.name))).length > 0,
    );
  await act(async () => trash().pop()!.props.onPress());
  await press('Delete');
  expect(mocked.deleteEvent).toHaveBeenCalledWith(5);
  expect(state.events).toHaveLength(1); // put back after the failure
  await act(async () =>
    state.updateEventItem(state.events[0], {
      name: 'Brunch',
      description: '',
      category: 'Family',
    }),
  );
  expect(mocked.updateEvent).toHaveBeenCalledWith(
    5,
    expect.objectContaining({ name: 'Brunch' }),
  );
});

test('editing a closed chore keeps it closed and keeps its due date', async () => {
  mocked.updateChore.mockResolvedValue({ ...chore, title: 'Plates' });
  await show(ChoreProvider, useChores);
  const item = state.chores[0];
  await act(async () => tree.unmount());
  await show(
    ChoreProvider,
    useChores,
    <Chores
      route={{ params: { editItem: item } }}
      navigation={{ setParams: jest.fn(), navigate: jest.fn() }}
    />,
  );
  const save = tree.root.findAll(
    n =>
      typeof n.props.onPress === 'function' &&
      n.findAll(c => /^(Save|Update)/.test(String(c.props.children))).length >
        0,
  );
  await act(async () => save[save.length - 1].props.onPress());
  expect(mocked.updateChore).toHaveBeenCalledWith(
    '3',
    expect.objectContaining({
      status: 'closed',
      due_date: '2026-12-20',
      due_time: '18:00',
    }),
  );
});

test('a refused chore change is undone and shows the API reason', async () => {
  mocked.toggleChore.mockRejectedValue(
    new ApiError('Nope', 403, { detail: 'Nope' }),
  );
  await show(ChoreProvider, useChores);
  await act(async () => state.toggleStatus('3'));
  expect(state.chores[0].status).toBe('closed');
  expect(Alert.alert).toHaveBeenCalledWith('Chore Not Updated', 'Nope');
});
