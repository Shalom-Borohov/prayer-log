import { IonIcon } from '@ionic/react'
import { flame } from 'ionicons/icons'
import { streakLabel } from '../../domain/format'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'

export function StreakBadge({ streak }: { streak: number }) {
  const label = streakLabel(streak)

  if (label === null) {
    return null
  }

  return (
    <span className={`streak ${NO_CAPTURE_CLASS}`} role="img" aria-label={label}>
      <IonIcon icon={flame} aria-hidden="true" />
      {streak}
    </span>
  )
}
