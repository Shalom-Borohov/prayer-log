import { IonItem, IonLabel, IonList } from '@ionic/react'
import { useLastBackup } from '../../backup/lastBackup'
import { useExportBackup } from '../../backup/useExportBackup'
import { Expander } from '../../components/Expander'
import { backfillReminders } from '../../domain/backfill'
import { backupReminder } from '../../domain/backupReminder'
import type { DayRecord } from '../../domain/types'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'
import { backupReminderLabel, reminderLabel } from './reminderLabel'

interface BackfillBannerProps {
  records: DayRecord[]
  today: string
  onOpen: (date: string) => void
}

export function BackfillBanner({ records, today, onOpen }: BackfillBannerProps) {
  const reminders = backfillReminders(records, today)
  const lastBackup = useLastBackup()
  const backup = backupReminder(records, lastBackup, today)
  const exportData = useExportBackup()

  return (
    <Expander open={reminders.length > 0 || backup !== null}>
      <IonList inset className="backfill">
        {reminders.map((reminder) => (
          <IonItem key={reminder.date} button detail onClick={() => onOpen(reminder.date)}>
            <IonLabel color="primary" className={NO_CAPTURE_CLASS}>{reminderLabel(reminder)}</IonLabel>
          </IonItem>
        ))}
        <Expander open={backup !== null}>
          {backup && (
            <IonItem button detail={false} onClick={exportData}>
              <IonLabel color="primary">{backupReminderLabel(backup)}</IonLabel>
            </IonItem>
          )}
        </Expander>
      </IonList>
    </Expander>
  )
}
