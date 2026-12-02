import type { CSSProperties } from 'react'
import {
  ArrowRight,
  Camera,
  Copy,
  Download,
  Fuel,
  Info,
  type LucideIcon,
  Moon,
  PenLine,
  Play,
  Radio,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { getAuthErrorMessage } from '@/features/auth/errors'
import { demoCredentials, useDemoSignIn } from '@/features/auth/mutations'
import { cn } from '@/lib/utils'
import { MediaFrame } from './MediaFrame'
import { ReceiptShowcase } from './ReceiptShowcase'

const STEPS: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: 'Bon fotografieren',
    text: 'Foto hochladen, per Klick oder Drag and drop. Ohne Bon zur Hand läuft ein Beispielbeleg durch die ganze Verarbeitung.',
    icon: Camera,
  },
  {
    title: 'Die KI liest, du prüfst',
    text: 'Positionen und Kategorien werden erkannt. Was unsicher ist, wird markiert. Du korrigierst, die App merkt es sich.',
    icon: ScanSearch,
  },
  {
    title: 'Fußabdruck verstehen',
    text: 'Das Dashboard zeigt Trend, größte Posten und konkrete Alternativen, mit der Ersparnis für genau deinen Einkauf.',
    icon: Target,
  },
]

const SHOWCASE: ReadonlyArray<{
  name: string
  title: string
  heading: string
  text: string
  alt: string
  video?: string
}> = [
  {
    name: 'dashboard',
    title: 'Übersicht',
    heading: 'Sehen, wo die Emissionen herkommen',
    text: 'Monatsverlauf gegen dein Ziel, die größten Posten und passende Alternativen.',
    alt: 'Die Übersicht der App mit Monatsverlauf, größten Posten und Alternativen',
  },
  {
    name: 'review',
    title: 'Beleg prüfen',
    heading: 'Nichts wird ungeprüft übernommen',
    text: 'Jede Position mit Kategorie, Menge, Faktor und Quelle. Unsicheres ist markiert.',
    alt: 'Die Prüfansicht eines Belegs mit allen Positionen und ihrem CO₂e-Wert',
  },
  {
    name: 'data',
    title: 'Datenbasis',
    heading: 'Jede Zahl lässt sich nachprüfen',
    text: '75 Emissionsfaktoren, durchsuchbar und mit der Quelle aus der Studie.',
    alt: 'Die Datenbasis mit allen Emissionsfaktoren, Quellen und Hinweisen',
  },
]

const EXTRAS: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: 'Live-Fortschritt',
    text: 'Du siehst jeden Verarbeitungsschritt, während er läuft. Die Liste aktualisiert sich ohne Neuladen.',
    icon: Radio,
  },
  {
    title: 'Von Hand erfassen',
    text: 'Kein Foto, kein Problem: Positionen eintippen, gerechnet wird mit derselben Funktion.',
    icon: PenLine,
  },
  {
    title: 'Doppelte Belege erkennen',
    text: 'Derselbe Einkauf zweimal hochgeladen? Die App warnt, damit nichts doppelt zählt.',
    icon: Copy,
  },
  {
    title: 'Ausfallsicher',
    text: 'Fällt ein KI-Anbieter aus, springt ein zweiter ein. Schlägt etwas fehl, erklärt die App, was zu tun ist.',
    icon: ShieldCheck,
  },
  {
    title: 'Deine Daten gehören dir',
    text: 'Alles als JSON herunterladen oder das Konto samt Fotos vollständig löschen.',
    icon: Download,
  },
  {
    title: 'Hell und dunkel',
    text: 'Für Tastatur und Screenreader gebaut, mit sichtbarem Fokus und ohne Information nur über Farbe.',
    icon: Moon,
  },
]

function DemoButton({ size = 'lg', className }: { size?: 'lg' | 'default'; className?: string }) {
  const demo = useDemoSignIn()
  if (!demoCredentials) return null
  return (
    <div>
      <Button
        size={size}
        disabled={demo.isPending}
        onClick={() => demo.mutate()}
        className={cn('h-12 rounded-full px-6 text-base', className)}
      >
        {demo.isPending ? <Spinner /> : <Play aria-hidden="true" className="size-4" />}
        Demo ansehen
      </Button>
      {demo.isError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {getAuthErrorMessage(demo.error)}
        </p>
      )}
    </div>
  )
}

function SectionHeading({
  id,
  eyebrow,
  children,
  lead,
}: {
  id: string
  eyebrow: string
  children: string
  lead?: string
}) {
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{eyebrow}</p>
      <h2 id={id} className="text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {children}
      </h2>
      {lead && <p className="text-base text-muted-foreground sm:text-[17px]">{lead}</p>}
    </div>
  )
}

/** Custom properties are not part of `CSSProperties`. */
type BubbleStyle = CSSProperties & Record<`--${string}`, string>

/** Rising bubbles: position across the word, size, drift, duration and delay. */
const BUBBLES = [
  { x: '6%', size: '0.13em', drift: '-0.06em', dur: '3.4s', delay: '0s' },
  { x: '24%', size: '0.09em', drift: '0.05em', dur: '2.8s', delay: '1.1s' },
  { x: '41%', size: '0.16em', drift: '0.08em', dur: '3.9s', delay: '0.5s' },
  { x: '58%', size: '0.1em', drift: '-0.07em', dur: '3.1s', delay: '1.9s' },
  { x: '71%', size: '0.14em', drift: '0.06em', dur: '3.6s', delay: '0.2s' },
  { x: '86%', size: '0.08em', drift: '-0.04em', dur: '2.6s', delay: '1.5s' },
  { x: '33%', size: '0.07em', drift: '-0.05em', dur: '3.2s', delay: '2.4s' },
  { x: '78%', size: '0.11em', drift: '0.07em', dur: '4.1s', delay: '2.9s' },
] as const

function bubbleStyle(bubble: (typeof BUBBLES)[number]): BubbleStyle {
  return {
    '--x': bubble.x,
    '--size': bubble.size,
    '--drift': bubble.drift,
    '--dur': bubble.dur,
    '--delay': bubble.delay,
  }
}

/** "CO₂" as a gas: a glint runs through the word and bubbles rise out of it (see index.css). */
function Co2Word() {
  return (
    <span className="co2-word">
      CO₂
      <span aria-hidden="true">
        {BUBBLES.map((bubble) => (
          <span key={bubble.x + bubble.delay} className="co2-bubble" style={bubbleStyle(bubble)} />
        ))}
      </span>
    </span>
  )
}

export function LandingPage() {
  return (
    <div className="space-y-14 sm:space-y-32">
      <title>Carbon Receipts · Der CO₂-Fußabdruck deiner Einkäufe</title>

      <section
        aria-labelledby="hero-title"
        className="grid items-center gap-8 pt-2 sm:gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-8"
      >
        <div className="animate-rise space-y-7">
          <h1
            id="hero-title"
            className="text-[2.6rem] leading-[1.14] font-semibold tracking-[-0.045em] sm:text-6xl lg:text-[4.2rem]"
          >
            Wie viel <Co2Word /> steckt in deinem Einkauf?
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Fotografiere den Kassenbon. Die App liest die Positionen, ordnet sie ein und rechnet den
            Fußabdruck aus. Zu jeder Zahl gibt es die Quelle.
          </p>
          <div className="flex flex-wrap items-start gap-3">
            <DemoButton />
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-12 rounded-full px-6 text-base"
            >
              <Link to="/login">Anmelden</Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              Demo ohne Anmeldung
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              Jede Zahl mit Quelle
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              Die KI rechnet nicht
            </li>
          </ul>
        </div>
        <ReceiptShowcase />
      </section>

      <section aria-labelledby="steps-title" className="space-y-5 sm:space-y-10">
        <SectionHeading id="steps-title" eyebrow="So funktioniert es">
          Vom Foto zum Fußabdruck in drei Schritten
        </SectionHeading>
        <ol className="relative grid gap-3 sm:gap-5 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="relative rounded-3xl border bg-card p-4 shadow-xs sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-2xl bg-brand/40 text-foreground dark:bg-brand/15 dark:text-brand"
                >
                  <step.icon className="size-6" strokeWidth={1.8} />
                </span>
                <span
                  aria-hidden="true"
                  className="font-mono text-5xl font-semibold tracking-tighter text-foreground/10"
                >
                  {index + 1}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold tracking-tight sm:mt-5">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-[19px] z-10 hidden size-8 -translate-y-1/2 place-items-center rounded-full border bg-background text-muted-foreground md:grid"
                >
                  <ArrowRight className="size-4" />
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="showcase-title" className="space-y-5 sm:space-y-10">
        <div className="flex justify-center text-center">
          <SectionHeading
            id="showcase-title"
            eyebrow="Das kann die App"
            lead="Die Bilder stammen aus der Demo mit Beispieldaten."
          >
            Drei Ansichten, die zeigen, worum es geht
          </SectionHeading>
        </div>
        {/*
          Spacing is a flex gap, not a margin: sticky counts margins, so unequal ones would push
          the cards up unevenly at the end. The empty ::after lets the full stack rest a moment.
        */}
        <div className="flex flex-col gap-3 sm:gap-6 stack:gap-24 stack:after:content-['']">
          {SHOWCASE.map((item, index) => (
            // Each card sticks a little lower than the one before, so the edges stay visible. The
            // bottom margin makes up the difference, so the whole stack leaves in one piece.
            <article
              key={item.name}
              style={{
                top: `${5 + index}rem`,
                marginBottom: `${SHOWCASE.length - 1 - index}rem`,
              }}
              className="space-y-4 rounded-3xl border bg-card p-4 text-center shadow-lg sm:p-6 stack:sticky"
            >
              <div className="space-y-1">
                <h3 className="text-lg font-semibold tracking-tight sm:text-2xl">{item.heading}</h3>
                <p className="text-muted-foreground max-sm:text-sm">{item.text}</p>
              </div>
              {/* While stacking, the picture shrinks with the window so the card fits into it. */}
              <div className="mx-auto stack:max-w-[calc((100svh-19rem)*1.6)]">
                <MediaFrame name={item.name} title={item.title} alt={item.alt} video={item.video} />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="extras-title" className="space-y-5 sm:space-y-10">
        <SectionHeading id="extras-title" eyebrow="Und sonst">
          Die Details, die im Alltag zählen
        </SectionHeading>
        <ul className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3">
          {EXTRAS.map((item) => (
            <li
              key={item.title}
              className="flex gap-2 rounded-2xl border bg-card p-3 max-sm:flex-col sm:gap-4 sm:p-5"
            >
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/40 text-foreground dark:bg-brand/15 dark:text-brand"
              >
                <item.icon className="size-5" strokeWidth={1.8} />
              </span>
              <div>
                <h3 className="font-medium max-sm:text-sm">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground max-sm:text-xs">
                  {item.text}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="honest-title"
        className="grid gap-6 rounded-3xl border bg-warning-soft/60 p-6 sm:p-9 lg:grid-cols-[auto_1fr] lg:gap-10"
      >
        <span
          aria-hidden="true"
          className="grid size-12 place-items-center rounded-2xl bg-warning-soft text-warning-foreground"
        >
          <Info className="size-6" strokeWidth={1.8} />
        </span>
        <div className="space-y-3">
          <h2 id="honest-title" className="text-2xl font-semibold tracking-tight">
            Ehrlich gesagt: eine Orientierung, kein Gutachten
          </h2>
          <ul className="grid gap-x-10 gap-y-2 text-sm leading-relaxed text-foreground/80 md:grid-cols-2">
            <li className="flex gap-3">
              <Fuel aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Nur Lebensmittel und Kraftstoff: Nur dafür gibt es veröffentlichte Faktoren, die zu
              einem einzelnen Beleg passen.
            </li>
            <li className="flex gap-3">
              <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Ein Durchschnittswert je Kategorie. Herkunft, Bio und Marke gehen nicht ein.
            </li>
            <li className="flex gap-3">
              <ScanSearch aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Wie genau die KI Bons liest, ist erst an einem Bon gemessen. Deshalb gibt es die
              Prüfansicht.
            </li>
            <li className="flex gap-3">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              Dein Belegfoto geht zum Lesen an einen externen KI-Dienst. Lade keine sensiblen
              Dokumente hoch.
            </li>
          </ul>
          <p className="pt-1 text-sm">
            <Link
              to="/ueber"
              className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4"
            >
              Wie es technisch gebaut ist
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </p>
        </div>
      </section>

      <section
        aria-labelledby="cta-title"
        className="relative overflow-hidden rounded-[2rem] border border-ink-line bg-ink px-5 py-10 text-center text-ink-foreground sm:px-12 sm:py-20"
      >
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/2 size-[28rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-xl space-y-6">
          <h2 id="cta-title" className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Probier es mit Beispieldaten aus
          </h2>
          <p className="text-ink-muted">
            Die Demo braucht keine Anmeldung und enthält sechs Monate Beispielbelege. Mit einem
            eigenen Konto lädst du deine echten Bons hoch.
          </p>
          <div className="flex flex-wrap items-start justify-center gap-3">
            <DemoButton className="bg-brand text-brand-foreground hover:bg-brand/85" />
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full border-ink-line bg-transparent px-6 text-base text-ink-foreground hover:bg-ink-raised hover:text-ink-foreground"
            >
              <Link to="/login">Anmelden</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
