// Imports
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { CameraView, useCameraPermissions } from 'expo-camera';
import type { CameraCapturedPicture } from 'expo-camera';
import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';

const MAX_DOCUMENT_SIZE_BYTES = 1024 * 1024;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba kembali.';
}

export default function DeviceAccess() {
  const isSensorSupported = Platform.OS === 'android' || Platform.OS === 'ios';

  // State
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [capturedPhoto, setCapturedPhoto] = useState<CameraCapturedPicture | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [isLoadingDocument, setIsLoadingDocument] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSensorActive, setIsSensorActive] = useState(false);
  const [sensorReading, setSensorReading] = useState<{
    x: number;
    y: number;
    z: number;
  } | null>(null);
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  // Functions
  const triggerLightImpact = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const triggerSuccessFeedback = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleGetLocation = async () => {
    triggerLightImpact();
    setErrorMessage(null);
    setIsLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        const message = 'Izin lokasi tidak diberikan. Aktifkan izin lokasi untuk menggunakan GPS.';
        setErrorMessage(message);
        Alert.alert('Izin lokasi diperlukan', message);
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
      await triggerSuccessFeedback();
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const handlePickDocument = async () => {
    triggerLightImpact();
    setErrorMessage(null);
    setIsLoadingDocument(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      if (!asset) {
        setSelectedDocument(null);
        setErrorMessage('Dokumen tidak dapat dibaca. Pilih file PDF lain.');
        return;
      }

      const mimeType = asset.mimeType?.toLowerCase();
      const isPdf = mimeType
        ? mimeType === 'application/pdf'
        : asset.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        setSelectedDocument(null);
        setErrorMessage('Hanya file PDF yang dapat dipilih.');
        return;
      }

      if (asset.size == null) {
        setSelectedDocument(null);
        setErrorMessage('Ukuran file tidak dapat diverifikasi. Pilih file PDF lain.');
        return;
      }
      if (asset.size > MAX_DOCUMENT_SIZE_BYTES) {
        setSelectedDocument(null);
        setErrorMessage('Ukuran file PDF maksimal 1 MB (1.048.576 bytes).');
        return;
      }

      setSelectedDocument(asset);
      await triggerSuccessFeedback();
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoadingDocument(false);
    }
  };

  const handleRequestCameraPermission = async () => {
    triggerLightImpact();
    setErrorMessage(null);
    try {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert(
          'Izin kamera diperlukan',
          'Izinkan akses kamera agar dapat mengambil foto pendukung pekerjaan.',
        );
      }
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const handleTakePhoto = async () => {
    triggerLightImpact();
    setErrorMessage(null);
    setIsTakingPhoto(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync();
      if (!photo) {
        setErrorMessage('Kamera belum siap. Coba ambil foto kembali.');
        return;
      }

      setCapturedPhoto(photo);
      await triggerSuccessFeedback();
    } catch (error: unknown) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsTakingPhoto(false);
    }
  };

  const handleToggleSensor = () => {
    triggerLightImpact();
    if (!isSensorSupported) return;
    setIsSensorActive((active) => !active);
  };

  // Sensor lifecycle: remove the listener whenever monitoring stops or this screen unmounts.
  useEffect(() => {
    if (!isSensorActive || !isSensorSupported) return undefined;

    try {
      Accelerometer.setUpdateInterval(500);
      const subscription = Accelerometer.addListener(setSensorReading);
      return () => subscription.remove();
    } catch (error: unknown) {
      setIsSensorActive(false);
      setErrorMessage(`Sensor gerak gagal diaktifkan: ${getErrorMessage(error)}`);
      return undefined;
    }
  }, [isSensorActive, isSensorSupported]);

  const accelerationMagnitude = sensorReading
    ? Math.sqrt(
        sensorReading.x ** 2 + sensorReading.y ** 2 + sensorReading.z ** 2,
      )
    : null;
  const movementStatus =
    accelerationMagnitude === null
      ? 'Menunggu data sensor...'
      : Math.abs(accelerationMagnitude - 1) > 0.15
        ? 'Perangkat sedang bergerak'
        : 'Perangkat stabil';

  // Conditional Rendering
  const renderCamera = () => {
    if (!permission) {
      return (
        <View style={styles.permissionNotice}>
          <ActivityIndicator color="#0066FF" />
          <Text style={styles.bodyText}>Memeriksa izin kamera...</Text>
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={styles.permissionNotice}>
          <Text style={styles.bodyText}>
            Izinkan kamera untuk mengambil foto pendukung pekerjaan.
          </Text>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleRequestCameraPermission}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>Izinkan Kamera</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <>
        <View style={{ flex: 1, height: 320, overflow: 'hidden', borderRadius: 10 }}>
          <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              triggerLightImpact();
              setFacing((current) => (current === 'back' ? 'front' : 'back'));
            }}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>Flip Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryButton, styles.rowButton]}
            onPress={handleTakePhoto}
            disabled={isTakingPhoto}
            accessibilityRole="button"
          >
            {isTakingPhoto ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>Ambil Foto</Text>
            )}
          </TouchableOpacity>
        </View>
      </>
    );
  };

  // Main Render
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>Akses Perangkat</Text>
        <Text style={styles.subtitle}>
          Gunakan fitur perangkat untuk mendukung aktivitas di PekerjaKu.
        </Text>
      </View>

      {errorMessage && (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {errorMessage}
        </Text>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lokasi / GPS</Text>
        <Text style={styles.bodyText}>
          Simpan koordinat terkini untuk membantu menemukan pekerjaan di sekitar Anda.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleGetLocation}
          disabled={isLoadingLocation}
          accessibilityRole="button"
        >
          {isLoadingLocation ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Gunakan Lokasi Saya</Text>
          )}
        </TouchableOpacity>
        {location && (
          <View style={styles.resultBox}>
            <Text style={styles.resultText}>
              Latitude: {location.coords.latitude.toFixed(6)}
            </Text>
            <Text style={styles.resultText}>
              Longitude: {location.coords.longitude.toFixed(6)}
            </Text>
            <Text style={styles.resultText}>
              Accuracy: {location.coords.accuracy?.toFixed(2) ?? 'Tidak diketahui'} meter
            </Text>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Dokumen Pendukung</Text>
        <Text style={styles.bodyText}>
          Pilih dokumen PDF dengan ukuran maksimal 1 MB.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handlePickDocument}
          disabled={isLoadingDocument}
          accessibilityRole="button"
        >
          {isLoadingDocument ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Pilih PDF (maks. 1 MB)</Text>
          )}
        </TouchableOpacity>
        {selectedDocument && (
          <View style={styles.resultBox}>
            <Text style={styles.resultText}>Nama File: {selectedDocument.name}</Text>
            <Text style={styles.resultText}>
              Ukuran File:{' '}
              {selectedDocument.size == null
                ? 'Tidak diketahui'
                : `${selectedDocument.size} bytes (${(selectedDocument.size / 1024).toFixed(2)} KB)`}
            </Text>
            <Text style={styles.resultText}>
              MIME Type: {selectedDocument.mimeType ?? 'Tidak diketahui'}
            </Text>
            <Text style={styles.resultText}>URI lokal: {selectedDocument.uri}</Text>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Kamera</Text>
        <Text style={styles.bodyText}>
          Ambil foto sebagai bukti atau portofolio pekerjaan.
        </Text>
        <View style={styles.cameraContainer}>{renderCamera()}</View>
        {capturedPhoto && (
          <View style={styles.resultBox}>
            <Text style={styles.resultTitle}>Pratinjau Foto</Text>
            <Image source={{ uri: capturedPhoto.uri }} style={styles.photoPreview} />
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Sensor Gerak</Text>
        <Text style={styles.bodyText}>
          {isSensorSupported
            ? 'Monitor akselerometer perangkat secara real-time (interval 500 ms).'
            : 'Sensor gerak hanya tersedia di aplikasi Android atau iOS, bukan di web.'}
        </Text>
        <View style={styles.sensorValues}>
          {(['x', 'y', 'z'] as const).map((axis) => (
            <View key={axis} style={styles.axisValue}>
              <Text style={styles.axisLabel}>{axis.toUpperCase()}</Text>
              <Text style={styles.axisNumber}>
                {sensorReading ? sensorReading[axis].toFixed(2) : '--'}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.movementStatus}>{movementStatus}</Text>
        <TouchableOpacity
          style={[
            isSensorActive ? styles.secondaryButton : styles.primaryButton,
            !isSensorSupported && styles.disabledSensorButton,
          ]}
          onPress={handleToggleSensor}
          disabled={!isSensorSupported}
          accessibilityRole="button"
        >
          <Text
            style={
              isSensorActive ? styles.secondaryButtonText : styles.primaryButtonText
            }
          >
            {!isSensorSupported
              ? 'Gunakan Android/iOS'
              : isSensorActive
                ? 'Hentikan Sensor'
                : 'Mulai Sensor'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footerText}>PekerjaKu · Device Access</Text>
    </ScrollView>
  );
}

// Stylesheet
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F5F7FA',
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 18,
    marginTop: 8,
  },
  title: {
    color: '#1A1A1A',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#666666',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  sectionTitle: {
    color: '#222222',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  bodyText: {
    color: '#666666',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#0066FF',
    borderRadius: 9,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  rowButton: {
    flex: 1,
  },
  cameraContainer: {
    flex: 1,
  },
  permissionNotice: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 140,
    padding: 12,
  },
  resultBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    gap: 5,
    marginTop: 12,
    padding: 12,
  },
  resultText: {
    color: '#334155',
    fontSize: 12,
    lineHeight: 18,
  },
  resultTitle: {
    color: '#222222',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  photoPreview: {
    alignSelf: 'center',
    borderRadius: 8,
    height: 240,
    resizeMode: 'contain',
    width: '100%',
  },
  sensorValues: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  axisValue: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    flex: 1,
    padding: 10,
  },
  axisLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
  },
  axisNumber: {
    color: '#1A1A1A',
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  movementStatus: {
    color: '#0066FF',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  disabledSensorButton: {
    opacity: 0.55,
  },
  errorText: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    color: '#B42318',
    fontSize: 13,
    marginBottom: 14,
    padding: 12,
  },
  footerText: {
    color: '#AAAAAA',
    fontSize: 12,
    marginVertical: 10,
    textAlign: 'center',
  },
});
