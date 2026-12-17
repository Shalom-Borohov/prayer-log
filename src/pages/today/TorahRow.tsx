import { IonIcon, IonInput } from '@ionic/react'
import { add, checkmark } from 'ionicons/icons'
import { useState } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { insertLearning, setTorah, setTorahNote } from '../../data/repo'
import { learningHints, startingEntry } from '../../domain/learningPlaces'
import type { DayRecord, LearningEntry } from '../../domain/types'
import { useSave } from '../../hooks/useSave'
import { type OfferUndo, useToast } from '../../hooks/useToast'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'
import { TODAY_COPY } from './copy'
import { LearningRows } from './learning/LearningRows'
import { type LearningTarget, LearningSheet } from './learning/LearningSheet'
import { StreakBadge } from './StreakBadge'

interface TorahRowProps {
  date: string
  learned: boolean
  note: string | undefined
  entries: LearningEntry[] | undefined
  records: DayRecord[]
  streak: number
  offerUndo: OfferUndo
}

interface SheetState {
  target: LearningTarget | null
  open: boolean
}

export function TorahRow({ date, learned, note, entries, records, streak, offerUndo }: TorahRowProps) {
  const save = useSave()
  const { toast } = useToast()
  const hasEntries = Boolean(entries?.length)
  const [typed, setTyped] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetState>({ target: null, open: false })

  function saveTyped(value: string) {
    setTyped(value)
    void save(setTorahNote(date, value))
  }

  const openSheet = (entry: LearningEntry, index: number | null) => setSheet({ target: { entry, index }, open: true })

  return (
    <section className="day-row" role="group" aria-label={COMMON_COPY.torah}>
      <div className="day-row-top">
        <button
          type="button"
          role="checkbox"
          className="check-button torah-check"
          aria-checked={learned}
          aria-disabled={hasEntries}
          aria-label={COMMON_COPY.learnedTorah}
          onClick={() => (hasEntries ? toast(TODAY_COPY.learningKeepsTick) : save(setTorah(date, !learned)))}
        >
          <span className="round-check">{learned && <IonIcon icon={checkmark} aria-hidden="true" />}</span>
        </button>
        <div className="day-row-heading">
          <h2>{COMMON_COPY.learnedTorah}</h2>
          <StreakBadge streak={streak} />
        </div>
        <button
          type="button"
          className="add-learning"
          aria-label={TODAY_COPY.addLearning}
          onClick={() => openSheet(startingEntry(records, date), null)}
        >
          <IonIcon icon={add} aria-hidden="true" />
        </button>
      </div>
      <LearningRows
        entries={entries}
        hints={learningHints(records, date)}
        onEdit={openSheet}
        onHint={(entry) => openSheet(entry, null)}
      />
      <IonInput
        className={`torah-note ${NO_CAPTURE_CLASS}`}
        aria-label={TODAY_COPY.torahNote}
        placeholder={TODAY_COPY.torahNotePlaceholder}
        enterkeyhint="done"
        value={typed ?? note}
        onIonInput={(event) => typeof event.detail.value === 'string' && saveTyped(event.detail.value)}
        onIonBlur={() => setTyped(null)}
      />
      <LearningSheet
        date={date}
        records={records}
        target={sheet.target}
        isOpen={sheet.open}
        onClose={() => setSheet((current) => ({ ...current, open: false }))}
        onDismissed={() => setSheet({ target: null, open: false })}
        onDeleted={(entry, index) =>
          offerUndo(TODAY_COPY.learningDeleted, () => void save(insertLearning(date, index, entry)))
        }
      />
    </section>
  )
}
