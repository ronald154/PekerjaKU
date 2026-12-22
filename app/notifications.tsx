import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import * as Notifications from "expo-notifications";
import * as Clipboard from "expo-clipboard";
import {
  fetchDevicePushToken,
  sendInstantLocalNotification,
  scheduleDelayedNotification,
  scheduleDailyNotification,
  cancelScheduledById,
  clearAllNotifications,
} from "../lib/notificationService";

// WAJIB di luar komponen agar banner & suara muncul saat aplikasi aktif (foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function NotificationsScreen() {
  const [scheduledId, setScheduledId] = useState<string | null>(null);
  const [expoPushToken, setExpoPushToken] = useState<string>("");
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [isLoadingToken, setIsLoadingToken] = useState<boolean>(false);

  const getErrorMessage = (error: unknown): string =>
    error instanceof Error
      ? error.message
      : "Terjadi kesalahan. Silakan coba kembali.";

  const handleInstant = async () => {
    try {
      await sendInstantLocalNotification(
        "Lowongan Baru Tersedia!",
        "Ketuk notifikasi ini untuk membuka halaman utama PekerjaKU.",
        "/"
      );
      Alert.alert("Berhasil", "Notifikasi instan telah dikirim.");
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  const handleDelayed = async () => {
    try {
      const id = await scheduleDelayedNotification(
        "Pengingat Lamaran PekerjaKU",
        "Jangan lupa cek status lamaran dan lowongan terbaru.",
        5,
        "/notifications"
      );
      setScheduledId(id);
      Alert.alert("Terjadwal", "Notifikasi akan muncul dalam 5 detik.");
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  const handleDaily = async () => {
    try {
      const id = await scheduleDailyNotification(
        "Pengingat Lowongan PekerjaKU",
        "Cek lowongan baru dan lanjutkan aktivitasmu hari ini.",
        7,
        0,
        "/notifications"
      );
      setScheduledId(id);
      Alert.alert(
        "Pengingat Harian",
        "Pengingat dijadwalkan setiap hari pukul 07:00."
      );
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  const handleCancelSpecific = async () => {
    if (!scheduledId) {
      Alert.alert("Info", "Tidak ada notifikasi terjadwal yang aktif.");
      return;
    }
    try {
      await cancelScheduledById(scheduledId);
      setScheduledId(null);
      Alert.alert("Dibatalkan", "Pengingat terjadwal berhasil dibatalkan.");
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllNotifications();
      setScheduledId(null);
      Alert.alert("Bersih", "Semua notifikasi terjadwal & tray telah dihapus.");
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  const handleRegisterPush = async () => {
    setIsLoadingToken(true);
    setTokenError(null);
    try {
      const result = await fetchDevicePushToken();
      if (result.token) {
        setExpoPushToken(result.token);
      } else {
        setTokenError(result.error);
      }
    } catch (error: unknown) {
      setTokenError(getErrorMessage(error));
    } finally {
      setIsLoadingToken(false);
    }
  };

  const handleCopyToken = async () => {
    if (!expoPushToken) {
      Alert.alert("Kosong", "Belum ada token untuk disalin.");
      return;
    }
    try {
      await Clipboard.setStringAsync(expoPushToken);
      Alert.alert("Disalin", "ExponentPushToken disalin ke clipboard.");
    } catch (error: unknown) {
      Alert.alert("Gagal", getErrorMessage(error));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Pusat Notifikasi</Text>

      <Text style={styles.sectionTitle}>1. Notifikasi Lokal & Terjadwal</Text>
      <Text style={styles.meta}>
        ID Terjadwal: {scheduledId ?? "Belum ada"}
      </Text>

      <TouchableOpacity style={styles.btnPrimary} onPress={handleInstant}>
        <Text style={styles.btnText}>Kirim Notifikasi Instan (Route ke Home)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnTeal} onPress={handleDelayed}>
        <Text style={styles.btnText}>Jadwalkan 5 Detik (Route ke Sini)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnTeal} onPress={handleDaily}>
        <Text style={styles.btnText}>Jadwalkan Pengingat Harian (07:00)</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnAmber} onPress={handleCancelSpecific}>
        <Text style={styles.btnText}>Batalkan Notifikasi Terjadwal</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnDanger} onPress={handleClearAll}>
        <Text style={styles.btnText}>Hapus Semua Notifikasi</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>2. Remote Push & Token</Text>
      <TouchableOpacity
        style={styles.btnDark}
        onPress={handleRegisterPush}
        disabled={isLoadingToken}
      >
        {isLoadingToken ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Ambil Expo Push Token</Text>
        )}
      </TouchableOpacity>

      <View style={styles.box}>
        <Text style={styles.boxLabel}>Token Perangkat:</Text>
        <Text style={styles.boxValue} selectable>
          {expoPushToken || "Belum terdaftar"}
        </Text>
        {tokenError && <Text style={styles.errorText}>{tokenError}</Text>}
      </View>

      <TouchableOpacity style={styles.btnTeal} onPress={handleCopyToken}>
        <Text style={styles.btnText}>Salin Token</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: "#F5F7FA" },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#1A1A1A",
    textAlign: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1A1A1A",
    marginTop: 14,
    marginBottom: 6,
  },
  meta: { fontSize: 12, color: "#666666", marginBottom: 10 },
  btnPrimary: { backgroundColor: "#0066FF", padding: 13, borderRadius: 10, marginBottom: 8 },
  btnTeal: { backgroundColor: "#0066FF", padding: 13, borderRadius: 10, marginBottom: 8 },
  btnAmber: { backgroundColor: "#d97706", padding: 13, borderRadius: 10, marginBottom: 8 },
  btnDanger: { backgroundColor: "#dc2626", padding: 13, borderRadius: 10, marginBottom: 8 },
  btnDark: { backgroundColor: "#1A1A1A", padding: 13, borderRadius: 10, marginBottom: 10 },
  btnText: { color: "#fff", fontWeight: "600", textAlign: "center" },
  box: { backgroundColor: "#FFFFFF", borderColor: "#E2E8F0", borderWidth: 1, padding: 12, borderRadius: 10, marginBottom: 10 },
  boxLabel: { fontSize: 12, fontWeight: "bold", color: "#334155", marginBottom: 4 },
  boxValue: { fontSize: 12, color: "#1A1A1A" },
  errorText: { fontSize: 12, color: "#b91c1c", marginTop: 6 },
});