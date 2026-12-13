import { useEffect, useMemo } from 'react'
import { getDotPath, safeParse } from 'valibot'
import { useAllPrayersMarked } from '../data/hooks'
import { skipNights } from '../domain/reminder'
import { useToday } from '../hooks/useToday'
import { SKIP_NIGHTS_AHEAD } from './config'
import { usePushRegistration } from './pushRegistration'
import { pushSubscriptionSchema, type ReminderRecord } from './record'
import {
  forgetLastSent,
  readLastSent,
  readReminderSettings,
  saveLastSent,
  saveReminderSettings,
  useReminderSettings,
} from './reminderSettings'
import { disableReminder, sendRecord } from './subscription'
import { clearSyncFailure, describeError, saveSyncFailure, type SyncFailure } from './syncFailure'

type ReminderState = Pick<ReminderRecord, 'time' | 'completeDate' | 'skipNights'>

const NOTIFICATIONS_ALLOWED: NotificationPermission = 'granted'

const keepOffDespiteFailedUnsubscribe = () => undefined

const ROOT_PATH = 'root'

const PATH_SEPARATOR = ', '

let syncsInOrder: Promise<void> = Promise.resolve()

function failSync(failure: SyncFailure) {
  if (!readReminderSettings().enabled) {
    return
  }

  saveSyncFailure(failure)
  forgetLastSent()
}

async function syncReminder(registration: ServiceWorkerRegistration, state: ReminderState, today: string) {
  if (Notification.permission !== NOTIFICATIONS_ALLOWED) {
    await disableReminder(registration, state.time).catch(keepOffDespiteFailedUnsubscribe)

    return
  }

  const subscription = await registration.pushManager.getSubscription()

  if (!subscription) {
    saveReminderSettings({ enabled: false, time: state.time })

    return
  }

  const parsed = safeParse(pushSubscriptionSchema, subscription.toJSON())

  if (!parsed.success) {
    failSync({ step: 'format', detail: parsed.issues.map((issue) => getDotPath(issue) ?? ROOT_PATH).join(PATH_SEPARATOR) })

    return
  }

  const record: ReminderRecord = {
    ...state,
    subscription: parsed.output,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }

  const signature = JSON.stringify({ sentOn: today, record })

  if (signature === readLastSent()) {
    return
  }

  const sent = await sendRecord(record)

  if (sent.ok) {
    saveLastSent(signature)
    clearSyncFailure()
  } else {
    failSync(sent.failure)
  }
}

export function useReminderSync() {
  const registration = usePushRegistration()
  const { enabled, time } = useReminderSettings()
  const today = useToday()
  const allMarked = useAllPrayersMarked(today)
  const nights = useMemo(() => (enabled ? skipNights(today, SKIP_NIGHTS_AHEAD) : []), [enabled, today])

  useEffect(() => {
    if (!registration || !enabled || allMarked === undefined) {
      return
    }

    const completeDate = allMarked ? today : null
    const readyRegistration = registration

    function sync() {
      syncsInOrder = syncsInOrder
        .then(() => syncReminder(readyRegistration, { time, completeDate, skipNights: nights }, today))
        .catch((error: unknown) => failSync({ step: 'error', detail: describeError(error) }))
    }

    function syncWhenVisible() {
      if (document.visibilityState === 'visible') {
        sync()
      }
    }

    sync()
    document.addEventListener('visibilitychange', syncWhenVisible)
    window.addEventListener('online', sync)

    return () => {
      document.removeEventListener('visibilitychange', syncWhenVisible)
      window.removeEventListener('online', sync)
    }
  }, [registration, enabled, time, today, allMarked, nights])
}
