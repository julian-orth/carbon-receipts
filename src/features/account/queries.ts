import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import {
  deleteAccount,
  fetchAiUsageToday,
  fetchExport,
  fetchProfile,
  updateDisplayName,
} from './api'

const accountKeys = {
  all: ['account'] as const,
  profile: () => [...accountKeys.all, 'profile'] as const,
  usage: () => [...accountKeys.all, 'usage'] as const,
}

// Both read the signed-in user's rows; without a session the request would only 401.
export function useProfile() {
  const signedIn = useAuth().status === 'authenticated'
  return useQuery({ queryKey: accountKeys.profile(), queryFn: fetchProfile, enabled: signedIn })
}

export function useAiUsageToday() {
  const signedIn = useAuth().status === 'authenticated'
  return useQuery({ queryKey: accountKeys.usage(), queryFn: fetchAiUsageToday, enabled: signedIn })
}

/** Marks today's usage stale, e.g. after an analysis started (it consumes the quota). */
export function useRefreshAiUsage() {
  const queryClient = useQueryClient()
  return useCallback(
    () => void queryClient.invalidateQueries({ queryKey: accountKeys.usage() }),
    [queryClient],
  )
}

export function useUpdateDisplayName(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (displayName: string | null) => updateDisplayName(userId, displayName),
    onSettled: () => queryClient.invalidateQueries({ queryKey: accountKeys.profile() }),
  })
}

export function useExportData(email: string | undefined) {
  return useMutation({ mutationFn: () => fetchExport(email) })
}

export function useDeleteAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteAccount,
    // Nothing of the deleted account may stay in the cache.
    onSuccess: () => queryClient.clear(),
  })
}
