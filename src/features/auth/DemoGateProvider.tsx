import { type ReactNode, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { supabase } from '@/lib/supabase'
import { useAuth } from './auth-context'
import { DemoGateContext, isDemoUser } from './demo'

/** One dialog for every action the demo does not allow. */
export function DemoGateProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const demo = auth.status === 'authenticated' && isDemoUser(auth.user)

  const value = useMemo(() => {
    async function leave() {
      // Local scope: signing out must not end the sessions of other demo visitors.
      await supabase.auth.signOut({ scope: 'local' })
      await navigate('/login', { replace: true })
    }
    return {
      block: () => {
        if (demo) setOpen(true)
        return demo
      },
      goToLogin: () => void leave(),
    }
  }, [demo, navigate])

  return (
    <DemoGateContext value={value}>
      {children}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>In der Demo nicht möglich</AlertDialogTitle>
            <AlertDialogDescription>
              Die Demo ist nur zum Ansehen. Melde dich mit deiner E-Mail-Adresse an, um eigene
              Belege hochzuladen und zu bearbeiten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Weiter ansehen</AlertDialogCancel>
            <AlertDialogAction onClick={value.goToLogin}>Anmelden</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DemoGateContext>
  )
}
