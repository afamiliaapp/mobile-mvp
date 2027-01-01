import React, { useContext } from 'react';
import { View, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

export default function AppContainer({ children }) {
  const { theme } = useContext(ThemeContext);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Heading bars are wrapped in this too. Without a minimum, tall content below
    // squeezes the bar and the back button covers the heading.
    minHeight: 44,
  },
});
