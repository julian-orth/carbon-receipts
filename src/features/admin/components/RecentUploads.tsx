import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { failureLabel, splitProvider } from '../admin-logic'
import { useAdminUploads } from '../queries'
import type { AdminUpload } from '../schema'

const STATUS: Record<AdminUpload['status'], { label: string; dot: string }> = {
  done: { label: 'Geklappt', dot: 'bg-success' },
  review: { label: 'Geklappt', dot: 'bg-success' },
  failed: { label: 'Fehlgeschlagen', dot: 'bg-danger' },
  processing: { label: 'Läuft', dot: 'bg-warning' },
  pending: { label: 'Wartet', dot: 'bg-muted-foreground' },
}

const ROW =
  'grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1.4fr)_9rem]'

/** One line per upload: when, did it work, which AI, how many lines. */
export function RecentUploads() {
  const uploads = useAdminUploads()

  return (
    <section aria-labelledby="uploads-title" className="space-y-3">
      <h2 id="uploads-title" className="text-lg font-semibold tracking-tight">
        Letzte Uploads
      </h2>
      {uploads.isPending ? (
        <output aria-label="Uploads werden geladen" className="block">
          <Skeleton className="h-40 w-full rounded-2xl" />
        </output>
      ) : uploads.isError ? (
        <div role="alert" className="space-y-2 rounded-2xl border p-4 text-sm">
          <p>Die Uploads konnten nicht geladen werden.</p>
          <Button variant="outline" size="sm" onClick={() => void uploads.refetch()}>
            Erneut versuchen
          </Button>
        </div>
      ) : uploads.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Noch keine Uploads.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card text-sm">
          <div
            aria-hidden="true"
            className={cn(ROW, 'border-b bg-muted/60 text-xs text-muted-foreground max-md:hidden')}
          >
            <span>Zeitpunkt</span>
            <span>Ergebnis</span>
            <span>KI-Anbieter und Modell</span>
            <span className="text-right">Positionen</span>
          </div>
          <ul aria-labelledby="uploads-title" className="divide-y">
            {uploads.data.map((upload, index) => (
              // The rows carry no id on purpose; the list is only ever replaced as a whole.
              <UploadRow key={`${upload.created_at}-${index}`} upload={upload} />
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Die letzten 50, ohne Namen, Händler oder Inhalte. Gelöschte Belege fehlen.
      </p>
    </section>
  )
}

function UploadRow({ upload }: { upload: AdminUpload }) {
  const status = STATUS[upload.status]
  const ai = splitProvider(upload.ai_provider)
  const manual = upload.source_type === 'manual'
  return (
    <li className={ROW}>
      <span className="text-muted-foreground tabular-nums">
        {formatDateTime(upload.created_at)}
        {upload.is_demo && <span className="ml-1.5 text-xs">· Demo</span>}
      </span>
      <span className="max-md:justify-self-end">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span aria-hidden="true" className={cn('size-2 rounded-full', status.dot)} />
          {status.label}
        </span>
        {upload.status === 'failed' && (
          <span className="block text-xs text-muted-foreground">
            {failureLabel(upload.error_code ?? 'unknown')}
          </span>
        )}
      </span>
      <span className="min-w-0">
        {ai ? (
          <>
            <span className="font-medium">{ai.provider}</span>{' '}
            <span className="font-mono text-xs break-all text-muted-foreground">{ai.model}</span>
          </>
        ) : (
          <span className="text-muted-foreground">{manual ? 'Von Hand' : 'Keine KI'}</span>
        )}
      </span>
      <span className="text-right tabular-nums">
        {upload.items}
        <span className="md:hidden"> Positionen</span>
        <span className="block text-xs text-muted-foreground">{upload.with_co2e} mit CO₂e</span>
      </span>
    </li>
  )
}
