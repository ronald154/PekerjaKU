import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProtectedNavigation />
    </AuthProvider>
  );
}

function ProtectedNavigation() {
  const { isLoading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const isOnLoginScreen = segments[0] === 'login';
    if (!user && !isOnLoginScreen) {
      router.replace('/login');
    } else if (user && isOnLoginScreen) {
      router.replace('/');
    }
  }, [isLoading, router, segments, user]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'PekerjaKU - Home' }} />
      <Stack.Screen name="login" options={{ title: 'Masuk ke PekerjaKU' }} />
      <Stack.Screen name="detail" options={{ title: 'Detail Pekerjaan' }} />
      <Stack.Screen name="device-access" options={{ title: 'Akses Perangkat' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    flex: 1,
    justifyContent: 'center',
  },
});