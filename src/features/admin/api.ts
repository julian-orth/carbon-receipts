import { supabase } from '@/lib/supabase'
import {
  type AdminDashboard,
  adminDashboardSchema,
  type AdminUpload,
  adminUploadsSchema,
} from './schema'

export async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) throw error
  return data
}

/** Aggregated, anonymous figures; the database refuses everyone who is not an admin. */
export async function fetchAdminDashboard(days: number): Promise<AdminDashboard> {
  const { data, error } = await supabase.rpc('admin_dashboard', { p_days: days })
  if (error) throw error
  return adminDashboardSchema.parse(data)
}

/** The latest uploads and how their analysis went; no person, receipt or content. */
export async function fetchAdminUploads(): Promise<AdminUpload[]> {
  const { data, error } = await supabase.rpc('admin_recent_receipts', { p_limit: 50 })
  if (error) throw error
  return adminUploadsSchema.parse(data)
}
