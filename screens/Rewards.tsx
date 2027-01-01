import {
  Image,
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  Alert,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import RewardsBar from '../components/RewardsBar';
import AppContainer from '../components/AppContainer';
import BackButton from '../components/BackButton';
import ThemedText from '../components/ThemedText';
import * as featuresService from '../services/featuresService';
import { fromServerTime } from '../utils/dates';

export default function Rewards() {
  const [activeTab, setActiveTab] = useState('tier');
  // 'activity' or 'tier'
  const [summary, setSummary] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [tierList, setTierList] = useState<any[]>([]);

  const loadRewards = async () => {
    try {
      const [sumRes, actRes, tiersRes, badgesRes] = await Promise.all([
        featuresService.getRewardsSummary(),
        featuresService.getRewardActivities(),
        featuresService.getRewardTiers(),
        featuresService.getBadges(),
      ]);
      setSummary(sumRes);
      setActivities(
        actRes.map((a: any) => ({
          id: a.id,
          title: a.description,
          time: a.created_at ? fromServerTime(a.created_at).toLocaleDateString() : '',
          points: `${a.points >= 0 ? '+' : ''}${a.points} Points`,
        })),
      );
      // The cheapest badge belongs to the first tier, and so on.
      setTierList(
        tiersRes.map((tier: any, index: number) => ({
          id: tier.id,
          title: tier.name,
          points: tier.min_points,
          requirements: [`Reach ${tier.min_points} reward points`],
          badge: badgesRes[index],
        })),
      );
    } catch (err) {
      console.error('Failed to load rewards', err);
    }
  };

  useEffect(() => {
    loadRewards();
  }, []);

  const handleClaimBadge = async (badgeId: number) => {
    try {
      await featuresService.claimBadge(badgeId);
      Alert.alert('Reward Claimed', 'Badge claimed successfully!');
      await loadRewards();
    } catch (err: any) {
      Alert.alert('Claim Failed', err?.message || 'Unable to claim badge');
    }
  };

  const confirmClaim = (badge: any) => {
    if (displayPoints < badge.points_cost) {
      Alert.alert(
        badge.name,
        `You need ${badge.points_cost - displayPoints} more points for this badge.`,
      );
      return;
    }
    Alert.alert(badge.name, `Spend ${badge.points_cost} points on this badge?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Claim', onPress: () => handleClaimBadge(badge.id) },
    ]);
  };

  const displayPoints = summary ? summary.user_points : 0;
  const currentTierOrder = summary?.current_tier?.sort_order ?? 1;
  const totalTiers = tierList.length;
  const pointsToNext = summary?.points_to_next_tier ?? 0;
  const tierStart = summary?.current_tier?.min_points ?? 0;
  const tierEnd = summary?.next_tier?.min_points;
  const progress =
    !summary || tierEnd === undefined
      ? summary
        ? 100
        : 0
      : Math.min(
          100,
          Math.max(
            0,
            ((displayPoints - tierStart) / (tierEnd - tierStart)) * 100,
          ),
        );

  return (
    <AppContainer>
      <View style={styles.container1}>
        <RewardsBar />
        <BackButton />
      </View>

      <View style={styles.rewardheroImg}>
        <View>
          <Image
            source={require('../assets/rewardimg.png')}
            style={styles.rewardimg}
          />
        </View>

        <View style={styles.rewardpoints}>
          <View style={styles.rewardpointsbox}>
            <Image
              source={require('../assets/goldencoin.png')}
              style={styles.coin}
            />

            <ThemedText variant="title" style={styles.cointext}>
              {displayPoints}
            </ThemedText>
          </View>
          <View>
            <ThemedText style={styles.cointext2} variant="body">
              Total Points Tier {currentTierOrder}/{totalTiers}
            </ThemedText>
          </View>
        </View>

        <View>
          <Image
            source={require('../assets/rewardimg.png')}
            style={styles.rewardimg2}
          />
        </View>
      </View>

      <View style={styles.container2}>
        <View style={styles.progressbox}>
          <View>
            <ThemedText style={styles.progresstext1} variant="title">
              You've Earned {displayPoints} Points
            </ThemedText>
            <ThemedText style={styles.progresstext1} variant="body">
              {pointsToNext} Points to next tier
            </ThemedText>
          </View>

          <View style={styles.progressbar}>
            <View
              style={[styles.progressbar2, { width: `${progress}%` }]}
            ></View>
          </View>
        </View>

        {/* TOGGLE SECTION */}
        <View style={styles.activitybox}>
          {/* Recent Activity */}
          <Pressable
            style={[
              styles.activitybox2,
              activeTab === 'activity' && styles.activeLeft,
            ]}
            onPress={() => setActiveTab('activity')}
          >
            <ThemedText
              variant="body"
              style={activeTab === 'activity' && styles.activeText}
            >
              Recent activity
            </ThemedText>
          </Pressable>

          {/* Progress Tier */}
          <Pressable
            style={[
              styles.activitybox3,
              activeTab === 'tier' && styles.activeRight,
            ]}
            onPress={() => setActiveTab('tier')}
          >
            <ThemedText style={[activeTab === 'tier' && styles.activeText]}>
              Progress Tier
            </ThemedText>
          </Pressable>
        </View>

        {/* CONDITIONAL CONTENT */}
        {activeTab === 'activity' ? (
          <ScrollView
            style={styles.recentscroll}
            showsVerticalScrollIndicator={false}
          >
            {activities.map(item => (
              <View key={item.id} style={styles.recentsbox}>
                <View style={styles.recentsbox1}>
                  <ThemedText variant="title">{item.title}</ThemedText>
                  <ThemedText variant="body">{item.time}</ThemedText>
                </View>

                <View style={styles.recentsbox2}>
                  <ThemedText style={styles.recentsbox2text}>
                    {item.points}
                  </ThemedText>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          <ScrollView
            style={styles.progressscroll}
            showsVerticalScrollIndicator={false}
          >
            {tierList.map(tier => {
              const { badge } = tier;
              return (
                <Pressable
                  key={tier.id}
                  style={styles.progressbox2}
                  onPress={() => badge && !badge.claimed && confirmClaim(badge)}
                >
                  <ThemedText style={styles.tiertitle} variant="title">
                    {tier.title}
                  </ThemedText>

                  <View style={styles.requirmentbox}>
                    <ThemedText
                      style={styles.requirmentpointstxt}
                      variant="title"
                    >
                      Unlock requirement ({tier.points} pts):
                    </ThemedText>

                    <View style={styles.requirmentpointstxt2box}>
                      {tier.requirements.map((req, index) => (
                        <ThemedText
                          key={index}
                          style={styles.requirmentpointstxt2}
                          variant="body"
                        >
                          {'\u2022'} {req}
                        </ThemedText>
                      ))}
                    </View>

                    {badge && (
                      <ThemedText>
                        Reward: {badge.name}{' '}
                        {badge.claimed
                          ? '(claimed)'
                          : `(tap to claim for ${badge.points_cost} points)`}
                      </ThemedText>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  recentscroll: {
    marginTop: 20,
    paddingBottom: 30,

    height: '30%',
  },

  progressscroll: {
    marginTop: 20,

    height: '30%',
  },
  container1: {
    paddingHorizontal: 20,

    paddingTop: 5,
  },
  container2: {
    flex: 1,
    paddingHorizontal: 20,
  },

  rewardheroImg: {
    paddingVertical: 20,
    flex: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center',
  },

  rewardimg: {
    height: 200,
    width: 150,
    position: 'absolute',
    left: -25,
    top: -70,
  },
  rewardimg2: {
    height: 200,
    width: 150,
    position: 'absolute',
    right: 0,
    top: -70,
  },

  rewardpoints: {
    height: 70,
    width: 82,
  },

  rewardpointsbox: {
    flex: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },

  coin: {
    height: 22,
    width: 22,
    marginRight: 7,
  },
  cointext: {
    fontSize: 29,
    fontWeight: 'bold',
  },

  cointext2: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 5,
  },
  progressbox: {
    height: 73,
    padding: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 20,
    borderColor: '#E2E8F9',
  },

  progresstext1: {
    fontSize: 10,
  },

  progressbar: {
    height: 8,
    width: '70%',
    borderRadius: 5,
    borderWidth: 1,
    marginTop: 10,
  },
  progressbar2: {
    height: 6,
    width: '20%',
    borderRadius: 5,
    borderWidth: 1,

    backgroundColor: '#2C247A',
  },

  activitybox: {
    height: 41,
    borderWidth: 1,
    marginTop: 20,
    borderRadius: 6,
    flex: 0,
    flexDirection: 'row',
    borderColor: '#E2E8F9',
  },

  activitybox2: {
    height: '100%',
    width: '50%',
    borderWidth: 1,
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    borderColor: '#E2E8F9',
    flex: 0,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activitybox3: {
    height: '100%',
    width: '50%',
    borderWidth: 1,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    borderColor: '#E2E8F9',
    flex: 0,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  },

  activeLeft: {
    backgroundColor: '#2C247A',
  },

  activeRight: {
    backgroundColor: '#2C247A',
  },

  activeText: {
    color: '#FFF',
  },

  recentsbox: {
    height: 66,
    flex: 0,
    flexDirection: 'row',
    width: '100%',
    borderBottomWidth: 1,
    borderColor: '#E2E8F9',
    paddingBottom: 40,
  },

  recentsbox1: {
    width: '70%',
    height: 56,

    paddingVertical: 5,
    flex: 0,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },

  recentsbox2: {
    width: '30%',
    height: 56,

    flex: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recentsbox2text: {
    color: '#37BC12',
  },

  progressbox2: {
    height: 'auto',

    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F9',
    marginTop: 10,
    paddingBottom: 10,
  },

  tiertitle: {
    fontSize: 16,
    fontWeight: 'medium',
  },

  requirmentbox: {
    height: 'auto',
    marginTop: 25,
  },

  requirmentpointstxt: {
    fontSize: 14,
    fontWeight: 'medium',
  },

  requirmentpointstxt2: {
    fontSize: 12,
    fontWeight: 'medium',
  },

  requirmentpointstxt2box: {
    marginLeft: 20,
    marginVertical: 4,
  },
});
