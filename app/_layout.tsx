import { useCallback, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import * as Notifications from 'expo-notifications';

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

  // Membaca screen dari payload notifikasi dan kembali ke home jika tidak valid.
  const routeFromNotification = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) return;

      const data = response.notification.request.content.data;
      const targetScreen =
        typeof data?.screen === 'string' && data.screen.trim()
          ? data.screen.trim()
          : '/';

      router.push(
        targetScreen as Parameters<typeof router.push>[0],
      );
    },
    [router],
  );

  useEffect(() => {
    if (isLoading) return;

    const isOnLoginScreen = segments[0] === 'login';
    if (!user && !isOnLoginScreen) {
      router.replace('/login');
    } else if (user && isOnLoginScreen) {
      router.replace('/');
    }
  }, [isLoading, router, segments, user]);

  useEffect(() => {
    // Cold-start: buka layar tujuan jika aplikasi diluncurkan dari ketukan notifikasi.
    void Notifications.getLastNotificationResponseAsync()
      .then(routeFromNotification)
      .catch((error: unknown) => {
        console.warn('Gagal membaca respons notifikasi awal:', error);
      });

    // Foreground: log konten notifikasi saat diterima sementara aplikasi aktif.
    const notificationListener =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log(
          'Foreground notification:',
          notification.request.content,
        );
      });

    // Background/tray: arahkan pengguna ke layar dari payload saat notifikasi diketuk.
    const responseListener =
      Notifications.addNotificationResponseReceivedListener(
        routeFromNotification,
      );

    // Cleanup wajib untuk mencegah listener aktif setelah layar root dilepas.
    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, [routeFromNotification]);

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
      <Stack.Screen name="notifications" options={{ title: 'Notifikasi' }} />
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