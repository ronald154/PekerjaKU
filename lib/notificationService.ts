import { Alert, Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

/**
 * 1. Validasi perangkat fisik & buat Android Notification Channel (Android 8.0+)
 */
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (!Device.isDevice) {
    Alert.alert(
      "Perangkat fisik diperlukan",
      "Remote push tidak dapat didaftarkan di emulator atau simulator."
    );
    return false;
  }

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Notifikasi Utama Aplikasi",
        importance: Notifications.AndroidImportance?.MAX ?? 5,
      });
    } catch (error) {
      console.warn("Gagal membuat channel Android:", error);
    }
  }

  return true;
}

/**
 * 2. Minta izin notifikasi & ambil ExponentPushToken unik perangkat
 */
export async function fetchDevicePushToken(): Promise<{
  token: string | null;
  error: string | null;
}> {
  const isReady = await setupDeviceAndChannel();
  if (!isReady) {
    return { token: null, error: "Perangkat bukan perangkat fisik." };
  }

  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return { token: null, error: "Izin notifikasi ditolak oleh pengguna." };
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    console.log("ExponentPushToken:", pushTokenData.data);
    return { token: pushTokenData.data, error: null };
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan tidak dikenal.";

    if (message.toLowerCase().includes("removed from expo go")) {
      return {
        token: null,
        error:
          "Remote Push Android telah dihapus dari Expo Go sejak SDK 53+. Gunakan Development Build untuk mengambil token asli.",
      };
    }
    return { token: null, error: `Gagal mengambil token: ${message}` };
  }
}

/**
 * 3. Helper notifikasi lokal instan (untuk demo & tes routing payload)
 */
export async function sendInstantLocalNotification(
  title: string,
  body: string,
  screen: string = "/notifications"
): Promise<string> {
  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: { screen, source: "local-instant" },
    },
    trigger: null,
  });
}

/**
 * 4. Helper notifikasi lokal terjadwal (delay dalam detik)
 */
export async function scheduleDelayedNotification(
  title: string,
  body: string,
  seconds: number,
  screen: string = "/notifications"
): Promise<string> {
  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: { screen, source: "local-delayed" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
}

/**
 * 5. Helper notifikasi harian berulang pada jam tertentu
 */
export async function scheduleDailyNotification(
  title: string,
  body: string,
  hour: number,
  minute: number,
  screen: string = "/notifications"
): Promise<string> {
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new RangeError("Jam dan menit pengingat harian tidak valid.");
  }

  const trigger: Notifications.DailyTriggerInput & { repeats: true } = {
    type: Notifications.SchedulableTriggerInputTypes.DAILY,
    hour,
    minute,
    repeats: true,
  };

  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: { screen, source: "local-daily" },
    },
    trigger,
  });
}

/**
 * 6. Helper pembatalan notifikasi tertentu & semua notifikasi
 */
export async function cancelScheduledById(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id);
}

export async function clearAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}