import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';
import React, { useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackButton from '../components/BackButton';
import Icon from 'react-native-vector-icons/Feather';
import AppContainer from '../components/AppContainer';
import ThemedText from '../components/ThemedText';
import * as featuresService from '../services/featuresService';
import { showSaveError } from '../utils/showSaveError';
import { fromServerTime } from '../utils/dates';
import { useUnread } from '../context/UnreadContext';

export default function Notificationpage() {
  const [showMore, setShowMore] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const { unread, setUnread, refreshUnread } = useUnread();

  useEffect(() => {
    featuresService
      .getNotifications()
      .then(res => {
        const mapped = (res.items || []).map(item => ({
          id: item.id,
          title: item.title,
          subtitle: item.subtitle || '',
          date: item.created_at
            ? fromServerTime(item.created_at).toLocaleString()
            : '',
          is_read: item.is_read,
        }));
        setNotifications(mapped);
        setUnread(res.unread_count);
      })
      .catch(err => console.error('Failed to load notifications', err));
  }, [setUnread]);

  const handleMarkRead = async (id: number) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, is_read: true } : n)),
    );
    try {
      await featuresService.markNotificationRead(id);
      refreshUnread();
    } catch (err) {
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: false } : n)),
      );
      showSaveError('Notification Not Updated', err);
    }
  };

  const handleMarkAllRead = async () => {
    const previous = notifications;
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    try {
      await featuresService.markAllNotificationsRead();
      setUnread(0);
    } catch (err) {
      setNotifications(previous);
      showSaveError('Notifications Not Updated', err);
    }
  };

  // Show only first 3 unless "Show more" is clicked
  const displayedNotifications = showMore
    ? notifications
    : notifications.slice(0, 3);
  return (
    <AppContainer>
      <View style={styles.container}>
        <ThemedText variant="title" style={styles.notifytxt}>
          Notification
        </ThemedText>

        <View style={styles.topRow}>
          <BackButton />
          {unread > 0 && (
            <TouchableOpacity onPress={handleMarkAllRead}>
              <ThemedText style={styles.markAll}>Mark all as read</ThemedText>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.notificationbox}
        >
          {displayedNotifications.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.notificationbox2}
              onPress={() => !item.is_read && handleMarkRead(item.id)}
              activeOpacity={0.8}
            >
              <ThemedText
                variant="title"
                style={[styles.title, !item.is_read && styles.unreadTitle]}
              >
                {!item.is_read && <Text style={styles.unreadDot}>● </Text>}
                {item.title}
              </ThemedText>
              <ThemedText style={styles.subtitle}>{item.subtitle}</ThemedText>
              <ThemedText style={styles.notedate}>{item.date}</ThemedText>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {notifications.length > 3 && (
          <View style={styles.schedulebox5}>
            <TouchableOpacity
              style={styles.scheduleviewbtn2}
              onPress={() => setShowMore(!showMore)}
            >
              <ThemedText variant="title" style={styles.scheduleviewtxt2}>
                {showMore ? 'Show less' : 'Show more'}
              </ThemedText>
              <Icon
                name={showMore ? 'chevron-up' : 'chevron-down'}
                size={12}
                color="#999999"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    height: '100%',
  },
  notifytxt: {
    fontSize: 28,
    fontWeight: 700,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  markAll: {
    fontSize: 12,
    fontWeight: 500,
  },
  unreadTitle: {
    fontWeight: 700,
  },
  unreadDot: {
    fontSize: 10,
    color: '#ED0D0D',
  },

  notificationbox: {
    height: '80%',
    marginTop: 10,
  },
  notificationbox2: {
    height: 98,
    marginTop: 20,
    borderBottomWidth: 1,
    borderBlockColor: '#E2E8F9',
    padding: 8,
  },

  title: {
    fontSize: 14,
    fontWeight: 500,
  },

  subtitle: {
    fontSize: 14,
    fontWeight: 500,

    marginVertical: 8,
  },
  notedate: {
    fontSize: 12,
    fontWeight: 400,

    marginTop: 2,
  },
  schedulebox5: {
    width: '100%',
    height: '10%',
    flex: 0,

    alignItems: 'center',

    paddingTop: 15,
  },
  scheduleviewbtn2: {
    flex: 0,
    flexDirection: 'row',
    height: 22,
    width: 88,
    borderWidth: 1,
    borderColor: '#E2E8F9',
    borderRadius: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  scheduleviewtxt2: {
    fontSize: 10,

    fontWeight: 400,
  },
});
