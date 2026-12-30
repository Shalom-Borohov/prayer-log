import { IonIcon } from '@ionic/react'
import { chevronBack } from 'ionicons/icons'
import { hasParallels } from '../../../data/parallels/loadParallels'
import { learningLabel } from '../../../domain/learning'
import type { LearningEntry } from '../../../domain/types'
import { NO_CAPTURE_CLASS } from '../../../usage/usageTracking'
import { TODAY_COPY } from '../copy'
import { ParallelsButton } from '../parallels/ParallelsButton'
import './learning.css'

interface LearningRowsProps {
  entries: LearningEntry[] | undefined
  hints: LearningEntry[]
  onEdit: (entry: LearningEntry, index: number) => void
  onHint: (entry: LearningEntry) => void
}

export function LearningRows({ entries, hints, onEdit, onHint }: LearningRowsProps) {
  return (
    <>
      {entries?.map((entry, index) => (
        <div key={`entry-${index}`} className="learning-entry-row">
          <button
            type="button"
            className={`learning-row learning-entry ${NO_CAPTURE_CLASS}`}
            onClick={() => onEdit(entry, index)}
          >
            <span className="learning-text">{learningLabel(entry)}</span>
            <IonIcon icon={chevronBack} className="learning-chevron" aria-hidden="true" />
          </button>
          {hasParallels(entry) && <ParallelsButton entry={entry} />}
        </div>
      ))}
      {hints.map((hint, index) => (
        <button
          key={`hint-${index}`}
          type="button"
          className={`learning-row learning-hint ${NO_CAPTURE_CLASS}`}
          aria-label={TODAY_COPY.learningHint(learningLabel(hint))}
          onClick={() => onHint(hint)}
        >
          <span className="round-check" aria-hidden="true" />
          <span className="learning-text">{learningLabel(hint)}</span>
        </button>
      ))}
    </>
  )
}
