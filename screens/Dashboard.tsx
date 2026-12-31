import { ScrollView, StyleSheet, Text, View } from 'react-native';
import React from 'react';
import NotificationBar from '../components/NotificationBar';
import TodaysSchedule from '../components/TodaysSchedule';
import AppContainer from '../components/AppContainer';
import ThemedText from '../components/ThemedText';
import { useMeals } from '../context/MealContext';
import { useChores } from '../context/ChoreContext';
import { useBudgets } from '../context/BudgetContext';
import { useFamily } from '../context/FamilyContext';
import { useNavigation } from '@react-navigation/native';
import { toIsoDate, WEEKDAYS } from '../utils/dates';

export default function Dashboard() {
  const navigation = useNavigation<any>();
  const { members } = useFamily();
  const now = new Date();
  const todaysMeals = useMeals().meals.filter(
    m => m.day === WEEKDAYS[now.getDay()],
  );
  const doneMeals = todaysMeals.filter(m => m.selected).length;
  const totalMeals = todaysMeals.length;
  const todaysChores = useChores().chores.filter(
    c => c.isoDueDate === toIsoDate(now),
  );
  const doneChores = todaysChores.filter(c => c.status === 'closed').length;
  const totalChores = todaysChores.length;
  const { budgets } = useBudgets();
  const totalBudgets = budgets.length;

  return (
    <AppContainer>
      <View style={styles.container}>
        <NotificationBar />

        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.statbox}>
            <Text style={styles.statlabel}>
              Statistics
            </Text>
            {/**FIRST ROW */}
            <View style={styles.activitybox}>
              <View style={styles.activitybox2}>
                <Text style={styles.activitytext1}>Members</Text>
                <Text style={styles.activitytext2}>{members.length}</Text>
                <ThemedText
                  style={styles.activitytext3}
                  onPress={() => navigation.navigate('Family')}
                >
                  View
                </ThemedText>
              </View>
              <View style={styles.activitybox2}>
                <Text style={styles.activitytext1}>Today’s chores</Text>
                <Text style={styles.activitytext2}>
                  {doneChores}/{totalChores}
                </Text>
                <Text
                  style={styles.activitytext3}
                  onPress={() => navigation.navigate('Chores')}
                >
                  View
                </Text>
              </View>
            </View>

            {/**SECOND ROW */}
            <View style={styles.activitybox}>
              <View style={styles.activitybox2}>
                <Text style={styles.activitytext1}>Budget</Text>
                <Text style={styles.activitytext2}>{totalBudgets}</Text>
                <Text
                  style={styles.activitytext3}
                  onPress={() => navigation.navigate('Expenses')}
                >
                  View
                </Text>
              </View>
              <View style={styles.activitybox2}>
                <Text style={styles.activitytext1}>Today’s meals</Text>
                <Text style={styles.activitytext2}>
                  {doneMeals}/{totalMeals}
                </Text>
                <Text
                  style={styles.activitytext3}
                  onPress={() => navigation.navigate('Meal')}
                >
                  View
                </Text>
              </View>
            </View>
          </View>

          <TodaysSchedule />
        </ScrollView>
      </View>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 0,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    height: '100%',
  },
  statbox: {
    marginTop: 30,
    backgroundColor: '#EAE9F2',
    height: 254,
    borderRadius: 15,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  statlabel: {
    fontSize: 18,
    fontWeight: 600,
  },

  activitybox: {
    flex: 0,
    flexDirection: 'row',
    marginTop: 6,
    justifyContent: 'space-between',
  },

  activitybox2: {
    width: '45%',

    backgroundColor: '#fff',
    borderRadius: 7,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  activitytext1: {
    fontSize: 14,
    marginBottom: 4,
  },
  activitytext2: {
    fontSize: 20,
    marginBottom: 4,
    fontWeight: 600,
  },
  activitytext3: {
    fontSize: 10,
    marginBottom: 4,
  },
});
