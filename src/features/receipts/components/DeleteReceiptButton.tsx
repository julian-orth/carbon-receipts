import { useDemoGate } from '@/features/auth/demo'
import { Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useDeleteReceipt } from '../queries'
import type { Receipt } from '../types'

export function DeleteReceiptButton({
  receipt,
  label,
  buttonLabel,
  onDeleted,
}: {
  receipt: Pick<Receipt, 'id' | 'file_path'>
  label: string
  /** Text button instead of the icon button, e.g. "Diesen Beleg löschen". */
  buttonLabel?: string
  onDeleted?: () => void
}) {
  const deleteReceipt = useDeleteReceipt()
  const demo = useDemoGate()

  return (
    <AlertDialog>
      {deleteReceipt.isError && (
        <span role="alert" className="text-sm text-destructive">
          Löschen fehlgeschlagen
        </span>
      )}
      <AlertDialogTrigger
        asChild
        // Prevented before the confirmation opens: there is nothing to confirm in the demo.
        onClick={(event) => {
          if (demo.block()) event.preventDefault()
        }}
      >
        {buttonLabel ? (
          <Button variant="outline" size="sm" disabled={deleteReceipt.isPending}>
            <Trash2 aria-hidden />
            {buttonLabel}
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${label} löschen`}
            disabled={deleteReceipt.isPending}
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Beleg löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            „{label}“ und alle erkannten Positionen werden dauerhaft gelöscht.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            // Not a mutate() callback: that is dropped if realtime removes the receipt,
            // and with it this button, before the request returns.
            onClick={() => void deleteReceipt.mutateAsync(receipt).then(onDeleted, () => {})}
          >
            Löschen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
