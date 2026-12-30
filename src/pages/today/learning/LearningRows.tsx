import { IonIcon } from '@ionic/react'
import { checkmark, chevronBack } from 'ionicons/icons'
import { hasParallels } from '../../../data/parallels/loadParallels'
import { learningLabel } from '../../../domain/learning'
import { type LearningRow, samePlace } from '../../../domain/learningPlaces'
import type { LearningEntry } from '../../../domain/types'
import { NO_CAPTURE_CLASS } from '../../../usage/usageTracking'
import { TODAY_COPY } from '../copy'
import { ParallelsButton } from '../parallels/ParallelsButton'
import { isRepeatTap, type OneTapLog } from './oneTapLog'
import './learning.css'

interface LearningRowsProps {
  rows: LearningRow[]
  justLogged: OneTapLog | undefined
  onEdit: (entry: LearningEntry, index: number) => void
  onHint: (entry: LearningEntry) => void
}

export function LearningRows({ rows, justLogged, onEdit, onHint }: LearningRowsProps) {
  return rows.map(({ entry, index }, position) => {
    const label = learningLabel(entry)
    const isHint = index === null
    const oneTapLog = justLogged && samePlace(justLogged.entry, entry) ? justLogged : undefined

    return (
      <div
        key={position}
        className="learning-entry-row"
        onClickCapture={(event) => oneTapLog && isRepeatTap(oneTapLog) && event.stopPropagation()}
      >
        <button
          type="button"
          className={`learning-row ${isHint ? 'learning-hint' : 'learning-entry'} ${NO_CAPTURE_CLASS}`}
          aria-label={isHint ? TODAY_COPY.learningHint(label) : undefined}
          data-popped={(!isHint && oneTapLog !== undefined) || undefined}
          onClick={() => (isHint ? onHint(entry) : onEdit(entry, index))}
        >
          <span className="round-check" aria-hidden="true">
            {!isHint && <IonIcon icon={checkmark} />}
          </span>
          <span className="learning-text">{label}</span>
          {!isHint && <IonIcon icon={chevronBack} className="learning-chevron" aria-hidden="true" />}
        </button>
        {!isHint && hasParallels(entry) && <ParallelsButton entry={entry} />}
      </div>
    )
  })
}
