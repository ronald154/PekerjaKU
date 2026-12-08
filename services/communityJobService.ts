import { getSupabaseClient } from '../lib/supabase';
import { Database } from '../types/database';

export type CommunityJob = Database['public']['Tables']['jobs']['Row'];

export type CommunityJobInput = Pick<
  CommunityJob,
  'title' | 'category' | 'description' | 'location' | 'price'
>;

const JOB_COLUMNS =
  'id,user_id,title,category,description,location,price,created_at,updated_at';

export async function getCommunityJobs(): Promise<CommunityJob[]> {
  const { data, error } = await getSupabaseClient()
    .from('jobs')
    .select(JOB_COLUMNS)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function createCommunityJob(
  input: CommunityJobInput,
  userId: string,
): Promise<CommunityJob> {
  const { data, error } = await getSupabaseClient()
    .from('jobs')
    .insert({ ...input, user_id: userId })
    .select(JOB_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updateCommunityJob(
  id: string,
  input: CommunityJobInput,
): Promise<CommunityJob> {
  const { data, error } = await getSupabaseClient()
    .from('jobs')
    .update(input)
    .eq('id', id)
    .select(JOB_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCommunityJob(id: string): Promise<void> {
  const { data, error } = await getSupabaseClient()
    .from('jobs')
    .delete()
    .eq('id', id)
    .select('id')
    .single();

  if (error) throw error;
  if (!data) throw new Error('Lowongan tidak ditemukan atau tidak dapat dihapus.');
}
