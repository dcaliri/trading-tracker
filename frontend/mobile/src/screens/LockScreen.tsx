import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const AUTH_ENABLED_KEY = 'auth_enabled';
const AUTH_TIMEOUT_KEY = 'auth_timeout';
const AUTH_PIN_KEY = 'auth_pin';
const AUTH_LAST_ACTIVE_KEY = 'auth_last_active';

async function getItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // ignore storage errors
  }
}

export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [authEnabled, setAuthEnabled] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'biometric' | 'pin'>('biometric');

  useEffect(() => {
    (async () => {
      const enabled = (await getItem(AUTH_ENABLED_KEY)) === 'true';
      setAuthEnabled(enabled);

      const lastActive = await getItem(AUTH_LAST_ACTIVE_KEY);
      const timeoutStr = await getItem(AUTH_TIMEOUT_KEY);
      const timeoutMs = timeoutStr ? Number(timeoutStr) : 60000;

      if (enabled && lastActive) {
        const elapsed = Date.now() - Number(lastActive);
        if (elapsed < timeoutMs && timeoutMs > 0) {
          onUnlock();
          return;
        }
      }

      if (!enabled) {
        onUnlock();
      }
    })();
  }, []);

  const authenticate = async () => {
    setError(null);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();

      if (hasHardware && enrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Unlock Trading Tracker',
          fallbackLabel: 'Use PIN',
        });

        if (result.success) {
          await setItem(AUTH_LAST_ACTIVE_KEY, String(Date.now()));
          onUnlock();
          return;
        }
      }
    } catch {
      // biometric not available
    }

    setMode('pin');
  };

  const handlePinSubmit = async () => {
    const stored = await getItem(AUTH_PIN_KEY);
    if (stored && pin === stored) {
      await setItem(AUTH_LAST_ACTIVE_KEY, String(Date.now()));
      onUnlock();
      return;
    }

    setError('Incorrect PIN');
    setPin('');
  };

  useEffect(() => {
    if (authEnabled) {
      authenticate();
    }
  }, [authEnabled]);

  const toggleAuth = async () => {
    const next = !authEnabled;
    setAuthEnabled(next);
    await setItem(AUTH_ENABLED_KEY, String(next));
    if (!next) {
      await setItem(AUTH_LAST_ACTIVE_KEY, String(Date.now()));
      onUnlock();
    }
  };

  const savePin = async () => {
    if (pin.length < 4) {
      Alert.alert('Invalid', 'PIN must be at least 4 digits');
      return;
    }
    await setItem(AUTH_PIN_KEY, pin);
    await setItem(AUTH_ENABLED_KEY, 'true');
    await setItem(AUTH_LAST_ACTIVE_KEY, String(Date.now()));
    setAuthEnabled(true);
    onUnlock();
  };

  if (mode === 'pin') {
    return (
      <View style={styles.page}>
        <Text style={styles.title}>Enter PIN</Text>
        <TextInput
          style={styles.input}
          value={pin}
          onChangeText={setPin}
          placeholder="****"
          secureTextEntry
          keyboardType="number-pad"
          maxLength={6}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <TouchableOpacity style={styles.primaryButton} onPress={handlePinSubmit}>
          <Text style={styles.primaryButtonText}>Unlock</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => setMode('biometric')}>
          <Text style={styles.secondaryButtonText}>Try biometric</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Trading Tracker</Text>
      <Text style={styles.subtitle}>Authentication required</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={authenticate}>
        <Text style={styles.primaryButtonText}>Unlock with biometrics</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryButton} onPress={() => setMode('pin')}>
        <Text style={styles.secondaryButtonText}>Use PIN</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tertiaryButton} onPress={toggleAuth}>
        <Text style={styles.tertiaryButtonText}>
          {authEnabled ? 'Disable lock' : 'Enable lock'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 18,
    textAlign: 'center',
  },
  error: {
    color: '#991b1b',
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
  },
  secondaryButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  secondaryButtonText: {
    color: '#475569',
    fontWeight: '800',
    fontSize: 15,
  },
  tertiaryButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    color: '#64748b',
    fontWeight: '700',
    fontSize: 13,
  },
});
