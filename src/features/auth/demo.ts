import type { User } from '@supabase/supabase-js'
import { createContext, use } from 'react'
import { env } from '@/lib/env'

/** The shared demo account is read-only; the database enforces it, this is for the UI. */
export function isDemoUser(user: Pick<User, 'email' | 'app_metadata'> | null | undefined): boolean {
  if (!user) return false
  return (
    user.app_metadata.demo === true ||
    (env.VITE_DEMO_EMAIL !== undefined && user.email === env.VITE_DEMO_EMAIL)
  )
}

export type DemoGate = {
  /** True in the demo: the caller stops, and a dialog points to the login. */
  block: () => boolean
  /** Leaves the demo (this browser only) and opens the login page. */
  goToLogin: () => void
}

export const DemoGateContext = createContext<DemoGate>({ block: () => false, goToLogin: () => {} })

export const useDemoGate = () => use(DemoGateContext)
