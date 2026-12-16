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
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as authService from '../services/authService';

export default function ForgotPassword() {
  const navigation = useNavigation<any>();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleContinue = async () => {
    if (!email.trim()) {
      Alert.alert('Missing Email', 'Please enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.forgotPassword(email.trim());
      navigation.navigate('OtpVerification', {
        email: email.trim(),
        isResetFlow: true,
      });
    } catch (err: any) {
      Alert.alert('Request Failed', err?.message || 'Unable to send reset code');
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

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backArrow}
          >
            <Ionicons name="arrow-back" size={18} color="#2C247A" />
          </TouchableOpacity>

          <View style={styles.slideline}></View>
        </View>
        <View style={styles.inputbox1}>
          <Text style={styles.inputtext1}>Email</Text>{' '}
          <TextInput
            placeholder="Enter email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{
              height: 46,
              borderWidth: 1,
              borderColor: '#E2E8F9',
              borderRadius: 10,
              paddingHorizontal: 14,
            }}
          />
        </View>

        <View style={styles.backbtn}>
          <TouchableOpacity
            onPress={handleContinue}
            disabled={submitting}
            style={styles.backbtnTouchable}
          >
            <Text style={styles.backbtntext}>
              {submitting ? 'Sending...' : 'Continue'}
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
  backArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    elevation: 2,
    marginVertical: 5, // subtle shadow on Android
  },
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
    fontWeight: '700',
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
    fontWeight: '600',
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
    marginTop: 15,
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
    marginRight: 5,
  },
  signintxt2: {
    fontSize: 12,
    color: '#2C247A',
    fontWeight: '600',
  },
});
