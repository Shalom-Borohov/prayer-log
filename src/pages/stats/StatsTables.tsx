import { IonItem } from '@ionic/react'
import { useId } from 'react'
import { CountOf } from '../../components/CountOf'
import { MarkBars } from '../../components/MarkBars'
import { COMMON_COPY } from '../../copy/common'
import { hasLearningLog } from '../../domain/learningLog'
import { isShemaPrayer } from '../../domain/prayersForDay'
import { streaks } from '../../domain/streaks'
import { marksLabel, trackMarks } from '../../domain/trackMarks'
import type { DateRange } from '../../domain/totals'
import { periodTotals } from '../../domain/totals'
import { DAILY_PRAYERS, type DayRecord, PRAYERS, type StreakKey, WORN_ITEMS } from '../../domain/types'
import { LEARNING_LOG_PATH } from '../../navigation/paths'
import { STATS_COPY } from './copy'

const STREAK_KEYS: StreakKey[] = [...DAILY_PRAYERS, 'torah']

interface PeriodProps {
  records: DayRecord[]
  range: DateRange
  today: string
}

export function PeriodTable({ records, range, today }: PeriodProps) {
  const headingId = useId()
  const torahHeadingId = `${headingId}-torah`
  const wornHeadingId = `${headingId}-worn`
  const totals = periodTotals(records, range.from, range.to, today)
  const countedPrayers = PRAYERS.filter((prayer) => totals.perPrayer[prayer].total > 0)

  return (
    <>
      <h3 className="group-label" id={headingId}>
        {STATS_COPY.byPrayer}
      </h3>
      {countedPrayers.length === 0 ? (
        <p className="inset-group period-empty">{COMMON_COPY.noData}</p>
      ) : (
        <table className="ruled-table stats-table" aria-labelledby={headingId}>
          <thead>
            <tr>
              <td />
              <th scope="col">{COMMON_COPY.attendance.minyan}</th>
              <th scope="col">{COMMON_COPY.attendance.alone}</th>
              <th scope="col">{STATS_COPY.shemaColumn}</th>
              <th scope="col">{STATS_COPY.totalColumn}</th>
            </tr>
          </thead>
          <tbody>
            {countedPrayers.map((prayer) => (
              <tr key={prayer}>
                <th scope="row">{COMMON_COPY.tracks[prayer]}</th>
                <td>{totals.perPrayer[prayer].minyan}</td>
                <td>{totals.perPrayer[prayer].alone}</td>
                <td>{isShemaPrayer(prayer) ? totals.perPrayer[prayer].shema : STATS_COPY.notApplicable}</td>
                <td>{totals.perPrayer[prayer].total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h3 className="group-label" id={torahHeadingId}>
        {COMMON_COPY.torah}
      </h3>
      <table className="ruled-table" aria-labelledby={torahHeadingId}>
        <tbody>
          <tr>
            <th scope="row">{STATS_COPY.learningDays}</th>
            <td>
              <CountOf done={totals.torah.days} total={totals.torah.total} />
            </td>
          </tr>
          {hasLearningLog(records, today) && (
            <tr>
              <td className="learning-log-entrance" colSpan={2}>
                <IonItem button detail lines="none" routerLink={LEARNING_LOG_PATH}>
                  {COMMON_COPY.learningLog}
                </IonItem>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <h3 className="group-label" id={wornHeadingId}>
        {STATS_COPY.wornItems}
      </h3>
      <table className="ruled-table" aria-labelledby={wornHeadingId}>
        <tbody>
          {WORN_ITEMS.map((item) => (
            <tr key={item}>
              <th scope="row">{COMMON_COPY.worn[item]}</th>
              <td>
                <CountOf done={totals[item].days} total={totals[item].total} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export function StreakTable({ records, today }: { records: DayRecord[]; today: string }) {
  const headingId = useId()
  const byKey = streaks(records, today)

  return (
    <>
      <h3 className="group-label" id={headingId}>
        {STATS_COPY.streaks}
      </h3>
      <table className="ruled-table stats-table" aria-labelledby={headingId}>
        <thead>
          <tr>
            <td />
            <th scope="col">{STATS_COPY.currentStreak}</th>
            <th scope="col">{STATS_COPY.bestStreak}</th>
          </tr>
        </thead>
        <tbody>
          {STREAK_KEYS.map((key) => (
            <tr key={key}>
              <th scope="row">{COMMON_COPY.tracks[key]}</th>
              <td>{byKey[key].current}</td>
              <td>{byKey[key].best}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export function PeriodMarks({ records, range, today }: PeriodProps) {
  const shown = { from: range.from, to: range.to < today ? range.to : today }

  return (
    <>
      <h3 className="group-label">{STATS_COPY.marks}</h3>
      <div className="inset-group">
        {trackMarks(records, STREAK_KEYS, shown, today).map(({ track, marks }) => (
          <div key={track} className="marks-row">
            <span>{COMMON_COPY.tracks[track]}</span>
            <MarkBars bars={marks.map((mark) => ({ track, mark }))} label={marksLabel(marks, track)} />
          </div>
        ))}
      </div>
    </>
  )
}
