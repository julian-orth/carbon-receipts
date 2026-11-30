import { ArrowDownUp, ChevronDown, Download, ExternalLink, Search, X } from 'lucide-react'
import { Link } from 'react-router'
import { useIsPhone } from '@/lib/use-is-phone'
import { cn } from '@/lib/utils'
import { type ReactNode, useId, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { CategoryTile, IntensityLegend, IntensityMeter } from '@/features/categories/CategoryTile'
import { formatFactor } from '@/features/categories/category-visuals'
import {
  type EmissionCategory,
  GROUP_LABEL,
  useEmissionCategories,
} from '@/features/categories/categories'
import {
  applyFactorFilters,
  factorsToCsv,
  groupFactors,
  isFactorSort,
  sortFactors,
  summarizeSources,
  type FactorSort,
} from './factors-logic'

const SORT_OPTIONS: ReadonlyArray<{ value: FactorSort; label: string }> = [
  { value: 'group', label: 'Nach Gruppe' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'value-asc', label: 'Wert aufsteigend' },
  { value: 'value-desc', label: 'Wert absteigend' },
]

const SECTION_TITLE =
  'text-[clamp(1.35rem,3vw,1.75rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance'
/** One swipeable line on phones instead of a wall of chips; the padding keeps focus rings. */
const CHIP_ROW = 'flex min-w-0 gap-1.5 max-sm:overflow-x-auto max-sm:p-1 sm:flex-wrap'
const FOCUS = 'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'

const SECTIONS = [
  { id: 'limitationen', label: 'Limitationen' },
  { id: 'quellen', label: 'Quellen' },
  { id: 'faktoren', label: 'Alle Faktoren' },
] as const

const dateFormatter = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' })
const formatDate = (iso: string) => dateFormatter.format(new Date(`${iso}T12:00:00`))

const LIMITATIONS: ReadonlyArray<{ title: string; text: string }> = [
  {
    title: 'Wenige belegbare Faktoren',
    text: 'Nur für einen Teil der Produkte gibt es veröffentlichte Daten, vieles wird einer ähnlichen Kategorie zugeordnet.',
  },
  {
    title: 'Nur Lebensmittel und Kraftstoff',
    text: 'Strom, Kleidung, Drogerie oder Reisen zählen nicht mit.',
  },
  {
    title: 'Durchschnittswerte',
    text: 'Herkunft, Bio, Saison und Marke gehen nicht ein, manche Produkte haben keine Kategorie.',
  },
  {
    title: 'Kraftstoff nur Verbrennung',
    text: 'Die Vorkette (etwa ein Viertel mehr) fehlt, anders als bei Lebensmitteln.',
  },
  {
    title: 'Annahmen',
    text: 'Fehlende Mengen werden geschätzt, ein Ei wiegt 60 g, ein Liter Getränk 1 kg.',
  },
]

function downloadCsv(factors: readonly EmissionCategory[]) {
  const blob = new Blob(['﻿', factorsToCsv(factors)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'emissionsfaktoren.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function FactorsPage() {
  const categories = useEmissionCategories()

  return (
    <div className="relative mx-auto max-w-6xl space-y-8 sm:space-y-14">
      <title>Datenbasis · Carbon Receipts</title>
      {/* Decorative: a faint dot grid behind the header, same as the project page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-10 -z-10 h-[420px] [background-image:radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--foreground)_22%,transparent)_1px,transparent_0)] [mask-image:radial-gradient(ellipse_at_70%_0%,black,transparent_70%)] [background-size:22px_22px]"
      />
      <header className="max-w-3xl animate-rise space-y-[18px]">
        <Link
          to="/"
          className="mb-3 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Zur App
        </Link>
        <h1 className="text-[clamp(2.125rem,6vw,3.625rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">
          Datenbasis
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          Alle Emissionsfaktoren, mit denen deine Belege berechnet werden – vollständig und mit
          Quelle. Stand: November 2026, die Werte werden nicht aktualisiert.
        </p>
        <nav aria-label="Auf dieser Seite" className="pt-1.5">
          <ul className="flex flex-wrap gap-2">
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    'inline-block rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground hover:text-foreground',
                    FOCUS,
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {categories.isPending && (
        <output aria-label="Faktoren werden geladen" className="block space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </output>
      )}

      {categories.isError && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Faktoren konnten nicht geladen werden</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>Bitte prüfe deine Verbindung und versuche es erneut.</p>
            <Button variant="outline" size="sm" onClick={() => void categories.refetch()}>
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {categories.isSuccess &&
        (categories.data.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            Es sind noch keine Emissionsfaktoren hinterlegt.
          </p>
        ) : (
          <FactorsContent factors={categories.data} />
        ))}
    </div>
  )
}

function FactorsContent({ factors }: { factors: EmissionCategory[] }) {
  const [query, setQuery] = useState('')
  const [groupFilter, setGroupFilter] = useState<ReadonlySet<string>>(new Set())
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [sort, setSort] = useState<FactorSort>('group')
  const searchId = useId()
  const sortId = useId()
  const groups = groupFactors(factors)
  const sources = summarizeSources(factors)
  const visible = applyFactorFilters(factors, { query, groups: groupFilter, sourceUrl })
  const visibleGroups = groupFactors(visible)
  const flat = sort === 'group' ? [] : sortFactors(visible, sort)
  const filtering = query.trim() !== '' || groupFilter.size > 0 || sourceUrl !== null
  const toggleGroup = (group: string) =>
    setGroupFilter((current) => {
      const next = new Set(current)
      if (!next.delete(group)) next.add(group)
      return next
    })
  const reset = () => {
    setQuery('')
    setGroupFilter(new Set())
    setSourceUrl(null)
  }
  const withoutSource = factors.filter((factor) => !factor.source_url).length

  return (
    <>
      <dl className="grid grid-cols-3 overflow-hidden rounded-2xl lime-surface">
        <Stat label="Faktoren" value={factors.length} />
        <Stat label="Gruppen" value={groups.length} />
        <Stat label="Quellen" value={sources.length} />
      </dl>

      {/* Honest but quiet: a footnote to the figures above, not a warning against using them. */}
      <section
        id="limitationen"
        aria-labelledby="limitations-title"
        className="scroll-mt-24 border-l-2 border-border pl-4 sm:pl-5"
      >
        <h2 id="limitations-title" className="font-semibold tracking-tight">
          Limitationen
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Gut zur Orientierung, aber nicht alles ist eingerechnet.
        </p>
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
          {LIMITATIONS.map((item) => (
            <li key={item.title}>
              <span className="font-medium text-foreground">{item.title}.</span> {item.text}
            </li>
          ))}
        </ul>
      </section>

      <section id="quellen" aria-labelledby="sources-title" className="scroll-mt-24 space-y-5">
        <h2 id="sources-title" className={SECTION_TITLE}>
          Quellen
        </h2>
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {sources.map((source) => (
            <li key={source.url} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex min-w-0 items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="min-w-0">{source.name}</span>
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only">(öffnet in neuem Tab)</span>
              </a>
              <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                {source.capturedOn && (
                  <span>
                    Erfasst am{' '}
                    <time dateTime={source.capturedOn}>{formatDate(source.capturedOn)}</time>
                  </span>
                )}
                <span className="font-mono">
                  {source.count} {source.count === 1 ? 'Faktor' : 'Faktoren'}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          „Erfasst am“ nennt den Tag, an dem die Werte aus der Quelle in die Datenbank übernommen
          wurden. Seitdem wurden sie nicht erneut abgerufen.
        </p>
        {withoutSource > 0 && (
          <p role="alert" className="text-sm text-warning-foreground">
            {withoutSource} {withoutSource === 1 ? 'Faktor hat' : 'Faktoren haben'} keinen
            Quellenlink.
          </p>
        )}
      </section>

      <section id="faktoren" aria-labelledby="factors-title" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="factors-title" className={SECTION_TITLE}>
              Alle Faktoren
            </h2>
            <p aria-live="polite" className="mt-0.5 text-sm text-muted-foreground">
              {filtering
                ? `${visible.length} von ${factors.length} Faktoren`
                : `${factors.length} Faktoren in ${groups.length} Gruppen`}
            </p>
          </div>
          <Button variant="outline" onClick={() => downloadCsv(factors)}>
            <Download aria-hidden="true" />
            Als CSV herunterladen
          </Button>
        </div>

        <div className="space-y-3 rounded-2xl border bg-card p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 flex-1">
              <label htmlFor={searchId} className="sr-only">
                Faktoren durchsuchen
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="z. B. Käse, Tab. 3, Diesel"
                className="h-10 pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor={sortId} className="text-sm text-muted-foreground">
                Sortierung
              </label>
              <div className="relative">
                <ArrowDownUp
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <select
                  id={sortId}
                  value={sort}
                  onChange={(event) => {
                    if (isFactorSort(event.target.value)) setSort(event.target.value)
                  }}
                  className="h-10 cursor-pointer appearance-none rounded-lg border border-input bg-transparent pr-9 pl-9 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </div>
            </div>
          </div>

          <fieldset
            aria-label="Nach Gruppe filtern"
            className="m-0 grid min-w-0 gap-x-3 gap-y-1.5 border-0 p-0 sm:grid-cols-[4.5rem_1fr]"
          >
            <span aria-hidden="true" className="pt-1.5 text-xs font-medium text-muted-foreground">
              Gruppe
            </span>
            <div className={CHIP_ROW}>
              {groups.map(({ group, label, factors: list }) => (
                <FilterChip
                  key={group}
                  pressed={groupFilter.has(group)}
                  onClick={() => toggleGroup(group)}
                >
                  {label}
                  <span className="font-mono text-[11px] opacity-70">{list.length}</span>
                </FilterChip>
              ))}
            </div>
          </fieldset>

          {sources.length > 1 && (
            <fieldset
              aria-label="Nach Quelle filtern"
              className="m-0 grid min-w-0 gap-x-3 gap-y-1.5 border-0 border-t p-0 pt-3 sm:grid-cols-[4.5rem_1fr]"
            >
              <span aria-hidden="true" className="pt-1.5 text-xs font-medium text-muted-foreground">
                Quelle
              </span>
              <div className={CHIP_ROW}>
                {sources.map((source) => (
                  <FilterChip
                    key={source.url}
                    pressed={sourceUrl === source.url}
                    onClick={() => setSourceUrl(sourceUrl === source.url ? null : source.url)}
                  >
                    {source.name.split(' – ')[0]}
                    <span className="font-mono text-[11px] opacity-70">{source.count}</span>
                  </FilterChip>
                ))}
              </div>
            </fieldset>
          )}

          {filtering && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <X aria-hidden="true" />
              Filter zurücksetzen
            </Button>
          )}
        </div>

        <div className="space-y-1">
          <IntensityLegend className="text-xs" />
          <p className="text-xs text-muted-foreground">
            Werte je Stück oder Portion sind damit nicht vergleichbar und haben keine Balken.
          </p>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {query.trim()
              ? `Kein Faktor passt zu „${query.trim()}“.`
              : 'Kein Faktor passt zu den gewählten Filtern.'}
          </p>
        ) : sort === 'group' ? (
          <div className="space-y-3 sm:space-y-8">
            {visibleGroups.map((group) => (
              <FactorGroupSection key={group.group} {...group} filtering={filtering} />
            ))}
          </div>
        ) : (
          <FactorList label="Alle Faktoren, sortiert" factors={flat} showGroup />
        )}
      </section>
    </>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1.5 border-black/15 p-3 not-first:border-l sm:p-6">
      <dt className="text-sm leading-snug opacity-80">{label}</dt>
      <dd className="font-mono text-[clamp(2.4rem,5vw,3.5rem)] leading-none font-medium tracking-[-0.05em]">
        {value}
      </dd>
    </div>
  )
}

function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${
        pressed
          ? 'border-primary bg-primary text-primary-foreground'
          : 'bg-background hover:bg-muted'
      }`}
    >
      {children}
    </button>
  )
}

function FactorGroupSection({
  group,
  label,
  factors,
  filtering,
}: {
  group: string
  label: string
  factors: EmissionCategory[]
  filtering: boolean
}) {
  const id = `factor-group-${group}`
  // On phones the groups start closed, a search or filter opens what it found.
  const folds = useIsPhone() && !filtering
  const [open, setOpen] = useState(false)
  const title = (
    <>
      <CategoryTile category={{ slug: group, category_group: group }} size="sm" />
      {label}
      <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs font-normal text-muted-foreground">
        {factors.length}
      </span>
    </>
  )
  return (
    <section aria-labelledby={id} className="space-y-2.5">
      <h3 id={id} className="text-base font-semibold tracking-tight">
        {folds ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className={cn('flex w-full items-center gap-2.5 rounded-lg text-left', FOCUS)}
          >
            {title}
            <ChevronDown
              aria-hidden="true"
              className={cn('ml-auto size-4 text-muted-foreground', open && 'rotate-180')}
            />
          </button>
        ) : (
          <span className="flex items-center gap-2.5">{title}</span>
        )}
      </h3>
      {(!folds || open) && <FactorList labelledBy={id} factors={factors} />}
    </section>
  )
}

const ROW_GRID =
  'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 md:grid-cols-[2.5rem_minmax(0,0.8fr)_12rem_minmax(0,1.8fr)] md:gap-x-5'

function FactorList({
  factors,
  label,
  labelledBy,
  showGroup = false,
}: {
  factors: EmissionCategory[]
  label?: string
  labelledBy?: string
  showGroup?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div
        aria-hidden="true"
        className={cn(
          ROW_GRID,
          'hidden border-b bg-muted/60 px-4 py-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase md:grid',
        )}
      >
        <span className="col-span-2">Produkt</span>
        <span className="text-right">Faktor</span>
        <span>Quelle</span>
      </div>
      <ul aria-label={label} aria-labelledby={labelledBy} className="divide-y">
        {factors.map((factor) => (
          <li
            key={factor.id}
            className={cn(
              ROW_GRID,
              'px-4 py-2.5 transition-colors even:bg-muted/25 hover:bg-brand/15 dark:hover:bg-brand/10',
            )}
          >
            <CategoryTile category={factor} />
            <div className="min-w-0">
              <p className="text-sm font-medium [overflow-wrap:anywhere] hyphens-auto">
                {factor.label}
              </p>
              {showGroup && (
                <p className="text-xs text-muted-foreground">
                  {GROUP_LABEL[factor.category_group] ?? factor.category_group}
                </p>
              )}
            </div>
            <p className="flex items-center justify-end gap-3 text-right">
              <span className="inline-flex w-4 justify-end">
                <IntensityMeter category={factor} />
              </span>
              <span className="font-mono text-sm font-medium tabular-nums">
                {formatFactor(factor)}
              </span>
            </p>
            <p className="col-span-3 col-start-1 text-xs text-muted-foreground max-sm:line-clamp-1 md:col-span-1 md:col-start-auto">
              {factor.source_url ? (
                <a
                  href={factor.source_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="rounded-sm underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {factor.source}
                  <span className="sr-only"> (öffnet in neuem Tab)</span>
                </a>
              ) : (
                factor.source
              )}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
