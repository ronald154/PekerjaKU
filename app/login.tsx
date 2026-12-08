import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { authError, signIn, signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [callsign, setCallsign] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const isConfigured = isSupabaseConfigured();

  const handleAuth = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMessage('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Kata sandi harus terdiri dari minimal 6 karakter.');
      return;
    }
    if (isRegistering && !callsign.trim()) {
      setErrorMessage('Nama pekerja wajib diisi untuk pendaftaran.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegistering) {
        const signedIn = await signUp(normalizedEmail, password, callsign);
        if (!signedIn) {
          setSuccessMessage(
            'Akun berhasil dibuat. Periksa email untuk konfirmasi, lalu masuk ke PekerjaKU.',
          );
        }
      } else {
        await signIn(normalizedEmail, password);
      }
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Autentikasi gagal. Silakan coba kembali.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>PekerjaKU</Text>
        <Text style={styles.subtitle}>Temukan peluang, bangun kepercayaan.</Text>
        <View style={styles.card}>
          <Text style={styles.title}>
            {isRegistering ? 'Buat akun pekerja' : 'Selamat datang kembali'}
          </Text>
          <Text style={styles.description}>
            {isRegistering
              ? 'Daftar untuk memasang dan mengelola lowongan.'
              : 'Masuk untuk melihat dan mengelola lowongan komunitas.'}
          </Text>

          {isRegistering && (
            <TextInput
              accessibilityLabel="Nama pekerja"
              style={styles.input}
              placeholder="Nama pekerja"
              value={callsign}
              onChangeText={setCallsign}
              autoCapitalize="words"
              editable={!isSubmitting}
              returnKeyType="next"
            />
          )}
          <TextInput
            accessibilityLabel="Email"
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            editable={!isSubmitting}
            returnKeyType="next"
          />
          <TextInput
            accessibilityLabel="Kata sandi"
            style={styles.input}
            placeholder="Kata sandi (minimal 6 karakter)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={isRegistering ? 'new-password' : 'current-password'}
            editable={!isSubmitting}
            onSubmitEditing={handleAuth}
          />

          {(authError || errorMessage) && (
            <Text accessibilityRole="alert" style={styles.error}>
              {errorMessage || authError}
            </Text>
          )}
          {successMessage && <Text style={styles.success}>{successMessage}</Text>}
          {!isConfigured && (
            <Text style={styles.setupNotice}>
              Supabase belum dikonfigurasi. Salin .env.example menjadi .env, isi URL dan
              anon key dari proyek Supabase, lalu mulai ulang Expo.
            </Text>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            style={[styles.primaryButton, (!isConfigured || isSubmitting) && styles.disabled]}
            onPress={handleAuth}
            disabled={!isConfigured || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                {isRegistering ? 'Daftar' : 'Masuk'}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setIsRegistering((current) => !current);
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            disabled={isSubmitting}
          >
            <Text style={styles.toggleText}>
              {isRegistering
                ? 'Sudah punya akun? Masuk'
                : 'Belum punya akun? Daftar sebagai pekerja'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  brand: {
    color: '#1A1A1A',
    fontSize: 34,
    fontWeight: '800',
  },
  subtitle: {
    color: '#666666',
    fontSize: 15,
    marginTop: 6,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  title: {
    color: '#1A1A1A',
    fontSize: 22,
    fontWeight: '700',
  },
  description: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    marginTop: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D8E0EA',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1A1A1A',
    fontSize: 15,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  error: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 12,
  },
  success: {
    color: '#16803C',
    fontSize: 13,
    marginBottom: 12,
  },
  setupNotice: {
    backgroundColor: '#FFF7E6',
    borderRadius: 8,
    color: '#7A4E00',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
    padding: 12,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#0066FF',
    borderRadius: 10,
    minHeight: 48,
    justifyContent: 'center',
    marginTop: 4,
  },
  disabled: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  toggleText: {
    color: '#0066FF',
    fontSize: 14,
    fontWeight: '600',
    paddingTop: 18,
    textAlign: 'center',
  },
});
