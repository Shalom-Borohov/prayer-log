import { useState } from 'react'
import { learningPlaceLabel } from '../../../domain/learning'
import type { GemaraEntry } from '../../../domain/parallels'
import { NO_CAPTURE_CLASS } from '../../../usage/usageTracking'
import { PARALLELS_COPY } from './copy'
import { ParallelsSheet } from './ParallelsSheet'
import './parallels.css'

export function ParallelsButton({ entry }: { entry: GemaraEntry }) {
  const [openedEntry, setOpenedEntry] = useState<GemaraEntry | null>(null)

  return (
    <>
      <button
        type="button"
        className={`parallels-button ${NO_CAPTURE_CLASS}`}
        aria-label={PARALLELS_COPY.openFor(learningPlaceLabel(entry))}
        onClick={() => setOpenedEntry(entry)}
      >
        {PARALLELS_COPY.parallels}
      </button>
      {openedEntry && <ParallelsSheet entry={openedEntry} onDismissed={() => setOpenedEntry(null)} />}
    </>
  )
}
