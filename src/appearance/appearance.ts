import { useSyncExternalStore } from 'react'
import { createStoreSignal } from '../hooks/storeSignal'

export const APPEARANCES = ['system', 'light', 'dark'] as const

export type Appearance = (typeof APPEARANCES)[number]

type Scheme = 'light' | 'dark'

const APPEARANCE_KEY = 'prayer-log:color-scheme'
const DARK_PALETTE_CLASS = 'ion-palette-dark'
const PHONE_IS_DARK = '(prefers-color-scheme: dark)'

const signal = createStoreSignal()
let unsavedAppearance: Appearance | null = null

export const isAppearance = (candidate: string | number | null | undefined): candidate is Appearance =>
  APPEARANCES.some((appearance) => appearance === candidate)

export function schemeFor(appearance: Appearance, phoneIsDark: boolean): Scheme {
  if (appearance !== 'system') {
    return appearance
  }

  return phoneIsDark ? 'dark' : 'light'
}

function readStoredAppearance() {
  try {
    return localStorage.getItem(APPEARANCE_KEY)
  } catch {
    return null
  }
}

export function readAppearance(): Appearance {
  if (unsavedAppearance) {
    return unsavedAppearance
  }

  const stored = readStoredAppearance()

  return isAppearance(stored) ? stored : 'system'
}

function applyAppearance() {
  const scheme = schemeFor(readAppearance(), window.matchMedia(PHONE_IS_DARK).matches)

  document.documentElement.classList.toggle(DARK_PALETTE_CLASS, scheme === 'dark')
}

export function saveAppearance(appearance: Appearance) {
  try {
    localStorage.setItem(APPEARANCE_KEY, appearance)
    unsavedAppearance = null
  } catch {
    unsavedAppearance = appearance
  }

  applyAppearance()
  signal.notify()
}

export function startAppearance() {
  const phoneScheme = window.matchMedia(PHONE_IS_DARK)

  applyAppearance()
  phoneScheme.addEventListener('change', applyAppearance)

  return () => {
    phoneScheme.removeEventListener('change', applyAppearance)
  }
}

export const useAppearance = () => useSyncExternalStore(signal.subscribe, readAppearance)
