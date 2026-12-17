import { useId } from 'react'
import { CountOf } from '../../components/CountOf'
import { COMMON_COPY } from '../../copy/common'
import { gregorianLabel, shortWeekday } from '../../domain/format'
import { addDays, DAYS_PER_WEEK, daysInRange } from '../../domain/logicalDay'
import { periodTotals } from '../../domain/totals'
import { isPrayerTrack, type Track, type TrackMark, trackMarks } from '../../domain/trackMarks'
import type { DayRecord, PeriodTotals } from '../../domain/types'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'
import { TODAY_COPY } from './copy'
import { marksSentence, TRACK_NAMES, WEEK_TRACKS } from './weekMarks'
import './week.css'

function MarkDot({ mark }: { mark: TrackMark }) {
  return <span className={`mark-dot mark-${mark}`} aria-hidden="true" />
}

function trackCount(totals: PeriodTotals, track: Track) {
  if (isPrayerTrack(track)) {
    const tally = totals.perPrayer[track]

    return { done: tally.minyan, total: tally.total }
  }

  const tally = totals[track]

  return { done: tally.days, total: tally.total }
}

function RowCount({ totals, track }: { totals: PeriodTotals; track: Track }) {
  const { done, total } = trackCount(totals, track)

  if (total === 0) {
    return <CountOf done={done} total={total} />
  }

  const spoken = isPrayerTrack(track) ? TODAY_COPY.minyanCount(done, total) : COMMON_COPY.outOf(done, total)

  return (
    <span role="img" aria-label={spoken}>
      {TODAY_COPY.shortCount(done, total)}
    </span>
  )
}

function RowMarks({ marks, dates, track }: { marks: TrackMark[]; dates: string[]; track: Track }) {
  const sentence = marksSentence(marks, dates, track)
  const speech = sentence ? { role: 'img', 'aria-label': sentence } : { 'aria-hidden': true }

  return (
    <span className="week-marks" {...speech}>
      {marks.map((mark, index) => (
        <MarkDot key={dates[index]} mark={mark} />
      ))}
    </span>
  )
}

export function WeekSummary({ records, date, today }: { records: DayRecord[]; date: string; today: string }) {
  const titleId = useId()
  const range = { from: addDays(date, 1 - DAYS_PER_WEEK), to: date }
  const dates = daysInRange(range.from, range.to)
  const title = date === today ? TODAY_COPY.lastDays(DAYS_PER_WEEK) : COMMON_COPY.dateRange(gregorianLabel(range.from), gregorianLabel(range.to))
  const totals = periodTotals(records, range.from, range.to, today)
  const { minyan, alone, shema, total } = totals.prayers
  const withCount = (label: string, count: number | string) => (total === 0 ? label : TODAY_COPY.legendCount(label, count))

  const legend = [
    { mark: 'done', text: withCount(COMMON_COPY.attendance.minyan, COMMON_COPY.outOf(minyan, total)) },
    { mark: 'alone', text: withCount(COMMON_COPY.attendance.alone, alone) },
    { mark: 'shema', text: withCount(COMMON_COPY.attendance.shema, shema) },
    { mark: 'missed', text: withCount(COMMON_COPY.unmarked, total - minyan - alone - shema) },
  ] as const satisfies readonly { mark: TrackMark; text: string }[]

  return (
    <div className={NO_CAPTURE_CLASS}>
      <h2 className="group-label" id={titleId}>
        {title}
      </h2>
      <div className="inset-group week-card">
        <table className="week-table" aria-labelledby={titleId}>
          <thead aria-hidden="true">
            <tr>
              <td />
              <td>
                <span className="week-marks">
                  {dates.map((day) => (
                    <span key={day} className={day === date ? 'is-viewed' : undefined}>
                      {shortWeekday(day)}
                    </span>
                  ))}
                </span>
              </td>
              <td className="week-count">
                <MarkDot mark="done" />
              </td>
            </tr>
          </thead>
          <tbody>
            {trackMarks(records, WEEK_TRACKS, range, today).map(({ track, marks }) => (
              <tr key={track}>
                <th scope="row">{TRACK_NAMES[track]}</th>
                <td>
                  <RowMarks marks={marks} dates={dates} track={track} />
                </td>
                <td className="week-count">
                  <RowCount totals={totals} track={track} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="week-legend" aria-label={TODAY_COPY.legend}>
          {legend.map(({ mark, text }) => (
            <li key={mark}>
              <MarkDot mark={mark} />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
