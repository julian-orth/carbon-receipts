import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import { fetchAdminDashboard, fetchAdminUploads, fetchIsAdmin } from './api'

const adminKeys = {
  all: ['admin'] as const,
  isAdmin: (userId: string | null) => [...adminKeys.all, 'is-admin', userId] as const,
  uploads: () => [...adminKeys.all, 'uploads'] as const,
  dashboard: (days: number) => [...adminKeys.all, 'dashboard', days] as const,
}

/**
 * The admin page shows what other sessions are doing, which Realtime does not deliver here:
 * poll while the tab is visible, and refetch when it gets the focus back.
 */
const LIVE = { refetchInterval: 10_000, refetchOnWindowFocus: 'always' } as const

/** Whether the signed-in user may see the admin page (the database decides, not the client). */
export function useIsAdmin() {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.user.id : null
  return useQuery({
    queryKey: adminKeys.isAdmin(userId),
    queryFn: fetchIsAdmin,
    enabled: userId !== null,
    staleTime: 5 * 60_000,
  })
}

export function useAdminDashboard(days: number) {
  return useQuery({
    queryKey: adminKeys.dashboard(days),
    queryFn: () => fetchAdminDashboard(days),
    ...LIVE,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
  })
}

export function useAdminUploads() {
  return useQuery({ queryKey: adminKeys.uploads(), queryFn: fetchAdminUploads, ...LIVE })
}
