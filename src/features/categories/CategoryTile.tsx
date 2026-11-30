import { CircleHelp } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { EmissionCategory } from './categories'
import { categoryVisual, type Intensity, intensity, INTENSITY_LEVELS } from './category-visuals'

const SIZE = {
  sm: { tile: 'size-8 rounded-lg', icon: 'size-4' },
  md: { tile: 'size-10 rounded-xl', icon: 'size-5' },
} as const

/** Square icon tile in the colour of the category group; dashed "?" without category. */
export function CategoryTile({
  category,
  size = 'md',
  className,
}: {
  category: Pick<EmissionCategory, 'slug' | 'category_group'> | undefined
  size?: keyof typeof SIZE
  className?: string
}) {
  if (!category) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'grid shrink-0 place-items-center border border-dashed border-warning/60 bg-warning-soft text-warning-foreground',
          SIZE[size].tile,
          className,
        )}
      >
        <CircleHelp className={SIZE[size].icon} />
      </span>
    )
  }
  const { icon: Icon, tile } = categoryVisual(category)
  return (
    <span
      aria-hidden="true"
      className={cn('grid shrink-0 place-items-center', tile, SIZE[size].tile, className)}
    >
      <Icon className={SIZE[size].icon} strokeWidth={1.9} />
    </span>
  )
}

const LEVEL_COLOR: Record<Intensity['level'], string> = {
  1: 'bg-emerald-600',
  2: 'bg-amber-500',
  3: 'bg-red-600',
}

/** Three rising bars, filled and coloured up to the level. */
function IntensityBars({ level }: { level: Intensity['level'] }) {
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2px]">
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={cn('w-[3px] rounded-full', bar <= level ? LEVEL_COLOR[level] : 'bg-border')}
          style={{ height: `${3 + bar * 3}px` }}
        />
      ))}
    </span>
  )
}

/**
 * How climate-intensive a kg/litre of this category is. With `caption` the level is also
 * written out, which explains the bars without relying on hover or colour.
 */
export function IntensityMeter({
  category,
  caption = false,
  className,
}: {
  category: Pick<EmissionCategory, 'unit' | 'co2e_per_unit'>
  caption?: boolean
  className?: string
}) {
  const value = intensity(category)
  if (!value) return null
  const explanation = `CO₂-Intensität pro kg bzw. Liter: ${value.label} (${value.level} von 3)`
  return (
    <span title={explanation} className={cn('inline-flex shrink-0 flex-col items-end', className)}>
      <IntensityBars level={value.level} />
      <span className={caption ? 'mt-0.5 text-[11px] text-muted-foreground' : 'sr-only'}>
        <span className="sr-only">CO₂-Intensität </span>
        {caption && <span aria-hidden="true">CO₂ </span>}
        {value.label}
      </span>
    </span>
  )
}

/** Explains the bars; the same everywhere they appear. */
export function IntensityLegend({ className }: { className?: string }) {
  return (
    <p className={cn('flex flex-wrap items-end gap-x-3 gap-y-1 text-muted-foreground', className)}>
      <span className="font-medium text-foreground">CO₂ pro kg bzw. Liter:</span>
      {INTENSITY_LEVELS.map(({ level, label }) => (
        <span key={level} className="inline-flex items-end gap-1">
          <IntensityBars level={level} />
          {label}
        </span>
      ))}
    </p>
  )
}
