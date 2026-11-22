import { ArrowUpRight, Code, FileText, Play } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'
import { ProjectDiagram } from './ProjectDiagram'

const AUTHOR = { name: 'Julian Orth', url: 'https://julianorth.de' } as const
const REPO_URL = 'https://github.com/julian-orth/carbon-receipts'

const DECISIONS = [
  {
    title: 'Die KI schlägt vor, der Code rechnet',
    what: 'Das Modell liest nur den Bon und schlägt eine Kategorie vor. Jeder CO₂e-Wert ist Menge mal Faktor und kommt aus einer einzigen, getesteten Funktion.',
    why: 'Ein Sprachmodell rechnet nicht zuverlässig und kann keine Quelle nennen. So lässt sich jede Zahl auf eine Tabellenzeile in der Studie zurückführen.',
    limit:
      'Die Kategorie kann trotzdem falsch sein, dafür gibt es die Review-Seite. Wie oft das passiert, habe ich noch nicht gemessen.',
  },
  {
    title: 'Die Datenbank schützt, nicht nur die App',
    what: 'Row Level Security auf jeder Tabelle, nur die nötigsten Rechte pro Spalte, ein Trigger für erlaubte Status-Wechsel. Fotos sind nur im eigenen Ordner abrufbar.',
    why: 'Die App läuft im Browser, und ein Nutzer kann sie umgehen. Die Regeln müssen dort gelten, wo die Daten liegen.',
    limit:
      'Das ist nur so gut wie die Tests dazu. Es gibt rund 100 Datenbank-Tests pro Rolle. Ein externes Audit hatte das Projekt nicht, ich habe es einmal selbst durchgesehen.',
  },
  {
    title: 'Fehlende Mengen schätzen, markieren, lernen',
    what: 'Auf Bons steht selten die Packungsgröße. Das Modell darf eine typische Größe vorschlagen. Sie wird als geschätzt gespeichert und in der Review markiert. Korrekturen merkt sich die App pro Produkt.',
    why: 'Mein erster echter Kaufland-Bon: Von 13 Positionen bekamen nur 3 einen Wert. Nach der Änderung waren es 10 von 12.',
    limit:
      'Eine Schätzung bleibt eine Schätzung. Dasselbe Produkt mit einer anderen Abkürzung auf einem anderen Bon lernt die App getrennt.',
  },
  {
    title: 'Gratis-KI als feste Randbedingung',
    what: 'Gemini Flash zuerst, Groq als Ersatz. Ist ein Modell überlastet, geht es sofort weiter, statt zu warten. Ist das Tageskontingent leer, merkt sich die App das und fragt nicht weiter an. Pro Nutzer gibt es 5 Analysen am Tag.',
    why: 'Ich zahle nichts, und die Gratis-Kontingente sind knapp (Gemini: 20 Anfragen pro Tag und Modell, am 11.11.2026 gemessen). Die Zahlen ändern sich ohne Ankündigung, deshalb steht keine Grenze fest im Code. Die App reagiert auf die Antworten der Anbieter.',
    limit:
      'Tokens werden nicht mitgezählt. Gemini meldet kein Restkontingent, die App merkt es erst bei der ersten Ablehnung.',
  },
  {
    title: 'Feste Faktoren statt laufender Updates',
    what: 'Die Faktoren habe ich aus den Studien in Migrationen übertragen. Zur Laufzeit wird nichts abgerufen. Die Werte sind ein fester Stand (November 2026).',
    why: 'Ein gespeicherter CO₂e-Wert stimmt dadurch immer mit der Tabelle überein. Ich brauche keine Kopie des Faktors pro Position.',
    limit:
      'Sobald ein Faktor geändert wird, brauche ich diese Kopie doch. Sonst würden alte und neue Belege unterschiedlich rechnen.',
  },
] as const

const LIMITS = [
  {
    title: 'Die Genauigkeit der KI ist noch nicht gemessen',
    text: 'Ich will sie von Hand an echten Bons prüfen. Bis dahin zeigt die Seite Datenbasis „noch nicht gemessen“ statt erfundener Prozentwerte.',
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
  'Tailwind + shadcn/ui',
  'Supabase: Postgres, Auth, Storage, Realtime, Edge Functions',
  'Gemini Flash · Groq',
  'Zod',
  'Vitest · pgTAP · Playwright · axe',
  'GitHub Actions · Vercel',
] as const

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
        'inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        primary
          ? 'border-transparent bg-foreground text-background hover:bg-foreground/85'
          : 'bg-card hover:bg-muted',
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60" />
      <span className="sr-only">(öffnet in neuem Tab)</span>
    </a>
  )
}

export function AboutPage() {
  return (
    <article className="mx-auto max-w-6xl space-y-16">
      <title>Über dieses Projekt · Carbon Receipts</title>

      <header className="animate-rise space-y-5">
        <Link
          to="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Zur App
        </Link>
        <h1 className="text-4xl font-semibold tracking-[-0.035em] sm:text-[44px] sm:leading-[1.05]">
          Über dieses Projekt
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground sm:text-[17px]">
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
            className="rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Play aria-hidden="true" className="size-4" />
            Demo ansehen
          </Link>
        </div>
      </header>

      <section aria-labelledby="flow-title" className="space-y-5">
        <div>
          <h2 id="flow-title" className="text-2xl font-semibold tracking-tight">
            Was passiert mit einem Beleg?
          </h2>
          <p className="mt-1.5 max-w-2xl text-muted-foreground">
            Der wichtigste Gedanke steckt in der Farbe: Die KI liest und schlägt vor. Gerechnet wird
            ohne sie.
          </p>
        </div>
        <ProjectDiagram />
      </section>

      <section aria-labelledby="decisions-title" className="space-y-5">
        <div>
          <h2 id="decisions-title" className="text-2xl font-semibold tracking-tight">
            Fünf Entscheidungen
          </h2>
          <p className="mt-1.5 max-w-2xl text-muted-foreground">
            Zu jeder steht dabei, was es mich gekostet hat. Alle weiteren Entscheidungen stehen im
            Protokoll im Repository, auch die, die ich später ändern musste.
          </p>
        </div>
        <ol className="space-y-3.5">
          {DECISIONS.map((decision, index) => (
            <li key={decision.title} className="rounded-2xl border bg-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-8 place-items-center rounded-lg bg-brand font-mono text-sm font-semibold text-brand-foreground"
                >
                  {index + 1}
                </span>
                <h3 className="text-lg font-semibold tracking-tight">{decision.title}</h3>
              </div>
              <dl className="mt-4 grid gap-x-8 gap-y-4 text-sm md:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Was ich gemacht habe
                  </dt>
                  <dd className="mt-1.5 leading-relaxed">{decision.what}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Warum
                  </dt>
                  <dd className="mt-1.5 leading-relaxed">{decision.why}</dd>
                </div>
                <div className="rounded-xl bg-warning-soft p-3.5 text-warning-foreground">
                  <dt className="text-xs font-medium tracking-wide uppercase opacity-80">Grenze</dt>
                  <dd className="mt-1.5 leading-relaxed">{decision.limit}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="limits-title" className="space-y-5">
        <div>
          <h2 id="limits-title" className="text-2xl font-semibold tracking-tight">
            Was die App nicht kann
          </h2>
          <p className="mt-1.5 max-w-2xl text-muted-foreground">
            Die Ergebnisse sind eine Orientierung, kein Gutachten.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-2">
          {LIMITS.map((limit) => (
            <li key={limit.title} className="rounded-2xl border bg-card p-4">
              <p className="text-sm font-medium">{limit.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{limit.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="quality-title" className="space-y-5">
        <h2 id="quality-title" className="text-2xl font-semibold tracking-tight">
          Wie ich es abgesichert habe
        </h2>
        <dl className="grid gap-3 sm:grid-cols-3">
          {NUMBERS.map((item, index) => (
            <div
              key={item.label}
              className={cn(
                'rounded-2xl border p-4',
                [
                  'border-emerald-200 bg-emerald-50 dark:border-emerald-400/25 dark:bg-emerald-400/10',
                  'border-amber-200 bg-amber-50 dark:border-amber-400/25 dark:bg-amber-400/10',
                  'border-sky-200 bg-sky-50 dark:border-sky-400/25 dark:bg-sky-400/10',
                ][index],
              )}
            >
              <dd className="font-mono text-3xl font-semibold tracking-tight">{item.value}</dd>
              <dt className="mt-1 text-xs leading-snug text-foreground/65">{item.label}</dt>
            </div>
          ))}
        </dl>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Der End-to-End-Test läuft den ganzen Weg durch: Anmeldung, Upload, KI (dort ein
          Test-Anbieter statt echter Modelle), Realtime, Review, Dashboard. Dazu kommt eine
          Zugänglichkeitsprüfung mit axe. Die CI prüft bei jedem Push Format, Lint, Typen, Tests,
          Build, Datenbank-Tests und E2E.
        </p>
      </section>

      <section aria-labelledby="built-title" className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <h2 id="built-title" className="text-2xl font-semibold tracking-tight">
            Wie ich es gebaut habe
          </h2>
          <p className="leading-relaxed text-muted-foreground">
            Ich habe das Projekt zusammen mit Claude Code von Anthropic geschrieben, deshalb steht
            Claude als Co-Autor in den Commits. Die Idee, den Umfang, die Anforderungen, die
            Durchsicht jeder Änderung und das Testen mit echten Bons habe ich gemacht. Die
            Emissionsfaktoren habe ich aus den Studien gelesen, sie sind nicht generiert.
          </p>
        </div>
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight">Womit</h2>
          <ul className="flex flex-wrap gap-2">
            {STACK.map((item) => (
              <li key={item} className="rounded-full border bg-card px-3 py-1 text-sm">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  )
}
