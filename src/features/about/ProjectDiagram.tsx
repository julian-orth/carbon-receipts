import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Step = {
  who: string
  title: string
  text: string
  slipLabel: string
  slip: ReactNode
}

function Highlight({ children }: { children: ReactNode }) {
  return <b className="font-semibold text-emerald-900">{children}</b>
}

/** Steps 1 and 2: the AI may suggest. */
const AI_STEPS: readonly Step[] = [
  {
    who: 'Du',
    title: 'Du fotografierst den Bon',
    text: 'Das Foto wird privat gespeichert. Nur du kannst es sehen.',
    slipLabel: 'Auf dem Bon',
    slip: 'TOMATEN 500G',
  },
  {
    who: 'KI',
    title: 'Die KI liest den Bon',
    text: 'Sie erkennt die Artikel und schlägt eine Kategorie vor. Mehr darf sie nicht.',
    slipLabel: 'KI-Vorschlag',
    slip: (
      <>
        Tomaten, 0,5 kg
        <br />
        Kategorie: <Highlight>Gemüse</Highlight>
      </>
    ),
  },
]

/** Steps 3 to 5: plain code, then the user checks the result. */
const CODE_STEPS: readonly Step[] = [
  {
    who: 'App',
    title: 'Die App prüft die Antwort',
    text: 'Unvollständiges oder Unlogisches wird aussortiert.',
    slipLabel: 'Prüfung',
    slip: (
      <>
        Menge: <Highlight>ok</Highlight>
        <br />
        Kategorie: <Highlight>ok</Highlight>
      </>
    ),
  },
  {
    who: 'App',
    title: 'Die App rechnet',
    text: 'Menge mal Wert aus einer festen Tabelle, die auf Studien beruht.',
    slipLabel: 'Rechnung',
    slip: (
      <>
        0,5 kg × 1,4
        <br />
        <span className="text-[17px] font-semibold tracking-tight text-emerald-900">
          = 0,7 kg CO₂
        </span>
      </>
    ),
  },
  {
    who: 'Du',
    title: 'Du kontrollierst das Ergebnis',
    text: 'Unsichere Positionen kannst du korrigieren. Dann landet der Beleg in deiner Übersicht.',
    slipLabel: 'Ergebnis',
    slip: (
      <>
        Tomaten <Highlight>0,7 kg CO₂</Highlight>
        <br />
        korrigierbar
      </>
    ),
  },
]

/** The round arrow badge pointing at the next card: sideways on desktop, downwards when stacked. */
function Arrow({ betweenZones = false }: { betweenZones?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute z-10 grid size-[26px] place-items-center rounded-full bg-foreground text-sm leading-none text-background',
        'left-1/2 -translate-x-1/2 rotate-90',
        'lg:top-1/2 lg:left-auto lg:translate-x-0 lg:-translate-y-1/2 lg:rotate-0',
        betweenZones ? '-bottom-[37px] lg:right-[-37px]' : '-bottom-5 lg:right-[-23px]',
        'lg:bottom-auto',
      )}
    >
      →
    </span>
  )
}

function StepCard({
  step,
  number,
  tone,
  arrow,
}: {
  step: Step
  number: number
  tone: 'ai' | 'code'
  arrow?: 'next' | 'zone'
}) {
  return (
    <li
      className={cn(
        'relative grid min-w-0 grid-rows-[auto_auto_1fr_auto] gap-2.5 rounded-[10px] border bg-card p-4 pt-[18px] text-card-foreground shadow-[0_6px_16px_-10px_rgba(18,20,18,0.35)]',
        tone === 'code' && 'border-transparent',
      )}
    >
      <div className="flex items-end justify-between gap-2">
        <p className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {step.who}
        </p>
        <span
          aria-hidden="true"
          className={cn(
            'font-mono text-[44px] leading-[0.75] font-medium tracking-[-0.04em]',
            tone === 'ai' ? 'text-border' : 'text-brand',
          )}
        >
          {number}
        </span>
      </div>
      <h3 className="text-lg leading-[1.22] font-semibold tracking-tight text-balance">
        {step.title}
      </h3>
      <p className="text-sm leading-normal text-muted-foreground">{step.text}</p>
      {/* The receipt slip shows the same tomato line changing from step to step. */}
      <div className="light-scope -mx-1.5 mt-1 -mb-1 min-h-[92px] bg-paper px-3 pt-2.5 pb-[18px] font-mono text-[12.5px] leading-normal [overflow-wrap:anywhere] text-foreground slip-edge">
        <small className="mb-1 block text-[10px] tracking-widest text-paper-muted uppercase">
          {step.slipLabel}
        </small>
        {step.slip}
      </div>
      {arrow && <Arrow betweenZones={arrow === 'zone'} />}
    </li>
  )
}

function Zone({
  tone,
  title,
  hint,
  steps,
  firstNumber,
  lastArrowBetweenZones = false,
}: {
  tone: 'ai' | 'code'
  title: string
  hint: string
  steps: readonly Step[]
  firstNumber: number
  lastArrowBetweenZones?: boolean
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        'grid min-w-0 grid-rows-[auto_1fr] gap-[18px] rounded-2xl p-[18px]',
        tone === 'ai'
          ? 'border-[1.5px] border-dashed border-foreground hatch-surface'
          : 'lime-surface',
      )}
    >
      <div className="grid gap-0.5">
        <p className="text-[13px] font-bold tracking-[0.07em] uppercase">{title}</p>
        <p className={cn('text-[13.5px]', tone === 'ai' ? 'text-muted-foreground' : 'opacity-80')}>
          {hint}
        </p>
      </div>
      <ol className="grid gap-[26px] lg:auto-cols-fr lg:grid-flow-col lg:gap-5">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1
          const arrow = !isLast ? 'next' : lastArrowBetweenZones ? 'zone' : undefined
          return (
            <StepCard
              key={step.title}
              step={step}
              number={firstNumber + index}
              tone={tone}
              arrow={arrow}
            />
          )
        })}
      </ol>
    </section>
  )
}

/** The path of one receipt: five steps in two zones, with one example line changing along the way. */
export function ProjectDiagram() {
  return (
    <figure className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
        <Zone
          tone="ai"
          title="Hier darf die KI mitreden"
          hint="Ihr Ergebnis ist nur ein Vorschlag."
          steps={AI_STEPS}
          firstNumber={1}
          lastArrowBetweenZones
        />
        <Zone
          tone="code"
          title="Ab hier rechnet nur Code"
          hint="Derselbe Bon ergibt immer dieselbe Zahl."
          steps={CODE_STEPS}
          firstNumber={3}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Die Zahlen im Beispiel sind nur zur Veranschaulichung gewählt.
      </p>
      <figcaption className="max-w-[72ch] leading-relaxed text-muted-foreground">
        <strong className="font-semibold text-foreground">
          Die KI liest nur, gerechnet wird ohne sie.
        </strong>{' '}
        Ein Sprachmodell kann sich verrechnen und keine Quelle nennen. Deshalb schlägt es nur die
        Kategorie vor, und jede Zahl lässt sich auf eine Zeile in der Tabelle zurückführen.
      </figcaption>
    </figure>
  )
}
