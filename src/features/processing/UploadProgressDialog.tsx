import { Check, FolderOpen, ImageUp, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { ProgressFill } from './components/ProgressFill'
import { UPLOAD_CREEP_MS } from './timing'

type UploadPhase = 'uploading' | 'uploaded' | 'failed'

type UploadProgressDialogProps = {
  open: boolean
  fileName: string
  /** Object URL of the chosen photo (owned and revoked by the caller). */
  previewUrl: string | null
  phase: UploadPhase
  onRetry: () => void
  onChooseOther: () => void
  onOpenChange: (open: boolean) => void
}

const TITLE: Record<UploadPhase, string> = {
  uploading: 'Foto wird hochgeladen …',
  uploaded: 'Hochgeladen',
  failed: 'Upload fehlgeschlagen',
}

/**
 * Small and short-lived: opens the moment a file is chosen, shows the photo going up and
 * fades out over the receipt's page, where the analysis continues in place.
 */
export function UploadProgressDialog({
  open,
  fileName,
  previewUrl,
  phase,
  onRetry,
  onChooseOther,
  onOpenChange,
}: UploadProgressDialogProps) {
  const failed = phase === 'failed'
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={failed ? 'Schließen' : 'Schließen, der Upload läuft weiter'}
        // A small, short notice: in the middle on phones too, not the usual bottom sheet, which
        // only flashed up at the lower edge.
        className="max-sm:inset-x-4 max-sm:top-1/2 max-sm:bottom-auto max-sm:-translate-y-1/2 max-sm:rounded-2xl max-sm:border max-sm:data-[state=open]:slide-in-from-bottom-0 max-sm:data-[state=open]:zoom-in-[.97] sm:max-w-md"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const content = event.currentTarget
          if (content instanceof HTMLElement) content.focus()
        }}
      >
        <div className="flex items-center gap-4 py-5 pr-14 pl-5">
          <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border bg-paper">
            {previewUrl ? (
              <img src={previewUrl} alt="" className="size-full object-cover" />
            ) : (
              <ImageUp aria-hidden className="m-auto mt-7 size-6 text-paper-muted" />
            )}
            {phase === 'uploaded' && (
              <span
                aria-hidden="true"
                className="absolute inset-0 grid place-items-center bg-success/80 text-success-foreground"
              >
                <Check className="size-6 animate-pop" strokeWidth={2.5} />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <DialogTitle
              className={cn('text-base leading-snug font-semibold', failed && 'text-destructive')}
            >
              {TITLE[phase]}
            </DialogTitle>
            <p className="truncate text-xs text-muted-foreground">{fileName}</p>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {failed
                ? 'Das Foto konnte nicht gespeichert werden. Prüfe deine Verbindung und versuche es erneut.'
                : 'Gleich siehst du auf der Belegseite, wie dein Bon gelesen wird.'}
            </DialogDescription>
          </div>
        </div>

        <div aria-hidden="true" className="relative h-1 shrink-0 overflow-hidden bg-border/70">
          <ProgressFill
            value={phase === 'uploading' ? 0 : 1}
            creepTo={phase === 'uploading' ? 0.9 : undefined}
            creepMs={UPLOAD_CREEP_MS}
            className={cn(
              'transition-colors duration-300',
              failed ? 'bg-destructive' : phase === 'uploaded' ? 'bg-success' : 'bg-primary',
            )}
          />
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 bg-card px-5 py-3.5">
          {failed ? (
            <>
              <Button variant="outline" onClick={onChooseOther} className="max-sm:flex-1">
                <FolderOpen aria-hidden />
                Andere Datei
              </Button>
              <Button onClick={onRetry} className="max-sm:flex-1">
                <RotateCcw aria-hidden />
                Erneut versuchen
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={phase === 'uploaded'}
              className="max-sm:flex-1"
            >
              Im Hintergrund weiter
            </Button>
          )}
        </footer>
        <p className="sr-only" aria-live="polite">
          {TITLE[phase]}
        </p>
      </DialogContent>
    </Dialog>
  )
}
