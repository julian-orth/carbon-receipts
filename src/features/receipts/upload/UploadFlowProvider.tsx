import { useDemoGate } from '@/features/auth/demo'
import { X } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useAuth } from '@/features/auth/auth-context'
import type { LiveViewState } from '@/features/processing/steps'
import { UploadProgressDialog } from '@/features/processing/UploadProgressDialog'
import { ACCEPT_ATTRIBUTE, validateReceiptFile } from '../file-validation'
import { useUploadReceipt } from '../queries'
import { UploadFlowContext } from './upload-flow-context'

type Shown = {
  fileName: string
  previewUrl: string | null
  /** Closed by the user while uploading: the receipt simply shows up in the list. */
  dismissed: boolean
  /** Uploaded; stays on screen until the receipt page is there to fade out onto. */
  handingOver: boolean
  /** The receipt page has taken over; the dialog plays its exit animation. */
  handedOver: boolean
}

/** Closes the upload dialog anyway if the receipt page never shows up. */
const HAND_OVER_FALLBACK_MS = 1500

/**
 * Owns the hidden file input, the upload and its progress dialog for the whole app, so the
 * header, the dashboard and the receipts page all start the same flow.
 */
export function UploadFlowProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const userId = auth.status === 'authenticated' ? auth.user.id : null
  const upload = useUploadReceipt()
  const demo = useDemoGate()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  // The progress dialog opens the moment a file is chosen, not after the upload.
  const [shown, setShown] = useState<Shown | null>(null)
  // Read in the upload's onSuccess, which closes over an older render.
  const dismissedRef = useRef(false)
  // Outlives the upload dialog: the receipt page shows the photo from it.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewReceiptId, setPreviewReceiptId] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl],
  )

  function closeDialog() {
    setShown(null)
  }

  function endHandOver() {
    setShown((current) =>
      current?.handingOver && !current.handedOver ? { ...current, handedOver: true } : current,
    )
  }

  function startUpload(file: File) {
    if (!userId) return
    upload.mutate(
      { file, userId },
      {
        onSuccess: ({ receipt }) => {
          // Closed while uploading: the receipt simply shows up in the list.
          if (dismissedRef.current) {
            closeDialog()
            return
          }
          // The dialog stays until the receipt page is on screen (`endHandOver`); closing it
          // now would show the page the upload started on for a moment while that one loads.
          setShown((current) => current && { ...current, handingOver: true })
          setPreviewReceiptId(receipt.id)
          const state: LiveViewState = { fromUpload: true }
          void Promise.resolve(navigate(`/receipts/${receipt.id}`, { state })).finally(() => {
            setTimeout(endHandOver, HAND_OVER_FALLBACK_MS)
          })
        },
        onSettled: () => {
          if (inputRef.current) inputRef.current.value = ''
        },
      },
    )
  }

  function uploadFile(file: File | undefined) {
    if (!file || upload.isPending || !userId || demo.block()) return
    upload.reset()
    const result = validateReceiptFile(file)
    if (!result.ok) {
      setValidationError(result.error)
      return
    }
    setValidationError(null)
    closeDialog()
    const preview =
      typeof URL.createObjectURL === 'function' && file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : null
    setPreviewUrl(preview)
    setPreviewReceiptId(null)
    dismissedRef.current = false
    setShown({
      fileName: file.name,
      previewUrl: preview,
      dismissed: false,
      handingOver: false,
      handedOver: false,
    })
    startUpload(file)
  }

  const uploadingName = upload.isPending ? upload.variables.file.name : null
  const value = useMemo(
    () => ({
      openPicker: () => {
        if (!demo.block()) inputRef.current?.click()
      },
      uploadFile,
      isUploading: upload.isPending,
      uploadingName,
      preview:
        previewUrl && previewReceiptId ? { receiptId: previewReceiptId, url: previewUrl } : null,
      endHandOver,
    }),
    // `uploadFile` and `endHandOver` only read fresh state through the mutation, refs and
    // state updaters.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [upload.isPending, uploadingName, userId, previewUrl, previewReceiptId, demo],
  )

  const error =
    validationError ??
    // Without its dialog (none, or closed while uploading) the failure still needs saying.
    (upload.isError && (!shown || shown.dismissed)
      ? 'Der Upload ist fehlgeschlagen. Bitte versuche es erneut.'
      : null)

  return (
    <UploadFlowContext value={value}>
      {children}
      {userId && (
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTRIBUTE}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="upload-input"
          disabled={upload.isPending}
          onChange={(event) => uploadFile(event.target.files?.[0])}
        />
      )}

      {shown && (
        <UploadProgressDialog
          // Stays mounted after the hand-over, so closing plays the fade-out over the new page.
          open={
            !shown.dismissed &&
            !shown.handedOver &&
            (upload.isPending || upload.isError || shown.handingOver)
          }
          fileName={shown.fileName}
          previewUrl={shown.previewUrl}
          phase={shown.handingOver ? 'uploaded' : upload.isError ? 'failed' : 'uploading'}
          onRetry={() => {
            if (upload.variables) startUpload(upload.variables.file)
          }}
          onChooseOther={() => {
            closeDialog()
            upload.reset()
            inputRef.current?.click()
          }}
          onOpenChange={(open) => {
            if (open) return
            if (upload.isError) {
              closeDialog()
              upload.reset()
            } else {
              dismissedRef.current = true
              setShown((current) => current && { ...current, dismissed: true })
            }
          }}
        />
      )}

      {error && (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md">
          <Alert variant="destructive" role="alert" className="pr-12 shadow-lg">
            <AlertDescription>{error}</AlertDescription>
            <button
              type="button"
              aria-label="Meldung schließen"
              onClick={() => {
                setValidationError(null)
                upload.reset()
              }}
              className="absolute top-2 right-2 grid size-8 place-items-center rounded-full hover:bg-destructive/10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <X aria-hidden className="size-4" />
            </button>
          </Alert>
        </div>
      )}
    </UploadFlowContext>
  )
}
