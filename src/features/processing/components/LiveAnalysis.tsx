import { useDemoGate } from '@/features/auth/demo'
import { Camera, Check, Clock, LoaderCircle, Play, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ManualEntryForFailedButton } from '@/features/receipts/components/ManualEntryButtons'
import { failureHelp } from '@/features/receipts/failure'
import { useRetryReceipt, useStartProcessing } from '@/features/receipts/queries'
import { canStartProcessing } from '@/features/receipts/status'
import type { Receipt } from '@/features/receipts/types'
import { useUploadFlow } from '@/features/receipts/upload/upload-flow-context'
import { useNow } from '@/lib/use-now'
import { cn } from '@/lib/utils'
import { STEPS } from '../steps'
import type { Story } from '../story'
import { CREEP_MS } from '../timing'
import type { AnalysisProgress } from '../use-analysis-progress'
import { ProgressFill } from './ProgressFill'

type StepState = 'done' | 'active' | 'error' | 'pending'

const STATE_TEXT: Record<StepState, string> = {
  done: 'erledigt',
  active: 'läuft',
  error: 'fehlgeschlagen',
  pending: 'ausstehend',
}

/** Rows standing in for the lines that are about to appear, in the shape of the real ones. */
const PLACEHOLDER_ROWS = [68, 52, 74, 46]

/**
 * The analysis, right where its result will appear: status and the five steps on top,
 * placeholder lines below. When it is done, the real lines take their place on the same
 * page – no dialog, no second overview.
 */
export function LiveAnalysis({
  receipt,
  progress,
  story,
}: {
  receipt: Receipt
  progress: AnalysisProgress
  story: Story
}) {
  const { step, failed, waiting, done, slow } = progress
  const running = !failed && !done && !waiting
  const help = failureHelp(receipt.error_code)
  const start = useStartProcessing()
  const retry = useRetryReceipt()
  const demo = useDemoGate()
  const now = useNow(15_000)
  const { openPicker } = useUploadFlow()
  // Only changes animate: on arrival the page itself is the change.
  const [first] = useState({ title: story.title, step })

  return (
    <div className="space-y-3">
      <section
        aria-labelledby="analysis-title"
        className={cn(
          'flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6',
          failed && 'border-destructive/40',
        )}
      >
        <div className="flex items-start gap-4">
          <StatusIcon failed={failed} done={done} waiting={waiting} />
          <div className="min-w-0 flex-1 space-y-1">
            <h2
              key={story.title}
              id="analysis-title"
              className={cn(
                'text-lg leading-snug font-semibold tracking-tight text-balance',
                story.title !== first.title && 'animate-rise',
                failed && 'text-destructive',
              )}
            >
              {story.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{story.description}</p>
            {failed && help.tips.length > 0 && (
              <ul className="list-disc space-y-1 pt-1 pl-5 text-sm leading-relaxed text-muted-foreground">
                {help.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <ol aria-label="Verarbeitungsschritte" className="grid grid-cols-5 gap-1.5">
            {STEPS.map((definition, index) => {
              const state: StepState =
                index < step ? 'done' : index === step ? (failed ? 'error' : 'active') : 'pending'
              return (
                <li
                  key={definition.label}
                  aria-current={state === 'active' || state === 'error' ? 'step' : undefined}
                  className="flex min-w-0 flex-col gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="relative h-1.5 overflow-hidden rounded-full bg-border"
                  >
                    <ProgressFill
                      value={state === 'done' || state === 'error' ? 1 : 0}
                      creepTo={state === 'active' && running ? 0.9 : undefined}
                      creepMs={CREEP_MS[index] ?? 0}
                      className={cn(
                        'rounded-full transition-colors duration-300',
                        state === 'error' ? 'bg-destructive' : 'bg-primary',
                      )}
                    />
                  </span>
                  <span className="sr-only">
                    {definition.label}: {STATE_TEXT[state]}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'truncate text-xs transition-colors duration-300 max-sm:hidden',
                      state === 'pending' ? 'text-muted-foreground' : 'font-medium',
                      state === 'error' && 'text-destructive',
                    )}
                  >
                    {definition.label}
                  </span>
                </li>
              )
            })}
          </ol>
          {running && (
            <p
              key={step}
              className={cn(
                'text-sm leading-relaxed text-muted-foreground',
                step !== first.step && 'animate-rise',
              )}
            >
              <span className="font-medium text-foreground sm:hidden">
                {`Schritt ${step + 1} von ${STEPS.length} · ${STEPS[step]?.label ?? ''}. `}
              </span>
              {STEPS[step]?.hint}
            </p>
          )}
        </div>

        {slow && running && (
          <p className="flex animate-rise items-start gap-2 rounded-xl bg-muted px-3 py-2.5 text-sm text-muted-foreground">
            <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
            Dauert gerade etwas länger als sonst. Einen Moment noch …
          </p>
        )}

        {(failed || (waiting && canStartProcessing(receipt, now))) && (
          <div className="flex flex-wrap items-center gap-2">
            {waiting && (
              <Button
                onClick={() => {
                  if (!demo.block()) start.mutate(receipt.id)
                }}
                disabled={start.isPending}
              >
                {start.isPending ? <Spinner /> : <Play aria-hidden className="fill-current" />}
                Analyse starten
              </Button>
            )}
            {failed && help.canRetry && (
              <Button
                onClick={() => {
                  if (!demo.block()) retry.mutate(receipt.id)
                }}
                disabled={retry.isPending}
              >
                {retry.isPending ? <Spinner /> : <RotateCcw aria-hidden />}
                Erneut versuchen
              </Button>
            )}
            {failed && help.canUploadNew && (
              <Button variant={help.canRetry ? 'outline' : 'default'} onClick={openPicker}>
                <Camera aria-hidden />
                Neues Foto
              </Button>
            )}
            {failed && <ManualEntryForFailedButton receiptId={receipt.id} />}
            {(start.isError || retry.isError) && (
              <p role="alert" className="text-sm text-destructive">
                Das hat nicht geklappt. Bitte versuche es erneut.
              </p>
            )}
          </div>
        )}
      </section>

      {!failed && (
        <ul aria-hidden="true" className="space-y-2">
          {PLACEHOLDER_ROWS.map((width, index) => (
            <li
              key={width}
              className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3.5"
              style={{ opacity: 1 - index * 0.18 }}
            >
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5" style={{ width: `${width}%` }} />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-14" />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusIcon({
  failed,
  done,
  waiting,
}: {
  failed: boolean
  done: boolean
  waiting: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-300',
        failed
          ? 'bg-danger-soft text-destructive'
          : done
            ? 'bg-success text-success-foreground'
            : waiting
              ? 'bg-muted text-muted-foreground'
              : 'bg-brand text-brand-foreground',
      )}
    >
      {failed ? (
        <X className="size-5" strokeWidth={2.5} />
      ) : done ? (
        <Check className="size-5 animate-pop" strokeWidth={2.5} />
      ) : waiting ? (
        <Clock className="size-5" />
      ) : (
        <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" />
      )}
    </span>
  )
}
