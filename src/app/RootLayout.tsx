import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { BrandMark } from '@/components/BrandMark'
import { AiQuotaBadge } from '@/features/account/components/AiQuotaBadge'
import { useAuth } from '@/features/auth/auth-context'
import { DemoGateProvider } from '@/features/auth/DemoGateProvider'
import { UserMenu } from '@/features/auth/UserMenu'
import { UploadFlowProvider } from '@/features/receipts/upload/UploadFlowProvider'
import { ProcessingDock } from '@/features/processing/components/ProcessingDock'
import { UploadButton } from '@/features/receipts/upload/UploadButton'
import { MainNav } from './MainNav'
import { ThemeToggle } from './ThemeToggle'

const FOOTER_LINKS = [
  { to: '/ueber', label: 'Über das Projekt' },
  { to: '/datenschutz', label: 'Datenschutz' },
  { to: '/impressum', label: 'Impressum' },
]

const COPYRIGHT_YEAR = new Date().getFullYear()

export function RootLayout() {
  const auth = useAuth()
  const { pathname } = useLocation()
  return (
    <DemoGateProvider>
      <UploadFlowProvider>
        <div className="flex min-h-svh flex-col bg-background text-foreground">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
          >
            Zum Inhalt springen
          </a>
          <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
            <nav
              aria-label="Hauptnavigation"
              className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 py-2.5 sm:gap-6 sm:px-6 sm:py-3"
            >
              <Link
                to="/"
                className="flex shrink-0 items-center gap-2.5 rounded-md font-semibold tracking-tight whitespace-nowrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none max-[359px]:hidden"
              >
                <BrandMark className="size-8" />
                {/* Signed in there are more links and buttons: the name only fits on wide screens. */}
                <span
                  className={auth.status === 'authenticated' ? 'max-lg:sr-only' : 'max-sm:sr-only'}
                >
                  Carbon Receipts
                </span>
              </Link>
              <MainNav />
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {/* Signed in, the theme lives in the account menu. */}
                {auth.status === 'unauthenticated' && <ThemeToggle />}
                {auth.status === 'unauthenticated' && pathname !== '/login' && (
                  <Link
                    to="/login"
                    className="inline-flex h-10 items-center rounded-full border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    Anmelden
                  </Link>
                )}
                {/* No room on phones; the account page shows the same number. */}
                {auth.status === 'authenticated' && (
                  <span className="max-sm:hidden">
                    <AiQuotaBadge />
                  </span>
                )}
                {/* Inverted (not the brand green) so it does not blend into the avatar next to it. */}
                <UploadButton
                  compact
                  className="bg-foreground text-background hover:bg-foreground/85"
                />
                <UserMenu />
              </div>
            </nav>
          </header>
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-12">
            <Outlet />
          </main>
          <footer className="border-t">
            <ul className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-5 text-sm text-muted-foreground sm:px-6">
              <li className="mr-auto">
                © {COPYRIGHT_YEAR} Carbon Receipts
                {/* Smaller rather than fainter, so the contrast stays readable. */}
                <span className="text-xs"> · Portfolio-Projekt</span>
              </li>
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </footer>
          {/* A new page starts at the top; back/forward restores the old position. */}
          <ScrollRestoration />
          {auth.status === 'authenticated' && <ProcessingDock userId={auth.user.id} />}
        </div>
      </UploadFlowProvider>
    </DemoGateProvider>
  )
}
