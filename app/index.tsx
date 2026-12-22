import { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, Alert, RefreshControl, Text, View, ScrollView, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { getApiDemoJobs, getJobs } from '../services/jobService';
import { Job } from '../types/job';
import JobCard from '../components/JobCard';
import { useAuth } from '../contexts/AuthContext';
import {
  CommunityJob,
  CommunityJobInput,
  createCommunityJob,
  deleteCommunityJob,
  getCommunityJobs,
  updateCommunityJob,
} from '../services/communityJobService';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba kembali.';
}

export default function Index() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [jobsList, setJobsList] = useState<Job[]>(getJobs());
  const [apiDemoJobs, setApiDemoJobs] = useState<Job[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [communityJobs, setCommunityJobs] = useState<CommunityJob[]>([]);
  const [communityLoading, setCommunityLoading] = useState(true);
  const [communityError, setCommunityError] = useState<string | null>(null);
  const [communityNotice, setCommunityNotice] = useState<string | null>(null);
  const [isSavingJob, setIsSavingJob] = useState(false);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobCategory, setJobCategory] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobPrice, setJobPrice] = useState('');

  // // // disinilah fungsi dari loadApiDemoJobs() yang panggil getApiDemoJobs()
  const loadApiDemoJobs = useCallback(() => {
    setApiLoading(true);
    setApiError(null);
    // // // nih gw yang di panggil sebagai promise chain
    getApiDemoJobs()
    // // // .then() dijalanin pas pengambilan data berhasil terus di simpan hasilnya ke state apiDemoJobs
      .then(setApiDemoJobs)
      // // nih catchnya
      // // // .catch() buat nanganin error
      .catch((loadError: unknown) => {
        setApiError(
          loadError instanceof Error
            ? loadError.message
            : 'Terjadi kesalahan saat memuat data demo.',
        );
      })
      // // // /finally() jalan pas udah selesai prosesnya mau gagal atau berhasil, supaya indikator loadingnya terhenti
      .finally(() => setApiLoading(false));
  }, []);

  useEffect(() => {
    loadApiDemoJobs();
  }, [loadApiDemoJobs]);

  const loadCommunityJobs = useCallback(async () => {
    setCommunityLoading(true);
    setCommunityError(null);
    try {
      setCommunityJobs(await getCommunityJobs());
    } catch (error: unknown) {
      setCommunityError(getErrorMessage(error));
    } finally {
      setCommunityLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadCommunityJobs();
  }, [loadCommunityJobs]);

  const resetJobForm = () => {
    setEditingJobId(null);
    setJobTitle('');
    setJobCategory('');
    setJobDescription('');
    setJobLocation('');
    setJobPrice('');
  };

  const handleSaveCommunityJob = async () => {
    const title = jobTitle.trim();
    const category = jobCategory.trim();
    const description = jobDescription.trim();
    const location = jobLocation.trim();
    const priceValue = jobPrice.trim() ? Number(jobPrice.trim()) : null;

    if (!user) {
      setCommunityError('Sesi tidak tersedia. Silakan masuk kembali.');
      return;
    }
    if (!title || !category || !description || !location) {
      setCommunityError('Judul, kategori, deskripsi, dan lokasi wajib diisi.');
      return;
    }
    if (
      title.length > 120 ||
      category.length > 60 ||
      description.length > 2000 ||
      location.length > 120
    ) {
      setCommunityError('Panjang isian melebihi batas yang diizinkan.');
      return;
    }
    if (
      priceValue !== null &&
      (!Number.isSafeInteger(priceValue) || priceValue < 0)
    ) {
      setCommunityError('Gaji harus berupa bilangan bulat nol atau lebih.');
      return;
    }

    const input: CommunityJobInput = {
      title,
      category,
      description,
      location,
      price: priceValue,
    };
    const originalJob = editingJobId
      ? communityJobs.find((job) => job.id === editingJobId)
      : undefined;
    if (editingJobId && !originalJob) {
      setCommunityError('Lowongan yang akan diedit tidak ditemukan.');
      return;
    }

    const optimisticId = editingJobId || `pending-${Date.now()}`;
    const optimisticJob: CommunityJob = {
      id: optimisticId,
      user_id: user.id,
      ...input,
      created_at: originalJob?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setCommunityError(null);
    setCommunityNotice(null);
    setIsSavingJob(true);
    if (editingJobId) {
      setCommunityJobs((current) =>
        current.map((job) => (job.id === editingJobId ? optimisticJob : job)),
      );
    } else {
      setCommunityJobs((current) => [optimisticJob, ...current]);
    }

    try {
      const savedJob = editingJobId
        ? await updateCommunityJob(editingJobId, input)
        : await createCommunityJob(input, user.id);
      setCommunityJobs((current) =>
        current.map((job) => (job.id === optimisticId ? savedJob : job)),
      );
      setCommunityNotice(editingJobId ? 'Lowongan berhasil diperbarui.' : 'Lowongan berhasil dipasang.');
      resetJobForm();
    } catch (error: unknown) {
      if (originalJob) {
        setCommunityJobs((current) =>
          current.map((job) => (job.id === originalJob.id ? originalJob : job)),
        );
      } else {
        setCommunityJobs((current) =>
          current.filter((job) => job.id !== optimisticId),
        );
      }
      setCommunityError(getErrorMessage(error));
    } finally {
      setIsSavingJob(false);
    }
  };

  const handleDeleteCommunityJob = async (job: CommunityJob) => {
    setCommunityError(null);
    setCommunityNotice(null);
    setDeletingJobId(job.id);
    setCommunityJobs((current) => current.filter((item) => item.id !== job.id));
    try {
      await deleteCommunityJob(job.id);
      setCommunityNotice('Lowongan berhasil dihapus.');
    } catch (error: unknown) {
      setCommunityJobs((current) =>
        [...current, job].sort(
          (left, right) =>
            new Date(right.created_at).getTime() - new Date(left.created_at).getTime(),
        ),
      );
      setCommunityError(getErrorMessage(error));
    } finally {
      setDeletingJobId(null);
    }
  };

  const startEditingJob = (job: CommunityJob) => {
    setEditingJobId(job.id);
    setJobTitle(job.title);
    setJobCategory(job.category);
    setJobDescription(job.description);
    setJobLocation(job.location);
    setJobPrice(job.price == null ? '' : String(job.price));
    setCommunityNotice(null);
    setCommunityError(null);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error: unknown) {
      setCommunityError(getErrorMessage(error));
    }
  };

  const filteredJobs = jobsList.filter((job) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = job.title ? job.title.toLowerCase().includes(query) : false;
    const categoryMatch = job.category ? job.category.toLowerCase().includes(query) : false;
    const locationMatch = job.location ? job.location.toLowerCase().includes(query) : false;
    return titleMatch || categoryMatch || locationMatch || searchQuery === '';
  });
  const filteredCommunityJobs = communityJobs.filter((job) => {
    const query = searchQuery.toLowerCase();
    return (
      job.title.toLowerCase().includes(query) ||
      job.category.toLowerCase().includes(query) ||
      job.location.toLowerCase().includes(query) ||
      searchQuery === ''
    );
  });

  return (
    <ScrollView
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={communityLoading}
          onRefresh={loadCommunityJobs}
          tintColor="#0066FF"
        />
      }
    >
      {/* Header Aplikasi */}
      <View style={styles.headerContainer}>
        <Text style={styles.appTitle}>PekerjaKu</Text>
        <Text style={styles.appSubtitle}>
          Temukan pekerjaan yang cocok untukmu
        </Text>
        <View style={styles.accountRow}>
          <Text style={styles.accountText}>
            Masuk sebagai {String(user?.user_metadata?.callsign || user?.email || 'Pekerja')}
          </Text>
          <TouchableOpacity onPress={handleSignOut} accessibilityRole="button">
            <Text style={styles.signOutText}>Keluar</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={styles.deviceAccessButton}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/device-access');
        }}
        accessibilityRole="button"
      >
        <Text style={styles.deviceAccessButtonTitle}>Fitur Akses Perangkat</Text>
        <Text style={styles.deviceAccessButtonDescription}>
          Lokasi, dokumen, kamera, dan sensor
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.deviceAccessButton, styles.notificationButton]}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push('/notifications');
        }}
        accessibilityRole="button"
      >
        <Text style={styles.deviceAccessButtonTitle}>Pusat Notifikasi</Text>
        <Text style={styles.deviceAccessButtonDescription}>
          Notifikasi lokal, pengingat harian, dan push token
        </Text>
      </TouchableOpacity>

      {/* Input Pencarian */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Cari pekerjaan atau kategori..."
          placeholderTextColor="#999999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Judul Daftar Pekerjaan */}
      <Text style={styles.sectionTitle}>Pekerjaan Tersedia</Text>

      {/* Daftar Pekerjaan */}
      {filteredJobs.length > 0 ? (
        filteredJobs.map((job) => (
          <TouchableOpacity
            key={job.id}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: '/detail',
                params: {
                  id: job.id,
                  title: job.title,
                  category: job.category,
                  description: job.description,
                  location: job.location,
                  price: job.salary || (job.price != null ? `Rp ${job.price.toLocaleString('id-ID')}` : 'Gaji tidak dicantumkan'),
                },
              })
            }
          >
            <JobCard job={job} />
          </TouchableOpacity>
        ))
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>Belum Ada Pekerjaan</Text>
          <Text style={styles.emptyText}>
            {searchQuery
              ? 'Tidak ada pekerjaan yang sesuai dengan pencarianmu.'
              : 'Saat ini belum tersedia pekerjaan untuk ditampilkan.'}
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Lowongan Komunitas</Text>
      <Text style={styles.demoNotice}>
        Pasang lowongan dan kelola data milik akunmu di database PekerjaKU.
      </Text>
      <View style={styles.formCard}>
        <Text style={styles.formTitle}>
          {editingJobId ? 'Edit lowongan' : 'Pasang lowongan baru'}
        </Text>
        <TextInput
          style={styles.formInput}
          placeholder="Judul pekerjaan"
          value={jobTitle}
          onChangeText={setJobTitle}
          maxLength={120}
        />
        <TextInput
          style={styles.formInput}
          placeholder="Kategori, contoh: Kurir"
          value={jobCategory}
          onChangeText={setJobCategory}
          maxLength={60}
        />
        <TextInput
          style={styles.formInput}
          placeholder="Lokasi pekerjaan"
          value={jobLocation}
          onChangeText={setJobLocation}
          maxLength={120}
        />
        <TextInput
          style={styles.formInput}
          placeholder="Gaji dalam rupiah (opsional)"
          value={jobPrice}
          onChangeText={setJobPrice}
          keyboardType="number-pad"
        />
        <TextInput
          style={[styles.formInput, styles.descriptionInput]}
          placeholder="Deskripsi pekerjaan"
          value={jobDescription}
          onChangeText={setJobDescription}
          maxLength={2000}
          multiline
          textAlignVertical="top"
        />
        {communityError && (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {communityError}
          </Text>
        )}
        {communityNotice && (
          <Text style={styles.successText}>{communityNotice}</Text>
        )}
        <View style={styles.formActions}>
          <TouchableOpacity
            style={[styles.saveButton, isSavingJob && styles.disabledButton]}
            onPress={handleSaveCommunityJob}
            disabled={isSavingJob}
            accessibilityRole="button"
          >
            {isSavingJob ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {editingJobId ? 'Simpan Perubahan' : 'Pasang Lowongan'}
              </Text>
            )}
          </TouchableOpacity>
          {editingJobId && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetJobForm}
              disabled={isSavingJob}
              accessibilityRole="button"
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {communityLoading && communityJobs.length === 0 ? (
        <View style={styles.statusContainer}>
          <ActivityIndicator size="small" color="#0066FF" />
          <Text style={styles.statusText}>Memuat lowongan komunitas...</Text>
        </View>
      ) : communityJobs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {searchQuery
              ? 'Tidak ada lowongan komunitas yang sesuai dengan pencarianmu.'
              : 'Belum ada lowongan komunitas. Jadilah yang pertama memasang lowongan.'}
          </Text>
        </View>
      ) : filteredCommunityJobs.length > 0 ? (
        filteredCommunityJobs.map((job) => (
          <View key={job.id} style={styles.communityJobContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: '/detail',
                  params: {
                    id: job.id,
                    title: job.title,
                    category: job.category,
                    description: job.description,
                    location: job.location,
                    price:
                      job.price != null
                        ? `Rp ${job.price.toLocaleString('id-ID')}`
                        : 'Gaji tidak dicantumkan',
                  },
                })
              }
            >
              <JobCard job={{ ...job, price: job.price ?? undefined }} />
            </TouchableOpacity>
            {job.user_id === user?.id && (
              <View style={styles.jobActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => startEditingJob(job)}
                  disabled={isSavingJob || deletingJobId === job.id}
                  accessibilityRole="button"
                >
                  <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() =>
                    Alert.alert(
                      'Hapus lowongan?',
                      'Lowongan yang dihapus tidak dapat dipulihkan.',
                      [
                        { text: 'Batal', style: 'cancel' },
                        {
                          text: 'Hapus',
                          style: 'destructive',
                          onPress: () => void handleDeleteCommunityJob(job),
                        },
                      ],
                    )
                  }
                  disabled={isSavingJob || deletingJobId === job.id}
                  accessibilityRole="button"
                >
                  {deletingJobId === job.id ? (
                    <ActivityIndicator size="small" color="#B42318" />
                  ) : (
                    <Text style={styles.deleteButtonText}>Hapus</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            Tidak ada lowongan komunitas yang sesuai dengan pencarianmu.
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Demo External API</Text>
      <Text style={styles.demoNotice}>
        Lowongan kerja dari API eksternal. Sebagian besar berlokasi di luar Indonesia.
      </Text>
      {apiLoading ? (
        <View style={styles.statusContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.statusText}>Memuat data demo...</Text>
        </View>
      ) : apiError ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>{apiError}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadApiDemoJobs}>
            <Text style={styles.retryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : (
        apiDemoJobs.map((job) => (
          <TouchableOpacity
            key={`api-${job.id}`}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: '/detail',
                params: {
                  id: job.id,
                  title: job.title,
                  category: job.category,
                  description: job.description,
                  location: job.location,
                  price: job.salary || (job.price != null ? `Rp ${job.price.toLocaleString('id-ID')}` : 'Gaji tidak dicantumkan'),
                },
              })
            }
          >
            <JobCard job={job} />
          </TouchableOpacity>
        ))
      )}

      {/* Footer */}
      <Text style={styles.footerText}>© 2026 PekerjaKU</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    paddingHorizontal: 16,
  },

  headerContainer: {
    paddingTop: 24,
    paddingBottom: 16,
  },

  appTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A1A',
  },

  appSubtitle: {
    fontSize: 14,
    color: '#666666',
    marginTop: 6,
  },

  accountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },

  accountText: {
    color: '#666666',
    flex: 1,
    fontSize: 12,
    marginRight: 12,
  },

  signOutText: {
    color: '#B42318',
    fontSize: 13,
    fontWeight: '700',
  },

  deviceAccessButton: {
    backgroundColor: '#0066FF',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },

  deviceAccessButtonTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  deviceAccessButtonDescription: {
    color: '#E8F0FF',
    fontSize: 12,
    marginTop: 4,
  },

  notificationButton: {
    backgroundColor: '#1A1A1A',
  },

  searchContainer: {
    marginBottom: 16,
  },

  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 14,
  },

  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    marginBottom: 12,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 6,
  },

  emptyText: {
    fontSize: 13,
    color: '#777777',
    textAlign: 'center',
  },

  statusContainer: {
    alignItems: 'center',
    padding: 24,
  },

  statusText: {
    color: '#666666',
    marginTop: 10,
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },

  formTitle: {
    color: '#222222',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },

  formInput: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D8E0EA',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1A1A1A',
    fontSize: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },

  descriptionInput: {
    minHeight: 88,
  },

  formActions: {
    flexDirection: 'row',
    gap: 10,
  },

  saveButton: {
    alignItems: 'center',
    backgroundColor: '#0066FF',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  cancelButton: {
    alignItems: 'center',
    borderColor: '#CBD5E1',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
  },

  cancelButtonText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },

  disabledButton: {
    opacity: 0.6,
  },

  errorText: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 10,
  },

  successText: {
    color: '#16803C',
    fontSize: 13,
    marginBottom: 10,
  },

  communityJobContainer: {
    marginBottom: 6,
  },

  jobActions: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: -8,
    marginBottom: 12,
    paddingHorizontal: 4,
  },

  editButton: {
    borderColor: '#0066FF',
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  editButtonText: {
    color: '#0066FF',
    fontSize: 12,
    fontWeight: '700',
  },

  deleteButton: {
    alignItems: 'center',
    borderColor: '#F3B7B2',
    borderRadius: 7,
    borderWidth: 1,
    justifyContent: 'center',
    minWidth: 72,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  deleteButtonText: {
    color: '#B42318',
    fontSize: 12,
    fontWeight: '700',
  },

  demoNotice: {
    color: '#777777',
    fontSize: 12,
    marginTop: -8,
    marginBottom: 12,
  },

  retryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 16,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#AAAAAA',
    marginTop: 20,
    marginBottom: 24,
  },
});