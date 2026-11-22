import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowRight,
  Camera,
  Leaf,
  type LucideIcon,
  Mail,
  MailCheck,
  Play,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from './auth-context'
import { getAuthErrorMessage } from './errors'
import { demoCredentials, useDemoSignIn, useSendMagicLink } from './mutations'
import { consumeRedirect, rememberRedirect, sanitizeRedirect } from './redirect'

const loginSchema = z.object({
  email: z.email('Bitte gib eine gültige E-Mail-Adresse ein.').trim().toLowerCase(),
})
type LoginForm = z.infer<typeof loginSchema>

/** Router state is untyped (`any`); read `from` without trusting its shape. */
function readFrom(state: unknown): unknown {
  return typeof state === 'object' && state !== null && 'from' in state ? state.from : undefined
}

const BENEFITS: ReadonlyArray<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Camera, title: 'Bon fotografieren', text: 'Die KI liest Positionen und Kategorien aus.' },
  { icon: Target, title: 'Fußabdruck verstehen', text: 'Trend, größte Posten und Alternativen.' },
  {
    icon: ShieldCheck,
    title: 'Kein Passwort',
    text: 'Anmeldung sicher per Link in deinem Postfach.',
  },
]

const MAILPIT_URL = 'http://127.0.0.1:54324'

export function LoginPage() {
  const auth = useAuth()
  const location = useLocation()
  const from = sanitizeRedirect(readFrom(location.state))

  const sendMagicLink = useSendMagicLink()
  const demoSignIn = useDemoSignIn()
  const emailId = useId()
  const emailErrorId = useId()
  const successHeadingRef = useRef<HTMLHeadingElement>(null)

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '' },
  })
  const emailError = form.formState.errors.email?.message

  // Move focus to the confirmation so screen reader users notice the change.
  useEffect(() => {
    if (sendMagicLink.isSuccess) successHeadingRef.current?.focus()
  }, [sendMagicLink.isSuccess])

  if (auth.status === 'authenticated') {
    return <Navigate to={consumeRedirect()} replace />
  }

  const onSubmit = form.handleSubmit(({ email }) => {
    rememberRedirect(from)
    sendMagicLink.mutate(email)
  })

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border bg-card shadow-sm lg:my-6 lg:grid-cols-[1.05fr_1fr]">
      <title>Anmelden · Carbon Receipts</title>

      <aside className="relative flex flex-col justify-between gap-8 overflow-hidden bg-hero p-8 text-hero-foreground sm:p-10 lg:min-h-[34rem]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-brand/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 size-72 rounded-full bg-brand/10 blur-3xl"
        />
        <div className="relative space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-hero-line px-3 py-1 text-xs font-medium text-hero-muted">
            <Leaf aria-hidden className="size-3.5 text-brand" />
            Dein Einkauf, in CO₂e
          </span>
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            Willkommen bei <span className="text-brand">Carbon Receipts</span>
          </p>
          <p className="max-w-sm text-hero-muted">
            Fotografiere den Kassenbon. Die App liest die Positionen, ordnet sie ein und rechnet den
            Fußabdruck aus. Zu jeder Zahl gibt es die Quelle.
          </p>
        </div>
        <ul className="relative hidden space-y-4 lg:block">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-hero-line bg-white/5">
                <Icon aria-hidden className="size-4 text-brand" />
              </span>
              <span className="text-sm">
                <span className="block font-medium">{title}</span>
                <span className="text-hero-muted">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>

      <section className="flex flex-col justify-center p-8 sm:p-10">
        {sendMagicLink.isSuccess ? (
          <div className="space-y-5">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand/30 text-foreground">
              <MailCheck aria-hidden className="size-6" />
            </span>
            <div className="space-y-2">
              <h1
                ref={successHeadingRef}
                tabIndex={-1}
                className="text-2xl font-semibold tracking-tight outline-none"
              >
                Prüfe dein Postfach
              </h1>
              <p className="text-muted-foreground">
                Wir haben einen Login-Link an <strong>{sendMagicLink.variables}</strong> geschickt.
                Der Link ist eine Stunde gültig. Schau notfalls auch im Spam-Ordner nach.
              </p>
            </div>
            {import.meta.env.DEV && (
              <p className="text-sm text-muted-foreground">
                Lokale Entwicklung: Mails landen in{' '}
                <a
                  href={MAILPIT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-4"
                >
                  Mailpit
                </a>
                .
              </p>
            )}
            <Button variant="outline" className="w-full" onClick={() => sendMagicLink.reset()}>
              Andere E-Mail-Adresse verwenden
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight">Anmelden</h1>
              <p className="text-muted-foreground">
                Wir schicken dir einen Link per E-Mail – kein Passwort nötig.
              </p>
            </div>

            <form noValidate onSubmit={(event) => void onSubmit(event)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={emailId}>E-Mail-Adresse</Label>
                <div className="relative">
                  <Mail
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    enterKeyHint="send"
                    placeholder="du@example.com"
                    className="h-11 pl-9"
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby={emailError ? emailErrorId : undefined}
                    {...form.register('email')}
                  />
                </div>
                {emailError && (
                  <p id={emailErrorId} className="text-sm text-destructive">
                    {emailError}
                  </p>
                )}
              </div>

              {sendMagicLink.isError && (
                <Alert variant="destructive" role="alert">
                  <AlertTitle>Login-Link konnte nicht gesendet werden</AlertTitle>
                  <AlertDescription>{getAuthErrorMessage(sendMagicLink.error)}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                size="lg"
                className="h-11 w-full"
                disabled={sendMagicLink.isPending}
              >
                {sendMagicLink.isPending && <Spinner />}
                {sendMagicLink.isPending ? 'Wird gesendet …' : 'Login-Link senden'}
                {!sendMagicLink.isPending && <ArrowRight aria-hidden />}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Neu hier? Dein Konto wird beim ersten Login automatisch angelegt.
              </p>
            </form>

            {demoCredentials && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  oder
                  <span className="h-px flex-1 bg-border" />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="h-11 w-full"
                  disabled={demoSignIn.isPending}
                  onClick={() => {
                    rememberRedirect(from)
                    demoSignIn.mutate()
                  }}
                >
                  {demoSignIn.isPending ? <Spinner /> : <Play aria-hidden />}
                  Demo ansehen
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Mit Beispieldaten, ohne Anmeldung. Die Demo wird regelmäßig zurückgesetzt.
                </p>
                {demoSignIn.isError && (
                  <p role="alert" className="text-center text-sm text-destructive">
                    {getAuthErrorMessage(demoSignIn.error)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
