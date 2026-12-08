import { jobs } from "../data/jobs";
import { ExternalJob, Job } from "../types/job";

// sumber data lowongan di proyek PekerjaKU beserta endpointnya.
// setelah di ambil dari API, nah datanya ini di definisikan pakai ExternalJob di types/job.ts baris 11-21.
const JOBS_API_URL = "https://www.arbeitnow.com/api/job-board-api";

function getJobCategory(job: ExternalJob): string {
  const keywords = [
    job.title,
    ...(job.tags || []),
    ...(job.job_types || []),
  ]
    .join(" ")
    .toLowerCase();

  if (/design|creative|graphic|content|market/.test(keywords)) return "Desain";
  if (/delivery|driver|logistic|warehouse|courier/.test(keywords)) return "Kurir";
  if (/clean|housekeep|maintenance/.test(keywords)) return "Kebersihan";
  if (/engineer|developer|software|technology|devops| IT /.test(` ${keywords} `)) return "Teknologi";
  if (/admin|support|customer|service|operation|assistant/.test(keywords)) return "Administrasi";
  return "Layanan";
}

export const getJobs = (): Job[] => jobs;

export const getJobById = (id: string): Job | undefined =>
  jobs.find((job) => job.id === id);

function parseExternalJobs(payload: unknown): Promise<ExternalJob[]> {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload) ||
    !Array.isArray(payload.data)
  ) {
    // // // then in this line promise.reject nyebabib proses masuk ke penanganan error .catch() di app/index.tsx 
    return Promise.reject(new Error("Format data lowongan dari API tidak valid."));
  }

  const externalJobs = payload.data.filter(
    (job): job is ExternalJob =>
      typeof job === "object" &&
      job !== null &&
      "slug" in job &&
      typeof job.slug === "string" &&
      "title" in job &&
      typeof job.title === "string" &&
      "description" in job &&
      typeof job.description === "string",
  );

  if (externalJobs.length === 0) {
    return Promise.reject(new Error("API tidak mengirimkan lowongan yang valid."));
  }
// // // nih beliau satu ni bukan sembarang beliau, dia ni terusin data valid sebagai hasil yang berhasil supaya bisa di proses lebih lanjut
  return Promise.resolve(externalJobs);
}

// di function ini, mereka pake fetch() supaya minta data API baru habis tu di response lah sama json nya di baris 66
// // lanjyut, disini juga penggunaan dari point penilaian 2, yaitu penggunaan custom dan pre-built async function
// // custom async function dibuat di getApiDemoJobs() ambil dari API, periksa respons, petakan supaya jadi object job.
// // didalam sini juga dia pake response/json buat baca body respons ada di baris 72
export async function getApiDemoJobs(): Promise<Job[]> {
  const response = await fetch(JOBS_API_URL);
  if (!response.ok) {
    throw new Error(`Gagal mengambil lowongan (HTTP ${response.status}).`);
  }

  // gw response json, gw pamit.
  // pas habis dapat respone API nya diperiksa di parseExternalJobs() baris 30, kalau selesai diperiksa itu ada daftar data terus ada gak slug, title, description.
  // klo dah sesuai baru deh masuk ke pemetaannya di services/jobService.ts baris 72-83.
  // // disni bodynya response body nya
  // // 2 panggilan ini const response = await fetch(JOBS_API_URL); const payload: unknown = await response.json();
  // // bersifat asynchronous, dan ngehasilin promise. await buat fungsinya terus nunggu hasil baru lanjut, klo respons http gagal fungsi lempar error penanganan ke catch() di halaman utama index.tsx baris 22
  const payload: unknown = await response.json();
  const externalJobs = await parseExternalJobs(payload);

  // Pemetaan field-nya adalah:
  //slug dari API digunakan sebagai id aplikasi.
  // title dari API digunakan sebagai title aplikasi.
  // category ditentukan oleh aplikasi berdasarkan title, tags, atau job_types melalui getJobCategory() di services/jobService.ts baris 8-22.
  return externalJobs.slice(0, 3).map((job) => {
    const category = getJobCategory(job);
    const location = job.location || (job.remote ? "Remote" : "Tidak dicantumkan");
    const company = job.company_name || "Perusahaan tidak dicantumkan";

    return {
      id: job.slug,
      title: job.title.replace(/\s+/g, " ").trim(),
      category,
      description: `Lowongan ${category.toLowerCase()} di ${location}, dari ${company}.`,
      location,
      salary: "Gaji tidak dicantumkan",
    };
  });
}