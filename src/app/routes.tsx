import type { RouteObject } from 'react-router'
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage'
import { FullPageSpinner } from '@/components/FullPageSpinner'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { NotFoundPage } from './NotFoundPage'
import { RootLayout } from './RootLayout'
import { RouteError } from './RouteError'

// Feature pages are code-split; the dashboard pulls in Recharts.
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <FullPageSpinner />,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./HomePage')).HomePage }),
      },
      { path: 'login', element: <LoginPage /> },
      {
        path: 'impressum',
        lazy: async () => ({
          Component: (await import('@/features/legal/ImpressumPage')).ImpressumPage,
        }),
      },
      {
        path: 'datenschutz',
        lazy: async () => ({
          Component: (await import('@/features/legal/PrivacyPage')).PrivacyPage,
        }),
      },
      {
        path: 'ueber',
        lazy: async () => ({
          Component: (await import('@/features/about/AboutPage')).AboutPage,
        }),
      },
      {
        // Public reference data (anon may read emission_categories), so recruiters can see it too.
        path: 'datenbasis',
        lazy: async () => ({
          Component: (await import('@/features/factors/FactorsPage')).FactorsPage,
        }),
      },
      { path: 'auth/callback', element: <AuthCallbackPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'receipts',
            lazy: async () => ({
              Component: (await import('@/features/receipts/ReceiptsPage')).ReceiptsPage,
            }),
          },
          {
            path: 'konto',
            lazy: async () => ({
              Component: (await import('@/features/account/AccountPage')).AccountPage,
            }),
          },
          {
            path: 'admin',
            lazy: async () => ({
              Component: (await import('@/features/admin/AdminPage')).AdminPage,
            }),
          },
          {
            path: 'receipts/:receiptId',
            lazy: async () => ({
              Component: (await import('@/features/review/ReviewPage')).ReviewPage,
            }),
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
