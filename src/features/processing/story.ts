import type { Summary } from './progress'
import { failureHelp } from '@/features/receipts/failure'
import { STEPS } from './steps'

export type Story = { title: string; description: string }

type StoryInput = {
  step: number
  failed: boolean
  done: boolean
  waiting: boolean
  error: string | null
  errorCode?: string | null
  summary: Summary | null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Headline and one explaining sentence for the current state of the analysis. */
export function buildStory(input: StoryInput): Story {
  const { summary } = input
  if (input.failed) {
    return {
      title: failureHelp(input.errorCode).title,
      description:
        input.error ??
        'Die Analyse ist fehlgeschlagen. Dein Foto ist gespeichert, du kannst es erneut versuchen.',
    }
  }
  if (input.done && summary) {
    return summary.attention === 0
      ? {
          title: 'Fertig! Alles sieht plausibel aus.',
          description: `${plural(summary.count, 'Position', 'Positionen')} erkannt. Vergleich sie kurz mit dem Foto und bestätige den Beleg, dann zählt er in deiner Übersicht.`,
        }
      : {
          title: `Fertig! ${plural(summary.attention, 'Position braucht', 'Positionen brauchen')} deinen Blick.`,
          description: `${plural(summary.count, 'Position', 'Positionen')} erkannt. Die markierten konnten nicht sicher zugeordnet werden – die erste ist schon geöffnet.`,
        }
  }
  if (input.waiting) {
    return {
      title: 'Wartet auf den Start',
      description: 'Dein Foto ist gespeichert, die Analyse ist aber noch nicht gestartet.',
    }
  }
  return {
    title: `${STEPS[input.step]?.activity ?? 'Bon wird gelesen'} …`,
    description:
      'Die Positionen erscheinen gleich hier. Du kannst die Seite auch verlassen, die Analyse läuft weiter.',
  }
}
