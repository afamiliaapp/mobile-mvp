import { StyleSheet, Text, TextInput, TouchableOpacity, View, Alert } from 'react-native';
import React, { useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as authService from '../services/authService';

const OTP_LENGTH = 6;

export default function OtpVerification() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const email = route.params?.email || '';
  const isResetFlow = !!route.params?.isResetFlow;

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = digits.join('');
    if (code.length < OTP_LENGTH) {
      Alert.alert('Invalid Code', `Please enter the ${OTP_LENGTH}-digit OTP code.`);
      return;
    }
    setSubmitting(true);
    try {
      if (isResetFlow) {
        const res = await authService.verifyResetOtp(email, code);
        navigation.navigate('ForgotPassword2', {
          email,
          resetToken: res.reset_token,
        });
      } else {
        await authService.verifyOtp(email, code);
        navigation.navigate('SuccessScreen');
      }
    } catch (err: any) {
      Alert.alert('Verification Failed', err?.message || 'Invalid or expired OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    try {
      if (isResetFlow) {
        await authService.forgotPassword(email);
      } else {
        await authService.resendOtp(email);
      }
      Alert.alert('OTP Sent', 'Please check your email for a new code.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not resend OTP');
    }
  };
  return (
    <SafeAreaView>
      <View style={styles.container}>
        <View style={styles.titlebox}>
          <Text style={styles.title}>OTP verification</Text>
          <Text style={styles.subtitle}>Verify your account</Text>
          <View style={styles.slideline}></View>
        </View>

        <View style={styles.otpbox}>
          <Text style={styles.otptext}>
            Let's Please enter the verification code we sent to your mobile
            (+234 545*****)or email ({email || 'almal*****@example.com'}).
          </Text>

          <View style={styles.otpPinBox}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={el => {
                  inputRefs.current[index] = el;
                }}
                style={[styles.otpPin, { textAlign: 'center', fontSize: 18 }]}
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                onChangeText={val => handleDigitChange(index, val)}
              />
            ))}
          </View>
          <View>
            <Text style={styles.otpcodetxt}>
              Resend Code(0:02s) Didn't receive the code?{' '}
              <Text style={styles.otpResendtxt} onPress={handleResend}>
                Click to Resend
              </Text>
            </Text>
          </View>

          <TouchableOpacity
            style={styles.continuebtn}
            onPress={handleVerify}
            disabled={submitting}
          >
            <Text style={styles.continuebtntext}>
              {submitting ? 'Verifying...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    height: '100%',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 40,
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
  otpbox: {
    height: 228,

    marginTop: 60,
  },
  otptext: {
    fontSize: 12,
    color: '#6C7278',
    lineHeight: 20,
  },
  otpPinBox: {
    height: 48,
    flex: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20,
  },

  otpPin: {
    height: 48,
    width: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EDF1F3',
  },
  otpcodetxt: {
    fontSize: 12,
    color: '#6C7278',
    textAlign: 'center',

    marginTop: 20,
  },
  otpResendtxt: {
    color: '#2C247A',
  },

  continuebtn: {
    height: 48,
    backgroundColor: '#2C247A',
    borderRadius: 10,
    flex: 0,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  continuebtntext: {
    fontSize: 16,
    color: '#fff',
  },
});
