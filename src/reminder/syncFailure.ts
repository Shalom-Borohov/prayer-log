import { useSyncExternalStore } from 'react'
import { type InferOutput, maxLength, object, picklist, pipe, safeParse, string } from 'valibot'
import { createStoreSignal } from '../hooks/storeSignal'

const FAILURE_KEY = 'reminder-sync-failure'

const MAX_DETAIL_LENGTH = 200

const failureSchema = object({
  step: picklist(['format', 'network', 'server', 'error']),
  detail: pipe(string(), maxLength(MAX_DETAIL_LENGTH)),
})

export type SyncFailure = InferOutput<typeof failureSchema>

const failureSignal = createStoreSignal()

let cached: { stored: string | null; failure: SyncFailure | null } = { stored: null, failure: null }

function parseFailure(stored: string | null): SyncFailure | null {
  if (stored === null) {
    return null
  }

  try {
    const parsed = safeParse(failureSchema, JSON.parse(stored))

    return parsed.success ? parsed.output : null
  } catch {
    return null
  }
}

export function readSyncFailure(): SyncFailure | null {
  const stored = localStorage.getItem(FAILURE_KEY)

  if (stored !== cached.stored) {
    cached = { stored, failure: parseFailure(stored) }
  }

  return cached.failure
}

export const describeError = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : String(error))

export function saveSyncFailure({ step, detail }: SyncFailure) {
  localStorage.setItem(FAILURE_KEY, JSON.stringify({ step, detail: detail.slice(0, MAX_DETAIL_LENGTH) }))
  failureSignal.notify()
}

export function clearSyncFailure() {
  localStorage.removeItem(FAILURE_KEY)
  failureSignal.notify()
}

export const useSyncFailure = () => useSyncExternalStore(failureSignal.subscribe, readSyncFailure)
