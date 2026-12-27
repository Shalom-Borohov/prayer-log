import { IonIcon } from '@ionic/react'
import { book, bookOutline, people, peopleOutline, person, personOutline } from 'ionicons/icons'
import type { ReactNode } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { restorePrayer, setPrayer } from '../../data/repo'
import { attendancesFor } from '../../domain/prayersForDay'
import { ATTENDANCES, type Attendance, type DayRecord, type Prayer } from '../../domain/types'
import { useSave } from '../../hooks/useSave'
import type { OfferUndo } from '../../hooks/useToast'
import { TODAY_COPY } from './copy'
import { PlaceButton } from './PlaceButton'
import { StreakBadge } from './StreakBadge'
import { useMarkMotion } from './useMarkMotion'
import { usePlacePicker } from './usePlacePicker'

const ATTENDANCE_ICONS = {
  minyan: { idle: peopleOutline, picked: people },
  alone: { idle: personOutline, picked: person },
  shema: { idle: bookOutline, picked: book },
} as const satisfies Record<Attendance, { idle: string; picked: string }>

interface PrayerRowProps {
  date: string
  prayer: Prayer
  record: DayRecord | undefined
  rememberedPlace: string | undefined
  knownPlaces: string[]
  streak: number | null
  offerUndo: OfferUndo
  dayMotion: { play: () => void; stop: () => void }
  children?: ReactNode
}

export function PrayerRow({
  date,
  prayer,
  record,
  rememberedPlace,
  knownPlaces,
  streak,
  offerUndo,
  dayMotion,
  children,
}: PrayerRowProps) {
  const label = COMMON_COPY.prayers[prayer]
  const attendance = record?.prayers[prayer]
  const place = record?.places?.[prayer]
  const offered = attendancesFor(prayer)
  const pickPlace = usePlacePicker(date, prayer, knownPlaces)
  const save = useSave()
  const { played, play, stop } = useMarkMotion<Attendance>()
  const popped = played === attendance ? played : undefined

  async function mark(option: Attendance) {
    stop()
    dayMotion.stop()

    if (attendance === option) {
      const cleared = await save(setPrayer(date, prayer, null))

      if (cleared && record) {
        offerUndo(TODAY_COPY.prayerCleared(label), () => {
          dayMotion.stop()
          void save(restorePrayer(record, prayer))
        })
      }

      return
    }

    const saved = await save(setPrayer(date, prayer, option, rememberedPlace))

    if (!saved) {
      return
    }

    play(option)

    if (!attendance) {
      dayMotion.play()
    }

    if (option === 'minyan' && !rememberedPlace) {
      pickPlace()
    }
  }

  return (
    <section className="day-row prayer-row" role="group" aria-label={label}>
      <div className="prayer-name">
        <div className="day-row-heading">
          <h2>{label}</h2>
          {streak !== null && <StreakBadge streak={streak} popped={popped === 'minyan'} />}
        </div>
        {attendance === 'minyan' && place && (
          <PlaceButton prayer={prayer} place={place} onClick={() => pickPlace(place)} />
        )}
      </div>
      <div className="attendance">
        {ATTENDANCES.map((option) => {
          if (!offered.includes(option)) {
            return <span key={option} aria-hidden="true" />
          }

          const picked = attendance === option

          return (
            <button
              key={option}
              type="button"
              className={`attendance-${option}`}
              aria-pressed={picked}
              data-popped={popped === option || undefined}
              onClick={() => mark(option)}
            >
              <IonIcon icon={ATTENDANCE_ICONS[option][picked ? 'picked' : 'idle']} aria-hidden="true" />
              <span>{COMMON_COPY.attendance[option]}</span>
            </button>
          )
        })}
      </div>
      {children}
    </section>
  )
}
