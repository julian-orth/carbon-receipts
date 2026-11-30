import { ArrowUpRight, Code, FileText, Play } from 'lucide-react'
import { Link } from 'react-router'
import { useIsPhone } from '@/lib/use-is-phone'
import { cn } from '@/lib/utils'
import { ProjectDiagram } from './ProjectDiagram'

const AUTHOR = { name: 'Julian Orth', url: 'https://julianorth.de' } as const
const REPO_URL = 'https://github.com/julian-orth/carbon-receipts'

const DECISIONS = [
  {
    title: 'Die KI schlägt vor, der Code rechnet',
    tag: 'Das Modell liest, die Zahl kommt aus einer Tabelle.',
    what: 'Das Modell liest nur den Bon und schlägt eine Kategorie vor. Jeder CO₂e-Wert ist Menge mal Faktor und kommt aus einer einzigen, getesteten Funktion.',
    why: 'Ein Sprachmodell rechnet nicht zuverlässig und kann keine Quelle nennen. So lässt sich jede Zahl auf eine Tabellenzeile in der Studie zurückführen.',
    limit:
      'Die Kategorie kann trotzdem falsch sein, dafür gibt es die Review-Seite. Wie oft das passiert, habe ich erst an einem Bon gemessen.',
  },
  {
    title: 'Die Datenbank schützt, nicht nur die App',
    tag: 'Die Regeln gelten dort, wo die Daten liegen.',
    what: 'Row Level Security auf jeder Tabelle, nur die nötigsten Rechte pro Spalte, ein Trigger für erlaubte Status-Wechsel. Fotos sind nur im eigenen Ordner abrufbar.',
    why: 'Die App läuft im Browser, und ein Nutzer kann sie umgehen. Die Regeln müssen dort gelten, wo die Daten liegen.',
    limit:
      'Das ist nur so gut wie die Tests dazu. Es gibt rund 100 Datenbank-Tests pro Rolle. Ein externes Audit hatte das Projekt nicht, ich habe es einmal selbst durchgesehen.',
  },
  {
    title: 'Fehlende Mengen schätzen, markieren, lernen',
    tag: 'Geschätzt ist erlaubt, solange man es sieht.',
    what: 'Auf Bons steht selten die Packungsgröße. Das Modell darf eine typische Größe vorschlagen. Sie wird als geschätzt gespeichert und in der Review markiert. Korrekturen merkt sich die App pro Produkt.',
    why: 'Mein erster echter Kaufland-Bon: Von 13 Positionen bekamen nur 3 einen Wert. Nach der Änderung waren es 10 von 12.',
    limit:
      'Eine Schätzung bleibt eine Schätzung. Dasselbe Produkt mit einer anderen Abkürzung auf einem anderen Bon lernt die App getrennt.',
  },
  {
    title: 'Gratis-KI als feste Randbedingung',
    tag: 'Ohne Budget, aber mit Plan B.',
    what: 'Gemini Flash zuerst, Groq als Ersatz. Ist ein Modell überlastet, geht es sofort weiter, statt zu warten. Ist das Tageskontingent leer, merkt sich die App das und fragt nicht weiter an. Pro Nutzer gibt es 5 Analysen am Tag.',
    why: 'Ich zahle nichts, und die Gratis-Kontingente sind knapp (Gemini: 20 Anfragen pro Tag und Modell, am 11.11.2026 gemessen). Die Zahlen ändern sich ohne Ankündigung, deshalb steht keine Grenze fest im Code. Die App reagiert auf die Antworten der Anbieter.',
    limit:
      'Tokens werden nicht mitgezählt. Gemini meldet kein Restkontingent, die App merkt es erst bei der ersten Ablehnung.',
  },
  {
    title: 'Feste Faktoren statt laufender Updates',
    tag: 'Ein fester Stand statt Live-Daten.',
    what: 'Die Faktoren habe ich aus den Studien in Migrationen übertragen. Zur Laufzeit wird nichts abgerufen. Die Werte sind ein fester Stand (November 2026).',
    why: 'Ein gespeicherter CO₂e-Wert stimmt dadurch immer mit der Tabelle überein. Ich brauche keine Kopie des Faktors pro Position.',
    limit:
      'Sobald ein Faktor geändert wird, brauche ich diese Kopie doch. Sonst würden alte und neue Belege unterschiedlich rechnen.',
  },
] as const

const LIMITS = [
  {
    title: 'Die Genauigkeit der KI ist kaum gemessen',
    text: 'Bisher ist nur ein echter Bon geprüft. Das sagt wenig. Menge und CO₂-Summe sind noch gar nicht gemessen.',
  },
  {
    title: 'Nur Lebensmittel und Kraftstoff',
    text: 'Für andere Bereiche gibt es keine veröffentlichten Faktoren, die sich auf einen einzelnen Beleg anwenden lassen.',
  },
  {
    title: 'Ein Durchschnittswert je Kategorie',
    text: 'Herkunft, Bio, Saison und Marke gehen nicht ein. Zwei Tomaten-Positionen werden gleich gerechnet.',
  },
  {
    title: 'Kraftstoff nur mit der Verbrennung',
    text: 'Die Vorkette fehlt und würde etwa ein Viertel dazurechnen. Kraftstoff und Lebensmittel sind deshalb nicht direkt vergleichbar.',
  },
  {
    title: 'Keine Bank-Exporte, keine PDFs',
    text: 'Eine Bankzeile enthält keine Artikel, nur eine Summe. Mit Faktoren pro Euro wäre ich um den Faktor 2 bis 5 daneben, und der Unterschied zwischen Rindfleisch und Gemüse ginge verloren.',
  },
  {
    title: 'Die Demo hat ein Tageslimit',
    text: 'Wenn die Gratis-Kontingente aufgebraucht sind, sagt die App das und nennt, wann es wieder geht. Es gibt keine erfundenen Ergebnisse.',
  },
] as const

const NUMBERS = [
  { value: '400+', label: 'Unit- und Komponententests (Vitest)' },
  { value: '~100', label: 'Datenbank-Tests (pgTAP), u. a. Rechte pro Rolle' },
  { value: '75', label: 'Emissionsfaktoren aus 3 Quellen' },
] as const

const STACK = [
  'React 19',
  'TypeScript (strict)',
  'Vite',
  'TanStack Query',
  'Tailwind',
  'shadcn/ui',
  'Zod',
  'Supabase',
  'Postgres',
  'Auth',
  'Storage',
  'Realtime',
  'Edge Functions',
  'Gemini Flash',
  'Groq',
  'Vitest',
  'pgTAP',
  'Playwright',
  'axe',
  'GitHub Actions',
  'Vercel',
] as const

const SECTIONS = [
  { id: 'ablauf', label: 'Ablauf' },
  { id: 'entscheidungen', label: 'Entscheidungen' },
  { id: 'grenzen', label: 'Grenzen' },
  { id: 'absicherung', label: 'Absicherung' },
  { id: 'bau', label: 'Bau und Stack' },
] as const

const FOCUS = 'focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
const SECTION_TITLE =
  'text-[clamp(1.5rem,3.4vw,2.125rem)] leading-[1.1] font-semibold tracking-[-0.035em] text-balance'

function ExternalLinkButton({
  href,
  icon: Icon,
  children,
  primary = false,
}: {
  href: string
  icon: typeof Code
  children: string
  primary?: boolean
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        'inline-flex h-[42px] items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors',
        FOCUS,
        primary
          ? 'border-transparent bg-foreground text-background hover:bg-foreground/85'
          : 'bg-card hover:border-foreground',
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60" />
      <span className="sr-only">(öffnet in neuem Tab)</span>
    </a>
  )
}

function SectionHeader({ id, title, children }: { id: string; title: string; children?: string }) {
  return (
    <div className="max-w-[64ch] space-y-2">
      <h2 id={id} className={SECTION_TITLE}>
        {title}
      </h2>
      {children && <p className="leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  )
}

function DecisionItem({
  decision,
  index,
}: {
  decision: (typeof DECISIONS)[number]
  index: number
}) {
  const phone = useIsPhone()
  const label =
    'font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-muted-foreground'
  return (
    <li>
      {/* `name` makes the group exclusive: opening one closes the other, so there is one text block at a time. */}
      <details
        name="decision"
        open={!phone && index === 0}
        className="group rounded-xl border bg-card open:border-foreground open:shadow-[0_10px_24px_-16px_rgba(18,20,18,0.45)]"
      >
        <summary
          className={cn(
            'grid list-none grid-cols-[auto_1fr_auto] items-center gap-x-4 rounded-xl p-4 sm:px-[18px] [&::-webkit-details-marker]:hidden',
            FOCUS,
          )}
        >
          <span
            aria-hidden="true"
            className="row-span-2 grid size-[38px] place-items-center rounded-lg bg-brand font-mono text-[15px] font-semibold text-brand-foreground"
          >
            {index + 1}
          </span>
          <h3 className="col-start-2 text-lg leading-tight font-semibold tracking-tight">
            {decision.title}
          </h3>
          <span className="col-start-2 row-start-2 mt-0.5 text-sm text-muted-foreground">
            {decision.tag}
          </span>
          <span
            aria-hidden="true"
            className="col-start-3 row-span-2 mr-1.5 size-2.5 rotate-45 border-r-2 border-b-2 border-foreground transition-transform group-open:-rotate-[135deg] motion-reduce:transition-none"
          />
        </summary>
        <dl className="grid gap-3.5 px-4 pb-4 sm:px-[18px] sm:pb-[18px] md:grid-cols-3">
          <div className="space-y-1.5 rounded-lg border bg-muted/50 p-4">
            <dt className={label}>Was ich gemacht habe</dt>
            <dd className="text-sm leading-relaxed">{decision.what}</dd>
          </div>
          <div className="space-y-1.5 rounded-lg border bg-muted/50 p-4">
            <dt className={label}>Warum</dt>
            <dd className="text-sm leading-relaxed">{decision.why}</dd>
          </div>
          <div className="space-y-1.5 rounded-lg border border-warning/30 bg-warning-soft p-4 text-warning-foreground">
            <dt className={cn(label, 'text-warning-foreground opacity-85')}>Grenze</dt>
            <dd className="text-sm leading-relaxed">{decision.limit}</dd>
          </div>
        </dl>
      </details>
    </li>
  )
}

/** A card; on phones only the title, the explanation opens on tap. */
function LimitItem({ title, text }: { title: string; text: string }) {
  const phone = useIsPhone()
  const body = <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
  return (
    <li className="rounded-t-sm rounded-b-xl border border-t-[3px] border-t-foreground bg-card p-3 sm:p-4 sm:pb-[18px]">
      {phone ? (
        <details>
          <summary className={cn('rounded-sm text-sm font-semibold tracking-tight', FOCUS)}>
            {title}
          </summary>
          <div className="pt-1.5">{body}</div>
        </details>
      ) : (
        <div className="space-y-1.5">
          <h3 className="leading-snug font-semibold tracking-tight">{title}</h3>
          {body}
        </div>
      )}
    </li>
  )
}

export function AboutPage() {
  return (
    <article className="relative mx-auto max-w-6xl space-y-20 max-lg:space-y-16 max-sm:space-y-10">
      <title>Über dieses Projekt · Carbon Receipts</title>

      {/* Decorative: a soft lime glow and a faint dot grid behind the header. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-10 -z-10 h-[520px] [background-image:radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--foreground)_22%,transparent)_1px,transparent_0)] [mask-image:radial-gradient(ellipse_at_70%_0%,black,transparent_70%)] [background-size:22px_22px]"
      />

      <header className="max-w-3xl space-y-[18px]">
        <Link
          to="/"
          className="mb-3 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Zur App
        </Link>
        <h1 className="text-[clamp(2.125rem,6vw,3.625rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">
          Über dieses Projekt
        </h1>
        <p className="max-w-[62ch] text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          Carbon Receipts ist mein Portfolio-Projekt. Du fotografierst einen Kassenbon, die App
          liest die Positionen und zeigt, wie viel CO₂ der Einkauf verursacht hat. Diese Seite
          erklärt, wie das technisch läuft, was ich bewusst so entschieden habe und wo die Grenzen
          sind.
        </p>
        <p className="text-sm text-muted-foreground">
          Von <span className="font-medium text-foreground">{AUTHOR.name}</span> ·{' '}
          <a
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer noopener"
            className={cn(
              'rounded-sm text-foreground underline underline-offset-4 hover:text-foreground',
              FOCUS,
            )}
          >
            julianorth.de
            <span className="sr-only"> (öffnet in neuem Tab)</span>
          </a>
        </p>
        <div className="flex flex-wrap gap-2.5">
          <ExternalLinkButton href={REPO_URL} icon={Code} primary>
            Code auf GitHub
          </ExternalLinkButton>
          <ExternalLinkButton href={`${REPO_URL}/blob/main/docs/decisions.md`} icon={FileText}>
            Entscheidungsprotokoll
          </ExternalLinkButton>
          <Link
            to="/login"
            className={cn(
              'inline-flex h-[42px] items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium transition-colors hover:border-foreground',
              FOCUS,
            )}
          >
            <Play aria-hidden="true" className="size-4" />
            Demo ansehen
          </Link>
        </div>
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

      <section id="ablauf" aria-labelledby="flow-title" className="scroll-mt-24 space-y-6">
        <SectionHeader id="flow-title" title="Was passiert mit einem Beleg?">
          Fünf Schritte vom Foto bis zum CO₂-Wert. Auf jedem Zettel siehst du, wie aus einer Zeile
          auf dem Bon eine Zahl wird.
        </SectionHeader>
        <ProjectDiagram />
      </section>

      <section
        id="entscheidungen"
        aria-labelledby="decisions-title"
        className="scroll-mt-24 space-y-6"
      >
        <SectionHeader id="decisions-title" title="Fünf Entscheidungen">
          Zu jeder steht dabei, was es mich gekostet hat. Alle weiteren Entscheidungen stehen im
          Protokoll im Repository, auch die, die ich später ändern musste.
        </SectionHeader>
        <ol className="space-y-2.5">
          {DECISIONS.map((decision, index) => (
            <DecisionItem key={decision.title} decision={decision} index={index} />
          ))}
        </ol>
      </section>

      <section id="grenzen" aria-labelledby="limits-title" className="scroll-mt-24 space-y-6">
        <SectionHeader id="limits-title" title="Was die App nicht kann">
          Die Ergebnisse sind eine Orientierung, kein Gutachten.
        </SectionHeader>
        <ul className="grid gap-2 sm:gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {LIMITS.map((limit) => (
            <LimitItem key={limit.title} {...limit} />
          ))}
        </ul>
      </section>

      <section id="absicherung" aria-labelledby="quality-title" className="scroll-mt-24 space-y-6">
        <SectionHeader id="quality-title" title="Wie ich es abgesichert habe" />
        <dl className="grid overflow-hidden rounded-2xl lime-surface sm:grid-cols-3">
          {NUMBERS.map((item) => (
            <div
              key={item.label}
              className="flex flex-col-reverse justify-end gap-1.5 border-black/15 p-6 not-first:border-t max-sm:flex-row-reverse max-sm:items-center max-sm:gap-4 max-sm:px-4 max-sm:py-3 sm:not-first:border-t-0 sm:not-first:border-l"
            >
              <dd className="font-mono text-[clamp(2.4rem,5vw,3.5rem)] leading-none font-medium tracking-[-0.05em]">
                {item.value}
              </dd>
              <dt className="text-sm leading-snug opacity-80 max-sm:flex-1">{item.label}</dt>
            </div>
          ))}
        </dl>
        <p className="max-w-[72ch] text-[15px] leading-relaxed text-muted-foreground">
          Der End-to-End-Test läuft den ganzen Weg durch: Anmeldung, Upload, KI (dort ein
          Test-Anbieter statt echter Modelle), Realtime, Review, Dashboard. Dazu kommt eine
          Zugänglichkeitsprüfung mit axe. Die CI prüft bei jedem Push Format, Lint, Typen, Tests,
          Build, Datenbank-Tests und E2E.
        </p>
      </section>

      <section
        id="bau"
        aria-label="Wie ich es gebaut habe und womit"
        className="grid scroll-mt-24 items-start gap-10 md:grid-cols-2"
      >
        <div className="space-y-3.5">
          <h2 className="text-[clamp(1.4rem,3vw,1.75rem)] font-semibold tracking-tight">
            Wie ich es gebaut habe
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Ich habe das Projekt zusammen mit Claude Code von Anthropic geschrieben, deshalb steht
            Claude in den bisherigen Commits als Co-Autor. Die Idee, den Umfang, die Anforderungen,
            die Durchsicht jeder Änderung und das Testen mit echten Bons habe ich gemacht. Die
            Emissionsfaktoren habe ich aus den Studien gelesen, sie sind nicht generiert.
          </p>
        </div>
        <div className="space-y-3.5">
          <h2 className="text-[clamp(1.4rem,3vw,1.75rem)] font-semibold tracking-tight">Womit</h2>
          <ul className="flex flex-wrap gap-2">
            {STACK.map((item) => (
              <li key={item} className="rounded-full border bg-card px-3 py-1.5 text-[13.5px]">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  )
}
