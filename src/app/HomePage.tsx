import { lazy, Suspense } from 'react'
import { FullPageSpinner } from '@/components/FullPageSpinner'
import { useAuth } from '@/features/auth/auth-context'
import { LandingPage } from '@/features/landing/LandingPage'

// The dashboard pulls in Recharts; visitors who are not signed in never load it.
const DashboardPage = lazy(async () => ({
  default: (await import('@/features/dashboard/DashboardPage')).DashboardPage,
}))

/** "/": the landing page for visitors, the dashboard for signed-in users. */
export function HomePage() {
  const auth = useAuth()
  if (auth.status === 'loading') return <FullPageSpinner label="Sitzung wird geprüft" />
  if (auth.status === 'unauthenticated') return <LandingPage />
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <DashboardPage />
    </Suspense>
  )
}
