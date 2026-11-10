// doskli dari yang membuat interface job yang sudah di definisi oleh ExternalJob.
// nah ada pulak ni si custom async function atau getApDemoJobs() di services/jobService.ts baris 57-79.
export interface Job {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  price?: number;
  salary?: string;
}

// wujud asli dari yang di mention sebelumnya pada endpoint API, jadi disini dia akan di definisikan.
// setelah habis di definisikan baru bentuk definisinya itu di dijadikan interface di bari ke 1-9
export interface ExternalJob {
  slug: string;
  title: string;
  description: string;
  company_name?: string;
  location?: string;
  tags?: string[];
  job_types?: string[];
  remote?: boolean;
  url?: string;
}