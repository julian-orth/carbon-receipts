import { useSyncExternalStore } from 'react'

/** Below Tailwind's `sm` breakpoint. */
const QUERY = '(max-width: 639px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(QUERY)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

/**
 * For layouts that CSS alone cannot switch: a section that folds on phones needs a button
 * there and must not have a do-nothing button on larger screens.
 */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(QUERY).matches ?? false)
}
