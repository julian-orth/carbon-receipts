import { ExternalLink, ImageOff, Maximize2, Minus, Plus, X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type ReceiptPhotoProps = {
  /** What to show: the local preview right after an upload, otherwise the signed URL. */
  url: string | null
  /** The stored photo, for "open in a new tab" (a local preview cannot be shared). */
  storedUrl: string | null
  loading: boolean
  error: boolean
  /** While the receipt is read: a scan line travels over the photo. */
  scanning?: boolean
}

/**
 * The photo next to the lines, so they can be compared at a glance. It fills the panel's
 * width (a long receipt scrolls inside it instead of shrinking to unreadable); a click
 * anywhere on it opens the full-screen viewer.
 */
export function ReceiptPhoto({
  url,
  storedUrl,
  loading,
  error,
  scanning = false,
}: ReceiptPhotoProps) {
  const [viewerOpen, setViewerOpen] = useState(false)

  if (error && url === null) {
    return (
      <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border text-sm text-muted-foreground">
        <ImageOff aria-hidden className="size-6" />
        Foto nicht verfügbar
      </div>
    )
  }
  if (url === null) {
    return loading ? (
      <Skeleton aria-label="Foto wird geladen" className="aspect-[3/4] w-full rounded-2xl" />
    ) : null
  }

  return (
    <figure className="m-0 overflow-hidden rounded-2xl border bg-card">
      <div className="relative">
        <div className="max-h-[50svh] overflow-y-auto overscroll-contain bg-paper lg:max-h-[calc(100svh-11rem)]">
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            aria-label="Foto groß anzeigen"
            className="group relative block w-full cursor-zoom-in outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <img
              src={url}
              alt="Foto des Kassenbons"
              decoding="async"
              className="block h-auto w-full transition-[filter] duration-300 group-hover:brightness-[.97]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-medium text-ink-foreground opacity-0 shadow-sm backdrop-blur transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
            >
              <Maximize2 className="size-3.5" />
              Groß anzeigen
            </span>
          </button>
        </div>
        {scanning && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-scan motion-reduce:hidden"
          >
            <div className="absolute inset-x-0 top-0 h-0.5 bg-brand shadow-[0_0_18px_5px_rgba(200,241,105,.55)]" />
          </div>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
        Originalfoto zum Vergleich
        <button
          type="button"
          onClick={() => setViewerOpen(true)}
          className="inline-flex items-center gap-1 rounded font-medium text-foreground underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Groß anzeigen <Maximize2 aria-hidden className="size-3.5" />
        </button>
      </figcaption>
      <PhotoViewer url={url} storedUrl={storedUrl} open={viewerOpen} onOpenChange={setViewerOpen} />
    </figure>
  )
}

const ZOOMS = [1, 2, 3] as const
type Anchor = { fx: number; fy: number; sx: number; sy: number }

/**
 * Full-screen photo: fits the screen first; a click zooms into the spot that was clicked,
 * dragging (or scrolling, or the arrow keys) moves the photo, Escape closes.
 */
function PhotoViewer({
  url,
  storedUrl,
  open,
  onOpenChange,
}: {
  url: string
  storedUrl: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  // `fitWidth`: the photo's width when it fits the screen; zoom levels are multiples of it.
  const [view, setView] = useState({ zoomIndex: 0, fitWidth: 0 })
  const { zoomIndex } = view
  const stageRef = useRef<HTMLElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const anchor = useRef<Anchor | null>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(
    null,
  )
  const zoom = ZOOMS[zoomIndex] ?? 1

  // Keeps the clicked (or centred) spot of the photo under the pointer after zooming.
  useLayoutEffect(() => {
    const stage = stageRef.current
    const image = imageRef.current
    const point = anchor.current
    anchor.current = null
    if (!stage || !image || !point) return
    const stageBox = stage.getBoundingClientRect()
    const imageBox = image.getBoundingClientRect()
    stage.scrollLeft += imageBox.left - stageBox.left + point.fx * imageBox.width - point.sx
    stage.scrollTop += imageBox.top - stageBox.top + point.fy * imageBox.height - point.sy
    // Runs after each zoom change (the new size is laid out); it only reads the DOM.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [view])

  function zoomTo(index: number, at?: { clientX: number; clientY: number }) {
    const stage = stageRef.current
    const image = imageRef.current
    const next = Math.max(0, Math.min(ZOOMS.length - 1, index))
    if (!stage || !image || next === zoomIndex) return
    const stageBox = stage.getBoundingClientRect()
    const imageBox = image.getBoundingClientRect()
    const clientX = at?.clientX ?? stageBox.left + stageBox.width / 2
    const clientY = at?.clientY ?? stageBox.top + stageBox.height / 2
    anchor.current = {
      fx: clamp01((clientX - imageBox.left) / imageBox.width),
      fy: clamp01((clientY - imageBox.top) / imageBox.height),
      sx: clientX - stageBox.left,
      sy: clientY - stageBox.top,
    }
    setView((current) => ({
      zoomIndex: next,
      fitWidth: current.zoomIndex === 0 ? imageBox.width : current.fitWidth,
    }))
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    const stage = stageRef.current
    if (!stage || event.button !== 0) return
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: stage.scrollLeft,
      top: stage.scrollTop,
      moved: false,
    }
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const stage = stageRef.current
    const current = drag.current
    if (!stage || !current || event.pointerType !== 'mouse') return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (!current.moved && Math.hypot(dx, dy) < 4) return
    current.moved = true
    stage.scrollLeft = current.left - dx
    stage.scrollTop = current.top - dy
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const current = drag.current
    drag.current = null
    // A drag moves the photo; only a click on the photo toggles the zoom.
    if (!current || current.moved || event.target !== imageRef.current) return
    zoomTo(zoomIndex === 0 ? 1 : 0, event)
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setView({ zoomIndex: 0, fitWidth: 0 })
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/90 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col text-ink-foreground outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-[.98] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[.98]"
          onKeyDown={(event) => {
            if (event.key === '+' || event.key === '=') zoomTo(zoomIndex + 1)
            else if (event.key === '-') zoomTo(zoomIndex - 1)
            else if (event.key === '0') zoomTo(0)
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            stageRef.current?.focus()
          }}
        >
          <header className="flex shrink-0 items-center gap-2 px-3 py-2.5 sm:px-4">
            <DialogPrimitive.Title className="mr-auto pl-1 text-sm font-medium">
              Foto des Belegs
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Klicke auf das Foto zum Vergrößern, ziehe es zum Verschieben. Plus und Minus zoomen,
              Escape schließt.
            </DialogPrimitive.Description>
            <div className="flex items-center rounded-full bg-white/10 p-0.5">
              <ViewerButton
                label="Verkleinern"
                disabled={zoomIndex === 0}
                onClick={() => zoomTo(zoomIndex - 1)}
              >
                <Minus className="size-4" />
              </ViewerButton>
              <output
                aria-live="polite"
                aria-label="Zoom"
                className="w-12 text-center font-mono text-xs tabular-nums"
              >
                {zoom * 100} %
              </output>
              <ViewerButton
                label="Vergrößern"
                disabled={zoomIndex === ZOOMS.length - 1}
                onClick={() => zoomTo(zoomIndex + 1)}
              >
                <Plus className="size-4" />
              </ViewerButton>
            </div>
            {storedUrl && (
              <a
                href={storedUrl}
                target="_blank"
                rel="noreferrer"
                className="grid size-10 place-items-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-brand focus-visible:outline-none"
              >
                <ExternalLink aria-hidden className="size-4" />
                <span className="sr-only">In neuem Tab öffnen</span>
              </a>
            )}
            <DialogPrimitive.Close
              aria-label="Schließen"
              className="grid size-10 place-items-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-brand focus-visible:outline-none"
            >
              <X aria-hidden className="size-5" />
            </DialogPrimitive.Close>
          </header>

          <section
            ref={stageRef}
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region (WCAG 2.1.1)
            tabIndex={0}
            aria-label="Foto, mit den Pfeiltasten verschieben"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null
            }}
            className={cn(
              'min-h-0 flex-1 overflow-auto overscroll-contain outline-none select-none focus-visible:ring-3 focus-visible:ring-brand/60 focus-visible:ring-inset',
              zoomIndex > 0 && 'cursor-grab active:cursor-grabbing',
            )}
          >
            <div className="flex h-max min-h-full w-max min-w-full items-center justify-center p-4 pt-0 sm:p-6 sm:pt-0">
              <img
                ref={imageRef}
                src={url}
                alt="Foto des Kassenbons, vergrößert"
                draggable={false}
                className={cn(
                  'rounded-md bg-paper shadow-[0_24px_64px_rgba(0,0,0,.45)]',
                  zoomIndex === 0
                    ? 'max-h-[calc(100svh-5rem)] max-w-full cursor-zoom-in'
                    : 'max-w-none',
                )}
                style={zoomIndex === 0 ? undefined : { width: view.fitWidth * zoom }}
              />
            </div>
          </section>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function ViewerButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full transition-colors hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-brand focus-visible:outline-none disabled:opacity-35 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
