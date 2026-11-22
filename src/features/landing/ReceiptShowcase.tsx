import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { CategoryTile } from '@/features/categories/CategoryTile'

/** Items of the example, with the factors the app really uses (quantity × factor). */
const ITEMS = [
  {
    raw: 'RINDERHACK 500G',
    price: '4,99',
    slug: 'ground-beef',
    group: 'meat_fish',
    label: 'Rinderhack',
    kg: 4.6,
  },
  {
    raw: 'H-MILCH 3,5% 1L',
    price: '2,18',
    slug: 'milk',
    group: 'dairy_eggs',
    label: 'Milch',
    kg: 2.8,
  },
  {
    raw: 'GOUDA JUNG 400G',
    price: '3,29',
    slug: 'cheese',
    group: 'dairy_eggs',
    label: 'Käse',
    kg: 2.28,
  },
  {
    raw: 'KARTOFFELN 2KG',
    price: '2,49',
    slug: 'potatoes',
    group: 'fruit_vegetables',
    label: 'Kartoffeln',
    kg: 0.4,
  },
] as const

const TOTAL = ITEMS.reduce((sum, item) => sum + item.kg, 0)
const MAX = Math.max(...ITEMS.map((item) => item.kg))
const kg = (value: number) => value.toLocaleString('de-DE', { maximumFractionDigits: 2 })
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` })

/** An illustrated example: a receipt on the left, what the app makes of it on the right. */
export function ReceiptShowcase() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div
        aria-hidden="true"
        className="absolute -inset-4 -z-10 rounded-[3rem] bg-brand/35 blur-3xl dark:bg-brand/15"
      />

      <figure
        aria-label="Beispiel: ein Kassenbon und der daraus berechnete Fußabdruck"
        className="relative lg:pr-4"
      >
        {/* The paper receipt stays light in dark mode, like a real one. */}
        <div className="light-scope relative w-[84%] -rotate-2 animate-rise rounded-t-xl bg-paper px-5 pt-5 pb-3 text-[#121412] shadow-xl ring-1 ring-paper-line">
          <div className="flex items-baseline justify-between font-mono text-[11px] text-paper-muted">
            <span>REWE MARKT</span>
            <span>14.11.2026</span>
          </div>
          <div className="my-3 border-t border-dashed border-paper-line" />
          <ul className="space-y-2 font-mono text-[12.5px]">
            {ITEMS.map((item, index) => (
              <li
                key={item.raw}
                style={delay(250 + index * 160)}
                className="flex animate-rise justify-between gap-3"
              >
                <span>{item.raw}</span>
                <span>{item.price}</span>
              </li>
            ))}
          </ul>
          <div className="my-3 border-t border-dashed border-paper-line" />
          <div className="flex justify-between font-mono text-[12.5px] font-semibold">
            <span>SUMME</span>
            <span>12,95</span>
          </div>
          {/* A scan line that sweeps over the paper once in a while. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-xl"
          >
            <div className="absolute inset-0 animate-scan motion-reduce:hidden">
              <div className="absolute inset-x-0 top-0 h-0.5 bg-emerald-600/70 shadow-[0_0_14px_2px_rgba(5,150,105,0.45)]" />
            </div>
          </div>
        </div>
        <div className="light-scope paper-edge w-[80%] -rotate-2" aria-hidden="true" />

        <div
          style={delay(1000)}
          className="relative z-10 -mt-6 ml-auto w-[88%] animate-rise rounded-2xl border bg-card p-4 shadow-2xl ring-1 ring-foreground/5 sm:w-[80%] lg:w-[84%]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">Fußabdruck dieses Einkaufs</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold tracking-tight">
                {kg(TOTAL)}{' '}
                <span className="text-sm font-medium text-muted-foreground">kg CO₂e</span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success-foreground">
              <Check aria-hidden="true" className="size-3" />
              Plausibel
            </span>
          </div>
          <ul className="mt-3.5 space-y-2">
            {ITEMS.map((item, index) => (
              <li key={item.slug} className="flex items-center gap-2.5">
                <CategoryTile
                  category={{ slug: item.slug, category_group: item.group }}
                  size="sm"
                />
                <span className="w-[4.6rem] shrink-0 text-xs">{item.label}</span>
                <span
                  aria-hidden="true"
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"
                >
                  <span
                    style={{ ...delay(1300 + index * 140), transform: `scaleX(${item.kg / MAX})` }}
                    className="block h-full origin-left animate-grow rounded-full bg-primary"
                  />
                </span>
                <span className="w-12 shrink-0 text-right font-mono text-[11px] text-muted-foreground">
                  {kg(item.kg)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Beispiel. Jeder Wert ist Menge mal Faktor aus einer Studie.
          </p>
        </div>
      </figure>
    </div>
  )
}
