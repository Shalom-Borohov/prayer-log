import type { ReactNode } from 'react'
import { Shelf } from '../../components/Shelf'
import { COMMON_COPY } from '../../copy/common'
import { restorePrayer, setPrayer } from '../../data/repo'
import { streakLabel } from '../../domain/format'
import { attendancesFor } from '../../domain/prayersForDay'
import { type SlotState, shelfLabel } from '../../domain/shelf'
import type { Attendance, DayRecord, Prayer } from '../../domain/types'
import { useSave } from '../../hooks/useSave'
import type { OfferUndo } from '../../hooks/useToast'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'
import { TODAY_COPY } from './copy'
import { PlaceButton } from './PlaceButton'
import { usePlacePicker } from './usePlacePicker'

interface PrayerRowProps {
  date: string
  prayer: Prayer
  record: DayRecord | undefined
  rememberedPlace: string | undefined
  knownPlaces: string[]
  streak: number | null
  slots: SlotState[] | null
  offerUndo: OfferUndo
  children?: ReactNode
}

export function PrayerRow({
  date,
  prayer,
  record,
  rememberedPlace,
  knownPlaces,
  streak,
  slots,
  offerUndo,
  children,
}: PrayerRowProps) {
  const label = COMMON_COPY.prayers[prayer]
  const attendance = record?.prayers[prayer]
  const place = record?.places?.[prayer]
  const pickPlace = usePlacePicker(date, prayer, knownPlaces)
  const save = useSave()

  async function mark(option: Attendance) {
    if (attendance === option) {
      const cleared = await save(setPrayer(date, prayer, null))

      if (cleared && record) {
        offerUndo(TODAY_COPY.prayerCleared(label), () => void save(restorePrayer(record, prayer)))
      }

      return
    }

    const saved = await save(setPrayer(date, prayer, option, rememberedPlace))

    if (saved && option === 'minyan' && !rememberedPlace) {
      pickPlace()
    }
  }

  return (
    <section className={`day-row hue-${prayer}`} role="group" aria-label={label}>
      <div className="day-row-top">
        <div className="day-row-title">
          <div className="day-row-name">
            <h2>{label}</h2>
            {attendance === 'minyan' && place && (
              <PlaceButton prayer={prayer} place={place} onClick={() => pickPlace(place)} />
            )}
          </div>
          {streak !== null && <p className={NO_CAPTURE_CLASS}>{streakLabel(streak)}</p>}
        </div>
        {slots && <Shelf slots={slots} label={shelfLabel(slots, prayer)} stamp />}
      </div>
      <div className="attendance">
        {attendancesFor(prayer).map((option) => (
          <button
            key={option}
            type="button"
            className={`attendance-${option}`}
            aria-pressed={attendance === option}
            onClick={() => mark(option)}
          >
            {COMMON_COPY.attendance[option]}
          </button>
        ))}
      </div>
      {children}
    </section>
  )
}
