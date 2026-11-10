import { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, Text, View, ScrollView, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { getApiDemoJobs, getJobs } from '../services/jobService';
import { Job } from '../types/job';
import JobCard from '../components/JobCard';

export default function Index() {
  const router = useRouter();
  const [jobsList, setJobsList] = useState<Job[]>(getJobs());
  const [apiDemoJobs, setApiDemoJobs] = useState<Job[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadApiDemoJobs = useCallback(() => {
    setApiLoading(true);
    setApiError(null);
    getApiDemoJobs()
      .then(setApiDemoJobs)
      .catch((loadError: unknown) => {
        setApiError(
          loadError instanceof Error
            ? loadError.message
            : 'Terjadi kesalahan saat memuat data demo.',
        );
      })
      .finally(() => setApiLoading(false));
  }, []);

  useEffect(() => {
    loadApiDemoJobs();
  }, [loadApiDemoJobs]);

  // Filter pencarian real-time
  const filteredJobs = jobsList.filter((job) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = job.title ? job.title.toLowerCase().includes(query) : false;
    const categoryMatch = job.category ? job.category.toLowerCase().includes(query) : false;
    const locationMatch = job.location ? job.location.toLowerCase().includes(query) : false;
    return titleMatch || categoryMatch || locationMatch || searchQuery === '';
  });

  return (
    <ScrollView style={styles.container}>
      {/* Header Aplikasi */}
      <View style={styles.headerContainer}>
        <Text style={styles.appTitle}>PekerjaKu</Text>
        <Text style={styles.appSubtitle}>
          Temukan pekerjaan yang cocok untukmu
        </Text>
      </View>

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