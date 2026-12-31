import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import FamilyManagementBar from '../components/FamilyManagementBar';

import MemberList from '../components/MemberList';
import AppContainer from '../components/AppContainer';
import ThemedText from '../components/ThemedText';
import ThemedTextInput from '../components/ThemedTextInput';
import BackButton from '../components/BackButton';
import { useFocusEffect } from '@react-navigation/native';
import { useFamily } from '../context/FamilyContext';

export default function Family() {
  const { spaceName: savedName, renameSpace, isManager } = useFamily();
  const [spaceName, setSpaceName] = useState(savedName);

  useEffect(() => setSpaceName(savedName), [savedName]);

  const saveName = async () => {
    const name = spaceName.trim();
    if (!name || name === savedName) {
      setSpaceName(savedName);
      return;
    }
    await renameSpace(name);
  };

  // Leaving the screen with the keyboard still open saves too.
  const latestSave = useRef(saveName);
  latestSave.current = saveName;
  useFocusEffect(
    useCallback(
      () => () => {
        latestSave.current();
      },
      [],
    ),
  );

  return (
    <AppContainer>
      <View style={styles.container}>
        <FamilyManagementBar />

        <BackButton />

        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ marginBottom: 100 }}
        >
          <View style={styles.famname}>
            <ThemedText style={styles.famnametxt}>
              Family Circle name
            </ThemedText>
            <ThemedTextInput
              style={styles.input}
              placeholder="Enter text"
              value={spaceName}
              onChangeText={setSpaceName}
              onBlur={saveName}
              editable={isManager}
              returnKeyType="done"
            />
          </View>

          <MemberList />
        </ScrollView>
      </View>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 20,

    height: '100%',
  },

  famname: {},
  famnametxt: {
    fontSize: 12,
    fontWeight: 500,
    marginVertical: 5,
  },
  input: {
    borderWidth: 1,

    borderRadius: 10,
    padding: 10,
    fontSize: 16,
  },
});
