import { useEffect, useState } from 'react'
import type { Receipt } from '@/features/receipts/types'
import { ALL_DONE, displayTarget, serverStepIndex, STEP } from './steps'
import { MIN_STEP_MS, REVEAL_MS } from './timing'
import { usePacedStep } from './use-paced-step'
import { useReceiptTimeline } from './use-receipt-timeline'

export type AnalysisProgress = {
  /** The step shown (paced, so fast server steps stay visible for a moment). */
  step: number
  failed: boolean
  /** Waits for the start (the receipt is still pending). */
  waiting: boolean
  /** Every step shown as done. */
  done: boolean
  /** Done, and the last step has been seen: the result may replace the progress. */
  revealed: boolean
  /** Took a fallback after an overloaded service. */
  slow: boolean
}

/**
 * Where the analysis of a receipt stands, as the page should show it. Steps advance one at a
 * time and never go back (except for a retry after a failure); line items exist only once
 * the receipt is complete, so "Angaben prüfen" lasts until they have loaded.
 */
export function useAnalysisProgress(
  receipt: Receipt,
  { itemsSettled, fromUpload }: { itemsSettled: boolean; fromUpload: boolean },
): AnalysisProgress {
  const [origin] = useState(() => Date.now())
  const failed = receipt.status === 'failed'
  const server = serverStepIndex(receipt)
  const target = failed ? server : displayTarget(server, itemsSettled)
  // Right after the upload, the upload is done: the page continues with reading.
  const { step } = usePacedStep(target, {
    initial: fromUpload ? STEP.read : target,
    minStepMs: MIN_STEP_MS,
    origin,
  })
  const { providers } = useReceiptTimeline(receipt, origin)

  const done = !failed && step >= ALL_DONE
  const [revealed, setRevealed] = useState(done)
  useEffect(() => {
    if (!done || revealed) return undefined
    const id = setTimeout(() => setRevealed(true), REVEAL_MS)
    return () => clearTimeout(id)
  }, [done, revealed])

  return {
    step,
    failed,
    waiting: receipt.status === 'pending' && step === STEP.read,
    done,
    revealed: done && revealed,
    slow: providers.length > 1,
  }
}
