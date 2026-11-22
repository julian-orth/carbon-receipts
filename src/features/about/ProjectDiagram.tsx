import {
  Calculator,
  Camera,
  Database,
  ListChecks,
  type LucideIcon,
  ServerCog,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

type Kind = 'system' | 'ai' | 'code'

const KIND: Record<Kind, { tile: string; ring: string; text: string }> = {
  system: {
    tile: 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-300',
    ring: 'border-border',
    text: 'text-muted-foreground',
  },
  ai: {
    tile: 'bg-violet-100 text-violet-800 dark:bg-violet-400/20 dark:text-violet-300',
    ring: 'border-violet-400 dark:border-violet-400/60',
    text: 'text-violet-800 dark:text-violet-300',
  },
  code: {
    tile: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-300',
    ring: 'border-emerald-400 dark:border-emerald-400/60',
    text: 'text-emerald-800 dark:text-emerald-300',
  },
}

/** The diagram is drawn on a 1000 x 740 canvas; nodes sit at these canvas coordinates. */
const CANVAS = { w: 1000, h: 740 }
const NODE = { w: 270, h: 210 }
const pct = (value: number, total: number) => `${(value / total) * 100}%`

type NodeData = {
  title: string
  text: string
  tech: readonly string[]
  kind: Kind
  icon: LucideIcon
  x: number
  y: number
  /** Mobile only: label of the zone that starts here. */
  zone?: string
}

const NODES: readonly NodeData[] = [
  {
    title: 'Foto hochladen',
    text: 'Das Bild geht in den privaten Storage, danach folgt ein Eintrag mit dem Status „pending“.',
    tech: ['React', 'Storage'],
    kind: 'system',
    icon: Camera,
    x: 30,
    y: 40,
  },
  {
    title: 'Job startet',
    text: 'Eine Edge Function übernimmt den Beleg und arbeitet im Hintergrund weiter.',
    tech: ['Deno', 'Edge Function'],
    kind: 'system',
    icon: ServerCog,
    x: 360,
    y: 40,
  },
  {
    title: 'KI liest den Bon',
    text: 'Liest die Positionen und schlägt Kategorien vor. Rechnen darf sie nicht. Fällt Gemini aus, springt Groq ein.',
    tech: ['Gemini Flash', 'Groq'],
    kind: 'ai',
    icon: Sparkles,
    x: 690,
    y: 40,
    zone: 'Hier darf die KI mitreden',
  },
  {
    title: 'Antwort prüfen',
    text: 'Zod prüft jede Antwort, bevor etwas gespeichert wird. Was nicht passt, kommt nicht durch.',
    tech: ['Zod'],
    kind: 'code',
    icon: ShieldCheck,
    x: 30,
    y: 350,
    zone: 'Ab hier rechnet nur Code',
  },
  {
    title: 'CO₂e berechnen',
    text: 'Menge mal Faktor, in einer reinen Funktion. Derselbe Code läuft in App und Edge Function.',
    tech: ['calculateCo2e'],
    kind: 'code',
    icon: Calculator,
    x: 360,
    y: 350,
  },
  {
    title: 'Prüfen und anzeigen',
    text: 'Unsicheres geht in die Review, Bestätigtes über SQL-Views ins Dashboard.',
    tech: ['Review', 'Dashboard'],
    kind: 'system',
    icon: ListChecks,
    x: 690,
    y: 350,
    zone: 'Zurück in der App',
  },
]

/** Straight and elbow connectors between the node boxes (canvas coordinates). */
const LINKS = [
  { d: 'M300 145H360', tone: 'system', delay: 0 },
  { d: 'M630 145H690', tone: 'ai', delay: 0.6 },
  { d: 'M825 250V295H165V350', tone: 'ai', delay: 1.2 },
  { d: 'M300 455H360', tone: 'code', delay: 2.4 },
  { d: 'M630 455H690', tone: 'code', delay: 3 },
] as const

const STROKE: Record<'system' | 'ai' | 'code', string> = {
  system: 'stroke-slate-400 dark:stroke-slate-500',
  ai: 'stroke-violet-500 dark:stroke-violet-400',
  code: 'stroke-emerald-600 dark:stroke-emerald-400',
}
const FILL: Record<'system' | 'ai' | 'code', string> = {
  system: 'fill-slate-400 dark:fill-slate-500',
  ai: 'fill-violet-500 dark:fill-violet-400',
  code: 'fill-emerald-600 dark:fill-emerald-400',
}

function Arrow({ id, tone }: { id: string; tone: 'system' | 'ai' | 'code' }) {
  return (
    <marker
      id={id}
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="7"
      markerHeight="7"
      orient="auto"
    >
      <path d="M1 1 9 5 1 9z" className={FILL[tone]} />
    </marker>
  )
}

function NodeCard({ node, index }: { node: NodeData; index: number }) {
  const kind = KIND[node.kind]
  const Icon = node.icon
  const style = {
    '--x': pct(node.x, CANVAS.w),
    '--y': pct(node.y, CANVAS.h),
    '--w': pct(NODE.w, CANVAS.w),
    '--h': pct(NODE.h, CANVAS.h),
    animationDelay: `${index * 120}ms`,
  } as CSSProperties
  return (
    <li
      style={style}
      className="animate-rise lg:absolute lg:top-[var(--y)] lg:left-[var(--x)] lg:h-[var(--h)] lg:w-[var(--w)]"
    >
      {/* Mobile: the line that leads into this node, with the zone label where the zone changes. */}
      {index > 0 && (
        <div aria-hidden="true" className="flex flex-col items-center pb-1 lg:hidden">
          <svg width="2" height="26" className="overflow-visible">
            <line
              x1="1"
              y1="0"
              x2="1"
              y2="26"
              strokeWidth="2"
              className={cn(
                'animate-flow [stroke-dasharray:6_6]',
                STROKE[node.kind === 'system' && index < 3 ? 'system' : node.kind],
              )}
            />
          </svg>
          {node.zone && (
            <span className={cn('rounded-full bg-muted px-3 py-1 text-xs font-medium', kind.text)}>
              {node.zone}
            </span>
          )}
          <svg width="2" height="10" className="overflow-visible">
            <line x1="1" y1="0" x2="1" y2="10" strokeWidth="2" className={STROKE[node.kind]} />
          </svg>
        </div>
      )}
      <div className="relative isolate h-full">
        {node.kind === 'ai' && (
          <span
            aria-hidden="true"
            className="absolute -inset-1.5 -z-10 rounded-[1.4rem] bg-violet-400/30 blur-md motion-safe:animate-pulse"
          />
        )}
        <div
          className={cn(
            'flex h-full flex-col rounded-2xl border-2 bg-card p-4 shadow-sm',
            kind.ring,
          )}
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                'relative grid size-10 shrink-0 place-items-center rounded-xl',
                kind.tile,
              )}
            >
              <Icon className="size-5" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <p aria-hidden="true" className="font-mono text-[11px] text-muted-foreground">
                Schritt {index + 1}
              </p>
              <h3 className="font-semibold tracking-tight">{node.title}</h3>
            </div>
          </div>
          <p className="mt-3 flex-1 text-[13px] leading-relaxed text-muted-foreground">
            {node.text}
          </p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {node.tech.map((tech) => (
              <li
                key={tech}
                className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
              >
                {tech}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}

/** The path of one receipt as a connected diagram: zones, animated links, the AI/code boundary. */
export function ProjectDiagram() {
  return (
    <figure className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border bg-card p-4 sm:p-8">
        {/* Dotted background, purely decorative. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:18px_18px] opacity-[0.55]"
        />

        <div
          className="relative mx-auto max-w-5xl lg:aspect-[1000/740]"
          style={{ containerType: 'inline-size' }}
        >
          {/* Zones, links and moving dots (desktop). Everything here is decoration. */}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${CANVAS.w} ${CANVAS.h}`}
            className="absolute inset-0 hidden h-full w-full lg:block"
          >
            <defs>
              <Arrow id="arrow-system" tone="system" />
              <Arrow id="arrow-ai" tone="ai" />
              <Arrow id="arrow-code" tone="code" />
            </defs>
            <rect
              x="10"
              y="10"
              width="630"
              height="260"
              rx="26"
              className="fill-muted/60 stroke-border"
            />
            <rect
              x="670"
              y="10"
              width="320"
              height="260"
              rx="26"
              className="fill-violet-100/70 stroke-violet-300 dark:fill-violet-400/10 dark:stroke-violet-400/30"
            />
            <rect
              x="10"
              y="320"
              width="630"
              height="260"
              rx="26"
              className="fill-emerald-100/70 stroke-emerald-300 dark:fill-emerald-400/10 dark:stroke-emerald-400/30"
            />
            <rect
              x="670"
              y="320"
              width="320"
              height="260"
              rx="26"
              className="fill-muted/60 stroke-border"
            />

            {/* Database bar and the lines that write to and read from it. */}
            <path
              d="M495 560V630"
              strokeWidth="2"
              markerStart="url(#arrow-code)"
              markerEnd="url(#arrow-code)"
              className={cn('animate-flow [stroke-dasharray:6_6]', STROKE.code)}
            />
            <path
              d="M825 560V630"
              strokeWidth="2"
              markerStart="url(#arrow-system)"
              markerEnd="url(#arrow-system)"
              className={cn('animate-flow [stroke-dasharray:6_6]', STROKE.system)}
            />

            {LINKS.map((link) => (
              <g key={link.d}>
                <path
                  d={link.d}
                  fill="none"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  markerEnd={`url(#arrow-${link.tone})`}
                  className={cn('animate-flow [stroke-dasharray:6_6]', STROKE[link.tone])}
                />
                <circle r="5" className={cn('motion-reduce:hidden', FILL[link.tone])}>
                  <animateMotion
                    dur="3.6s"
                    begin={`${link.delay}s`}
                    repeatCount="indefinite"
                    path={link.d}
                  />
                </circle>
              </g>
            ))}
          </svg>

          {/* Zone labels and what travels along the long link (desktop). */}
          <span
            aria-hidden="true"
            className="absolute top-[2.4%] left-[2.6%] hidden text-xs font-semibold tracking-wide text-muted-foreground uppercase lg:block"
          >
            App und Server
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-[2.4%] left-[68.6%] hidden text-xs font-semibold tracking-wide uppercase lg:block',
              KIND.ai.text,
            )}
          >
            Hier darf die KI mitreden
          </span>
          <span
            aria-hidden="true"
            className={cn(
              'absolute top-[43.9%] right-[37%] hidden text-xs font-semibold tracking-wide uppercase lg:block',
              KIND.code.text,
            )}
          >
            Ab hier rechnet nur Code
          </span>
          <span
            aria-hidden="true"
            className="absolute top-[43.9%] left-[68.6%] hidden text-xs font-semibold tracking-wide text-muted-foreground uppercase lg:block"
          >
            Zurück in der App
          </span>
          <span
            aria-hidden="true"
            className="absolute top-[39.9%] left-[49.5%] hidden -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-300 bg-card px-3 py-1 text-[11px] font-medium text-violet-800 lg:block dark:border-violet-400/40 dark:text-violet-300"
          >
            Antwort als JSON
          </span>

          <ol className="flex flex-col gap-0 lg:absolute lg:inset-0 lg:block">
            {NODES.map((node, index) => (
              <NodeCard key={node.title} node={node} index={index} />
            ))}
          </ol>

          {/* The database underneath it all. */}
          <div
            className="mt-4 lg:absolute lg:left-[3%] lg:mt-0 lg:w-[94%]"
            style={{ top: pct(630, CANVAS.h), height: pct(80, CANVAS.h) }}
          >
            <div className="flex h-full flex-col justify-center gap-1 rounded-2xl border-2 border-amber-400 bg-card px-5 py-3 shadow-sm sm:flex-row sm:items-center sm:gap-5 dark:border-amber-400/60">
              <span className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300"
                >
                  <Database className="size-5" strokeWidth={1.8} />
                </span>
                <span className="font-semibold tracking-tight">Postgres</span>
              </span>
              <p className="text-[13px] leading-snug text-muted-foreground">
                Passt die ganze Zeit auf: Row Level Security auf jeder Tabelle, minimale Rechte pro
                Spalte, ein Trigger für erlaubte Status-Wechsel. Das gilt auch, wenn jemand die App
                umgeht.
              </p>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="text-sm leading-relaxed text-muted-foreground">
        Der Weg eines Belegs. Das Modell tritt nur in Schritt 3 auf, alles danach ist normaler,
        getesteter Code. Während die Edge Function arbeitet, meldet Realtime jeden Schritt an den
        Browser, die Beleg-Liste aktualisiert sich ohne Neuladen.
      </figcaption>
    </figure>
  )
}
