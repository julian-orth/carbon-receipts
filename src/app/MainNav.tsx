import { Info, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'
import { useReceipts } from '@/features/receipts/queries'
import { cn } from '@/lib/utils'

type NavItem = {
  to: string
  label: string
  /** Stands in for the label on phones; the label stays for screen readers. */
  phoneIcon?: LucideIcon
  end: boolean
}

const APP_LINKS: NavItem[] = [
  { to: '/', label: 'Übersicht', end: true },
  { to: '/receipts', label: 'Belege', end: false },
]
/** Public reference data: visible without an account. */
const DATA_LINK: NavItem = {
  to: '/datenbasis',
  label: 'Datenbasis',
  phoneIcon: Info,
  end: false,
}

export function MainNav() {
  const auth = useAuth()
  if (auth.status === 'loading') return null
  return auth.status === 'authenticated' ? (
    <AuthenticatedNav />
  ) : (
    <NavList links={[DATA_LINK]} toReview={0} />
  )
}

function AuthenticatedNav() {
  const receipts = useReceipts()
  const toReview = receipts.data?.filter((receipt) => receipt.status === 'review').length ?? 0
  return <NavList links={[...APP_LINKS, DATA_LINK]} toReview={toReview} />
}

function NavList({ links, toReview }: { links: NavItem[]; toReview: number }) {
  return (
    // On phones the three links would push the account buttons out of the screen: tighter
    // padding, an icon for the data page, and a scrollable list as the last resort (padding keeps the focus ring).
    <ul className="-m-1 flex min-w-0 [scrollbar-width:none] items-center gap-0.5 overflow-x-auto p-1 sm:gap-1">
      {links.map((link) => (
        <li key={link.to}>
          <NavLink
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              cn(
                'inline-flex min-h-10 items-center gap-1.5 rounded-full border border-transparent px-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:gap-2 sm:px-3.5 sm:text-sm',
                isActive && 'border-border bg-card font-medium text-foreground shadow-xs',
              )
            }
          >
            {link.phoneIcon ? (
              <>
                <link.phoneIcon aria-hidden="true" className="size-[18px] sm:hidden" />
                <span className="max-sm:sr-only">{link.label}</span>
              </>
            ) : (
              link.label
            )}
            {link.to === '/receipts' && toReview > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="rounded-full bg-brand px-1.5 font-mono text-[11px] leading-[18px] text-brand-foreground"
                >
                  {toReview}
                </span>
                <span className="sr-only">, {toReview} zu prüfen</span>
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
