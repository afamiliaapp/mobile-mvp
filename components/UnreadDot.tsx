import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useUnread } from '../context/UnreadContext';

/** The red dot on the bell. Each screen that shows a bell checks again. */
export default function UnreadDot() {
  const { unread, refreshUnread } = useUnread();

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  return unread > 0 ? <View style={styles.dot} /> : null;
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: '#ED0D0D',
  },
});
