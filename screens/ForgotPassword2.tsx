import {
  StyleSheet,
  Text,
  TextInput,
  View,
  TouchableOpacity,
  Alert,
} from 'react-native';
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackButton from '../components/BackButton';
import { useNavigation, useRoute } from '@react-navigation/native';
import PasswordInput from '../components/PasswordInput';
import * as authService from '../services/authService';

export default function ForgotPassword2() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const email = route.params?.email || '';
  const resetToken = route.params?.resetToken || '';
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleReset = async () => {
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('Invalid Password', 'Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword(email, resetToken, newPassword);
      navigation.navigate('SuccessScreen2');
    } catch (err: any) {
      Alert.alert('Reset Failed', err?.message || 'Unable to reset password');
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <SafeAreaView>
      <View style={styles.container}>
        <View style={styles.titlebox}>
          <Text style={styles.title}>Forgot password</Text>
          <Text style={styles.subtitle}>Forgot your password</Text>
          <BackButton />
          <View style={styles.slideline}></View>
        </View>
        <View style={styles.inputbox1}>
          {' '}
          <PasswordInput label="New Password" onChange={setNewPassword} />
        </View>

        <View style={styles.backbtn}>
          <TouchableOpacity
            onPress={handleReset}
            disabled={submitting}
            style={styles.backbtnTouchable}
          >
            <Text style={styles.backbtntext}>
              {submitting ? 'Updating...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.signinbox}>
          <Text style={styles.signintxt}>Remember Password?</Text>{' '}
          <TouchableOpacity onPress={() => navigation.navigate('Signin')}>
            <Text style={styles.signintxt2}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    height: '100%',
    paddingHorizontal: 24,
    width: '100%',
    paddingVertical: 40,
    backgroundColor: '#fff',
  },

  titlebox: {
    height: 90,
  },
  title: {
    color: '#1B1C1E',
    fontSize: 32,
    fontWeight: 700,
  },
  subtitle: {
    color: '#999999',
    fontSize: 14,
    marginTop: 20,
    marginBottom: 5,
  },
  slideline: {
    width: 50,
    height: 4,
    backgroundColor: '#2C247A',
    marginTop: 10,
    borderRadius: 20,
  },
  inputbox1: {
    marginTop: 100,
  },
  inputtext1: {
    marginBottom: 10,
    fontSize: 12,
    color: '#6C7278',
  },
  backbtn: {
    height: 48,
    marginTop: 10,

    width: '100%',
  },

  backbtntext: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 600,
  },
  backbtnTouchable: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    height: 48,
    backgroundColor: '#2C247A',
    width: '100%',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  signinbox: {
    flex: 0,
    flexDirection: 'row',
    top: '55%',
    justifyContent: 'center',
  },
  signintxt: {
    fontSize: 12,
    color: '#6C7278',
  },
  signintxt2: {
    fontSize: 12,
    color: '#2C247A',
  },
});
