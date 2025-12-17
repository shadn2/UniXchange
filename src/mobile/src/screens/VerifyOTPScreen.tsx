import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput, Button, Text, Snackbar } from 'react-native-paper';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { AuthStackParamList } from '../navigation/types';
import * as authAPI from '../api/auth';
import { useAuthStore } from '../store/authStore';

type VerifyOTPScreenProps = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'VerifyOTP'>;
  route: RouteProp<AuthStackParamList, 'VerifyOTP'>;
};

export default function VerifyOTPScreen({ navigation, route }: VerifyOTPScreenProps) {
  const { email } = route.params;
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const { setUser } = useAuthStore();

  const handleVerify = async () => {
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await authAPI.verifyEmail({ email, otp });
      // Update auth store - this will trigger navigation to main app
      setUser(response.user);
      setSuccess('Email verified successfully!');
    } catch (err: any) {
      const message = err.response?.data?.message || 'Verification failed';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResending(true);
    setError('');
    setSuccess('');

    try {
      await authAPI.resendOTP({ email });
      setSuccess('New verification code sent to your email');
      setOtp('');
    } catch (err: any) {
      const message = err.response?.data?.message || 'Failed to resend code';
      setError(message);
    } finally {
      setResending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text variant="headlineLarge" style={styles.title}>
            Verify Email
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Enter the 6-digit code sent to
          </Text>
          <Text variant="bodyLarge" style={styles.email}>
            {email}
          </Text>

          <TextInput
            label="Verification Code"
            value={otp}
            onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, ''))}
            mode="outlined"
            keyboardType="number-pad"
            maxLength={6}
            style={styles.input}
            disabled={loading || resending}
            placeholder="000000"
          />

          <Button
            mode="contained"
            onPress={handleVerify}
            loading={loading}
            disabled={loading || resending}
            style={styles.button}
          >
            Verify
          </Button>

          <View style={styles.resendContainer}>
            <Text variant="bodyMedium" style={styles.resendText}>
              Didn't receive the code?
            </Text>
            <Button
              mode="text"
              onPress={handleResendOTP}
              loading={resending}
              disabled={loading || resending}
              compact
            >
              Resend
            </Button>
          </View>

          <Button
            mode="text"
            onPress={() => navigation.navigate('Login')}
            disabled={loading || resending}
            style={styles.backButton}
          >
            Back to Login
          </Button>
        </View>
      </ScrollView>

      <Snackbar
        visible={!!error}
        onDismiss={() => setError('')}
        duration={4000}
        action={{
          label: 'Dismiss',
          onPress: () => setError(''),
        }}
      >
        {error}
      </Snackbar>

      <Snackbar
        visible={!!success}
        onDismiss={() => setSuccess('')}
        duration={4000}
      >
        {success}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 4,
    textAlign: 'center',
    opacity: 0.6,
  },
  email: {
    marginBottom: 32,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  input: {
    marginBottom: 16,
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 8,
  },
  button: {
    marginTop: 8,
    paddingVertical: 6,
  },
  resendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  resendText: {
    opacity: 0.6,
  },
  backButton: {
    marginTop: 8,
  },
});
