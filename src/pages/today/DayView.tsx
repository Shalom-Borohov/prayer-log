import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillLeave,
} from '@ionic/react'
import { useEffect } from 'react'
import { PeriodNav } from '../../components/PeriodNav'
import { COMMON_COPY } from '../../copy/common'
import { useAllDays } from '../../data/hooks'
import { LIST_SEPARATOR, gregorianLabel, weekdayName } from '../../domain/format'
import { hebrewDateLabel, holidayNames, weeklyParsha } from '../../domain/hebrewCalendar'
import { addDays } from '../../domain/logicalDay'
import { defaultPlace, knownPlaces } from '../../domain/places'
import { prayersForDay } from '../../domain/prayersForDay'
import { missingPrayers } from '../../domain/reminder'
import { streaks } from '../../domain/streaks'
import { isLearningDay, WORN_AT_PRAYER } from '../../domain/types'
import { usePeriodSwipe } from '../../hooks/usePeriodSwipe'
import { useUndoToast } from '../../hooks/useToast'
import { type Tab, dayParentPath, dayPath } from '../../navigation/paths'
import { BackfillBanner } from './BackfillBanner'
import { TODAY_COPY } from './copy'
import { PrayerRow } from './PrayerRow'
import { TorahRow } from './TorahRow'
import { useMarkMotion } from './useMarkMotion'
import { WeekSummary } from './WeekSummary'
import { WornChecks } from './WornChecks'
import './day.css'
import './large-text.css'
import './mark-motion.css'

const BACK_LABELS: Record<Tab, string> = {
  today: COMMON_COPY.today,
  calendar: COMMON_COPY.calendar,
  stats: COMMON_COPY.learningLog,
}

export function DayView({ date, today, tab }: { date: string; today: string; tab: Tab }) {
  const records = useAllDays()
  const record = records?.find((day) => day.date === date)
  const dayStreaks = records && streaks(records, date, today)
  const places = records && knownPlaces(records)
  const router = useIonRouter()
  const isToday = date === today
  const title = isToday ? COMMON_COPY.today : weekdayName(date)
  const holidays = holidayNames(date)

  const dateLine = [isToday ? weekdayName(date) : null, hebrewDateLabel(date), weeklyParsha(date), gregorianLabel(date)]
    .filter((part) => part !== null)
    .join(LIST_SEPARATOR)

  const openDay = (target: string) => router.push(dayPath(tab, target, today), 'none', 'replace')

  const openBackfillDay = (target: string) => router.push(dayPath('today', target, today))

  const period = {
    onPrevious: () => openDay(addDays(date, -1)),
    onNext: () => openDay(addDays(date, 1)),
    nextDisabled: date >= today,
  }

  const { areaRef, paneRef } = usePeriodSwipe({ ...period, periodKey: date })
  const { offerUndo, dismiss: dismissUndo } = useUndoToast()
  const { played, play, stop } = useMarkMotion<string>()
  const dayCompleted = played === date && missingPrayers(record, date).length === 0

  useEffect(() => () => void dismissUndo(), [date, dismissUndo])
  useIonViewWillLeave(() => void dismissUndo())

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton {...(tab !== 'today' && { defaultHref: dayParentPath(tab) })} text={BACK_LABELS[tab]} />
          </IonButtons>
          <IonTitle className="main-title">{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent ref={areaRef} fullscreen>
        <div className="day-heading">
          <p>{dateLine}</p>
          {holidays.length > 0 && <p className="holidays">{holidays.join(LIST_SEPARATOR)}</p>}
        </div>
        <div ref={paneRef}>
          {records && dayStreaks && places && (
            <>
              {tab === 'today' && isToday && <BackfillBanner records={records} today={today} onOpen={openBackfillDay} />}
              <div className="inset-group" data-day-completed={dayCompleted || undefined}>
                {prayersForDay(date).map((prayer) => (
                  <PrayerRow
                    key={`${date}-${prayer}`}
                    date={date}
                    prayer={prayer}
                    record={record}
                    rememberedPlace={defaultPlace(records, prayer)}
                    knownPlaces={places}
                    streak={prayer === 'musaf' ? null : dayStreaks[prayer].current}
                    offerUndo={offerUndo}
                    dayMotion={{ play: () => play(date), stop }}
                  >
                    {prayer === WORN_AT_PRAYER && <WornChecks date={date} record={record} />}
                  </PrayerRow>
                ))}
              </div>
              <div className="inset-group">
                <TorahRow
                  key={date}
                  date={date}
                  learned={isLearningDay(record)}
                  note={record?.torahNote}
                  entries={record?.learning}
                  records={records}
                  streak={dayStreaks.torah.current}
                  offerUndo={offerUndo}
                />
              </div>
              <WeekSummary records={records} date={date} today={today} />
            </>
          )}
        </div>
      </IonContent>
      <PeriodNav previousLabel={TODAY_COPY.previousDay} nextLabel={TODAY_COPY.nextDay} {...period} />
    </IonPage>
  )
}
