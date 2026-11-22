/** Rows of a name, a bar and a figure, bars aligned and in one hue. Largest first by the caller. */
export function RankedBars({
  rows,
  max,
  empty = 'Noch keine Daten',
  label,
}: {
  rows: ReadonlyArray<{ label: string; value: number; display: string }>
  max?: number
  empty?: string
  label: string
}) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  const scale = max ?? Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul aria-label={label} className="space-y-2.5">
      {rows.map((row) => (
        <li
          key={row.label}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]"
        >
          <span className="text-sm leading-snug [overflow-wrap:anywhere]">{row.label}</span>
          <span className="font-mono text-xs text-muted-foreground tabular-nums sm:order-3">
            {row.display}
          </span>
          <span
            aria-hidden="true"
            className="col-span-2 h-2 overflow-hidden rounded-full bg-secondary sm:order-2 sm:col-span-1"
          >
            <span
              className="block h-full rounded-full bg-viz-bar"
              style={{ width: `${Math.min(100, (row.value / scale) * 100)}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
