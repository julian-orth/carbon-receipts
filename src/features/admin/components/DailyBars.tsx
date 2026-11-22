import { useId, useState } from 'react'
import { longDay, niceMax, shortDay, sum } from '../admin-logic'

export type BarSeries = { key: string; label: string; color: string }

/**
 * One column per day, the series stacked on top of each other (a single series is a plain bar
 * chart). The graphic is decorative for assistive technology; the table below it is the
 * accessible, exact version.
 */
export function DailyBars({
  days,
  series,
  values,
  height = 160,
  caption,
}: {
  days: readonly string[]
  series: readonly BarSeries[]
  /** values[seriesIndex][dayIndex] */
  values: ReadonlyArray<readonly number[]>
  height?: number
  caption: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const tableId = useId()
  const totals = days.map((_, day) => sum(values.map((row) => row[day] ?? 0)))
  const max = niceMax(Math.max(0, ...totals))
  const empty = totals.every((total) => total === 0)
  const tickIndexes = [0, Math.floor((days.length - 1) / 2), days.length - 1]
  const first = days[0]
  const last = days.at(-1)

  return (
    <figure className="min-w-0">
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {series.map((entry) => (
            <li key={entry.key} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-sm"
                style={{ backgroundColor: entry.color }}
              />
              {entry.label}
            </li>
          ))}
        </ul>
      )}

      <div aria-hidden="true" className="relative flex gap-2" style={{ height }}>
        <div className="flex w-7 shrink-0 flex-col justify-between text-right font-mono text-[10px] leading-none text-muted-foreground">
          <span>{max.toLocaleString('de-DE')}</span>
          <span>{(max / 2).toLocaleString('de-DE', { maximumFractionDigits: 1 })}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1" onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].map((top) => (
            <div
              key={top}
              className="absolute inset-x-0 border-t border-viz-grid"
              style={{ top: `${top}%` }}
            />
          ))}
          {empty ? (
            <p className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
              Keine Daten im Zeitraum
            </p>
          ) : (
            <div className="relative flex h-full items-end gap-[3px]">
              {days.map((day, index) => {
                const parts = series.map((_, s) => values[s]?.[index] ?? 0)
                const total = totals[index] ?? 0
                const topNonZero = parts.findLastIndex((value) => value > 0)
                return (
                  <div
                    key={day}
                    className="relative flex h-full min-w-0 flex-1 items-end justify-center"
                    onMouseEnter={() => setActive(index)}
                    onPointerDown={() => setActive(index)}
                  >
                    {active === index && (
                      <span className="absolute inset-y-0 w-full rounded bg-muted/70" />
                    )}
                    <div
                      className="relative flex w-full max-w-6 flex-col-reverse gap-[2px]"
                      style={{ height: `${(total / max) * 100}%` }}
                    >
                      {parts.map((value, s) =>
                        value > 0 ? (
                          <span
                            key={series[s]?.key}
                            className={s === topNonZero ? 'rounded-t-[4px]' : ''}
                            style={{
                              flexGrow: value,
                              flexBasis: 0,
                              minHeight: 2,
                              backgroundColor: series[s]?.color,
                            }}
                          />
                        ) : null,
                      )}
                    </div>
                  </div>
                )
              })}
              {active !== null && days[active] && (
                <div
                  className="pointer-events-none absolute -top-1 z-10 w-max max-w-48 -translate-y-full rounded-xl border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-[0_8px_24px_rgba(0,0,0,.14)]"
                  style={{
                    left: `clamp(4.5rem, ${((active + 0.5) / days.length) * 100}%, calc(100% - 4.5rem))`,
                    transform: 'translate(-50%, -100%)',
                  }}
                >
                  <p className="font-medium">{longDay(days[active])}</p>
                  <ul className="mt-1 space-y-0.5">
                    {series.map((entry, s) => (
                      <li key={entry.key} className="flex items-center gap-2">
                        <span
                          className="size-2 rounded-sm"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="flex-1 text-muted-foreground">{entry.label}</span>
                        <span className="tabular-nums">{values[s]?.[active] ?? 0}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {first && last && (
        <div
          aria-hidden="true"
          className="mt-1.5 ml-9 flex justify-between font-mono text-[10px] text-muted-foreground"
        >
          {tickIndexes.map((index) => (
            <span key={index}>{shortDay(days[index] ?? first)}</span>
          ))}
        </div>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          Als Tabelle anzeigen
        </summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-lg border">
          <table aria-labelledby={tableId} className="w-full text-xs">
            <caption id={tableId} className="sr-only">
              {caption}
            </caption>
            <thead className="sticky top-0 bg-card">
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="px-2 py-1.5 font-medium">
                  Tag
                </th>
                {series.map((entry) => (
                  <th key={entry.key} scope="col" className="px-2 py-1.5 text-right font-medium">
                    {entry.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day, index) => (
                <tr key={day} className="border-b last:border-0">
                  <th scope="row" className="px-2 py-1 text-left font-normal">
                    {shortDay(day)}
                  </th>
                  {series.map((entry, s) => (
                    <td key={entry.key} className="px-2 py-1 text-right tabular-nums">
                      {values[s]?.[index] ?? 0}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
