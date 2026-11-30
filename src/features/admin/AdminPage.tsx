import { type ReactNode, useState } from 'react'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DashboardCard } from '@/features/dashboard/components/DashboardCard'
import { formatDateTime } from '@/lib/format'
import {
  accountsPerHundredDemoLogins,
  activationRate,
  analysisSuccessRate,
  failureLabel,
  formatPercent,
  percent,
  qualityRows,
  RANGES,
  type AdminRange,
  shortDay,
  sum,
} from './admin-logic'
import { DailyBars } from './components/DailyBars'
import { KpiTile } from './components/KpiTile'
import { RankedBars } from './components/RankedBars'
import { RecentUploads } from './components/RecentUploads'
import { useAdminDashboard, useIsAdmin } from './queries'
import type { AdminDashboard } from './schema'

const BAR = 'var(--viz-bar)'
const STATUS = [
  { key: 'done', label: 'Fertig', color: 'var(--status-good)' },
  { key: 'review', label: 'Zu prüfen', color: 'var(--status-warning)' },
  { key: 'failed', label: 'Fehlgeschlagen', color: 'var(--status-critical)' },
  { key: 'in_progress', label: 'In Arbeit', color: 'var(--viz-bar-muted)' },
] as const

export function AdminPage() {
  const isAdmin = useIsAdmin()
  if (isAdmin.isPending) {
    return (
      <output aria-label="Berechtigung wird geprüft" className="block space-y-3">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full rounded-3xl" />
      </output>
    )
  }
  // Same page as for an unknown address: a non-admin learns nothing about this one.
  if (isAdmin.isError || !isAdmin.data) return <NotFoundPage />
  return <AdminContent />
}

function AdminContent() {
  const [range, setRange] = useState<AdminRange>(30)
  const dashboard = useAdminDashboard(range)

  return (
    <div className="space-y-8">
      <title>Admin · Carbon Receipts</title>
      <meta name="robots" content="noindex" />
      <header className="animate-rise space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-semibold tracking-[-0.035em] sm:text-[44px] sm:leading-[1.05]">
              Admin
            </h1>
            <p className="mt-2.5 text-base text-muted-foreground sm:text-[17px]">
              Was hochgeladen wurde und ob die Analyse geklappt hat, ohne Personen zu zeigen.
            </p>
          </div>
          <fieldset className="inline-flex rounded-full border bg-card p-1 text-sm">
            <legend className="sr-only">Zeitraum</legend>
            {RANGES.map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={days === range}
                onClick={() => setRange(days)}
                className="h-8 rounded-full px-3.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none aria-pressed:bg-foreground aria-pressed:font-medium aria-pressed:text-background"
              >
                {days} Tage
              </button>
            ))}
          </fieldset>
        </div>
      </header>

      {dashboard.isPending && (
        <output aria-label="Auswertung wird geladen" className="block space-y-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </output>
      )}
      {dashboard.isError && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Auswertung konnte nicht geladen werden</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>Bitte versuche es erneut.</p>
            <Button variant="outline" size="sm" onClick={() => void dashboard.refetch()}>
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {dashboard.data && <Summary data={dashboard.data} />}
      <RecentUploads />
      {dashboard.data && (
        <details className="group">
          <summary className="cursor-pointer rounded-md text-lg font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
            Weitere Statistiken
          </summary>
          <div className="space-y-4 pt-4">
            <p className="max-w-3xl text-sm text-muted-foreground">
              Nur Summen. Gruppen mit weniger als {dashboard.data.min_group_size} Konten werden
              ausgeblendet, das Demo-Konto zählt getrennt mit.
            </p>
            <Figures data={dashboard.data} busy={dashboard.isPlaceholderData} />
          </div>
        </details>
      )}
    </div>
  )
}

/** The three numbers that answer "is it working?". */
function Summary({ data }: { data: AdminDashboard }) {
  const { photo_ok: ok, photo_failed: failed } = data.analyses
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      <KpiTile label="Foto-Uploads" value={String(ok + failed)} hint={`${data.window_days} Tage`} />
      <KpiTile
        label="Geklappt"
        value={formatPercent(analysisSuccessRate(data.analyses))}
        hint={`${ok} Belege`}
      />
      <KpiTile label="Fehlgeschlagen" value={String(failed)} hint="Gründe in der Liste" />
    </dl>
  )
}

function MiniChart({
  title,
  total,
  days,
  values,
  caption,
}: {
  title: string
  total: string
  days: readonly string[]
  values: readonly number[]
  caption: string
}) {
  return (
    <div className="min-w-0 rounded-2xl border bg-background/60 p-4">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mb-3 font-mono text-2xl font-semibold tracking-tight">{total}</p>
      <DailyBars
        days={days}
        series={[{ key: 'value', label: title, color: BAR }]}
        values={[values]}
        height={96}
        caption={caption}
      />
    </div>
  )
}

function Figures({ data, busy }: { data: AdminDashboard; busy: boolean }) {
  const days = data.daily.map((row) => row.day)
  const column = (pick: (row: AdminDashboard['daily'][number]) => number) => data.daily.map(pick)
  const span = `${data.window_days} Tage`
  const demoRate = accountsPerHundredDemoLogins(data.accounts, data.demo)
  const failures = data.failure_codes.map((row) => ({
    label: failureLabel(row.code),
    value: row.n,
    display: String(row.n),
  }))
  const photoTotal = data.analyses.photo_ok + data.analyses.photo_failed

  return (
    <div className={busy ? 'space-y-6 opacity-60' : 'space-y-6'} aria-busy={busy || undefined}>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          label="Konten"
          value={String(data.accounts.total)}
          hint={`${data.accounts.new} neu in den letzten ${span.replace('Tage', 'Tagen')}`}
        />
        <KpiTile
          label={`Aktive Konten (${span})`}
          value={String(data.accounts.active)}
          hint={`${formatPercent(percent(data.accounts.active, data.accounts.total))} aller Konten`}
        />
        <KpiTile
          label="Mit mindestens einem Beleg"
          value={formatPercent(activationRate(data.accounts))}
          hint={`${data.accounts.activated} von ${data.accounts.total} Konten`}
        />
        <KpiTile
          label={`Demo-Anmeldungen (${span})`}
          value={String(data.demo.logins)}
          hint="Das Demo-Konto teilen alle Besucher"
        />
        <KpiTile
          label={`Belege (${span})`}
          value={String(data.analyses.total)}
          hint={`${data.analyses.manual} von Hand erfasst`}
        />
        <KpiTile
          label="Erfolgsquote Foto-Analysen"
          value={formatPercent(analysisSuccessRate(data.analyses))}
          hint={`${data.analyses.photo_failed} von ${photoTotal} fehlgeschlagen`}
        />
      </dl>

      <DashboardCard title="Besucher und Konten" description={`Pro Tag, letzte ${span}.`}>
        <div className="grid gap-4 md:grid-cols-3">
          <MiniChart
            title="Demo-Anmeldungen"
            total={String(sum(column((row) => row.demo_logins)))}
            days={days}
            values={column((row) => row.demo_logins)}
            caption="Demo-Anmeldungen pro Tag"
          />
          <MiniChart
            title="Aktive Konten"
            total={String(data.accounts.active)}
            days={days}
            values={column((row) => row.active_accounts)}
            caption="Konten mit Anmeldung pro Tag"
          />
          <MiniChart
            title="Neue Konten"
            total={String(data.accounts.new)}
            days={days}
            values={column((row) => row.new_accounts)}
            caption="Neue Konten pro Tag"
          />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {demoRate === null
            ? 'Noch keine Demo-Anmeldungen im Zeitraum.'
            : `Auf 100 Demo-Anmeldungen kommen ${demoRate.toLocaleString('de-DE')} neue Konten.`}{' '}
          Das ist nur ein grober Anhaltspunkt: Demo-Besucher werden bewusst nicht einem späteren
          Konto zugeordnet.
        </p>
      </DashboardCard>

      <DashboardCard
        title="Analysen"
        description={`Belege pro Tag nach Ergebnis, letzte ${span}. Das Demo-Konto ist enthalten, seine Beispielbelege nicht.`}
        aside={
          <p className="text-sm text-muted-foreground">
            {data.analyses.total} Belege, davon {data.analyses.manual} von Hand
          </p>
        }
      >
        <DailyBars
          days={days}
          series={STATUS}
          values={STATUS.map((status) => column((row) => row[status.key]))}
          height={180}
          caption="Belege pro Tag nach Ergebnis"
        />
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Warum Analysen scheitern</h3>
            <RankedBars
              label="Fehlerarten"
              rows={failures}
              empty="Keine fehlgeschlagenen Analysen im Zeitraum"
            />
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Welcher KI-Anbieter geantwortet hat</h3>
            <RankedBars
              label="KI-Anbieter"
              rows={data.providers.map((row) => ({
                label: row.provider,
                value: row.n,
                display: String(row.n),
              }))}
              empty="Noch keine Analysen im Zeitraum"
            />
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-[2fr_1fr]">
          <MiniChart
            title="KI-Anfragen"
            total={String(sum(column((row) => row.ai_requests)))}
            days={days}
            values={column((row) => row.ai_requests)}
            caption="KI-Anfragen pro Tag (ohne Zurücksetzen des Demo-Kontos erfasst)"
          />
          <ProviderState rows={data.provider_state} />
        </div>
      </DashboardCard>

      <DashboardCard
        title="Qualität der Erkennung"
        description={`Anteil der ${data.quality.items} erkannten Positionen im Zeitraum.`}
        aside={
          <p className="text-sm text-muted-foreground">
            {data.quality.corrections_learned} neu gelernte Korrekturen
          </p>
        }
      >
        <div className="grid gap-8 md:grid-cols-2">
          <RankedBars
            label="Qualität der Positionen"
            max={100}
            rows={qualityRows(data.quality).map((row) => ({
              label: row.label,
              value: row.share ?? 0,
              display: `${formatPercent(row.share)} · ${row.n}`,
            }))}
            empty="Noch keine Positionen im Zeitraum"
          />
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Häufigste Kategorien</h3>
            <RankedBars
              label="Häufigste Kategorien"
              rows={[
                ...data.categories.map((row) => ({
                  label: row.label,
                  value: row.n,
                  display: String(row.n),
                })),
                ...(data.categories_other > 0
                  ? [
                      {
                        label: `Weitere (je unter ${data.min_group_size})`,
                        value: data.categories_other,
                        display: String(data.categories_other),
                      },
                    ]
                  : []),
              ]}
              empty="Noch keine Positionen im Zeitraum"
            />
          </div>
        </div>
      </DashboardCard>

      <DashboardCard
        title="Konten"
        description={`Wer nach der Anmeldung wirklich etwas hochlädt. Zahlen unter ${data.min_group_size} werden ausgeblendet.`}
      >
        <div className="grid gap-8 md:grid-cols-2">
          <CohortTable data={data} />
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Belege pro Konto</h3>
            <RankedBars
              label="Belege pro Konto"
              rows={data.receipts_per_account.map((row) => ({
                label: row.label,
                value: row.accounts ?? 0,
                display: row.hidden ? `unter ${data.min_group_size}` : String(row.accounts ?? 0),
              }))}
            />
          </div>
        </div>
      </DashboardCard>

      <p className="text-xs text-muted-foreground">
        Stand {formatDateTime(data.generated_at)}. Tage nach deutscher Zeit, Zeitraum ab{' '}
        {shortDay(data.from)}
      </p>
    </div>
  )
}

function ProviderState({ rows }: { rows: AdminDashboard['provider_state'] }) {
  return (
    <div className="rounded-2xl border bg-background/60 p-4">
      <h3 className="text-sm font-medium">KI-Anbieter jetzt</h3>
      {rows.length === 0 ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          Alle Anbieter verfügbar
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5 text-sm">
          {rows.map((row) => (
            <li key={row.provider} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2 rounded-full bg-danger" />
              <span>
                {row.provider} gesperrt bis {formatDateTime(row.exhausted_until)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CohortTable({ data }: { data: AdminDashboard }) {
  const cell = (value: number | null, hidden: boolean): ReactNode =>
    hidden ? (
      <span className="text-muted-foreground">unter {data.min_group_size}</span>
    ) : (
      (value ?? 0)
    )
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium">Neue Konten nach Anmeldewoche</h3>
      <table className="w-full text-sm">
        <caption className="sr-only">
          Neue Konten pro Anmeldewoche und wie viele davon Belege haben
        </caption>
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th scope="col" className="py-1.5 font-medium">
              Woche ab
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              Neue Konten
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              Davon mit Beleg
            </th>
          </tr>
        </thead>
        <tbody>
          {data.cohorts.toReversed().map((row) => (
            <tr key={row.week} className="border-b last:border-0">
              <th scope="row" className="py-1.5 text-left font-normal">
                {shortDay(row.week)}
              </th>
              <td className="py-1.5 text-right tabular-nums">{cell(row.accounts, row.hidden)}</td>
              <td className="py-1.5 text-right tabular-nums">{cell(row.activated, row.hidden)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
