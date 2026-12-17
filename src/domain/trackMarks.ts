import { COMMON_COPY } from '../copy/common'
import { FORMAT_COPY } from '../copy/format'
import { daysInRange } from './logicalDay'
import { prayersForDay, wornItemsForDay } from './prayersForDay'
import { type DateRange, trackingStart } from './totals'
import { type Attendance, type DayRecord, isLearningDay, PRAYERS, type Prayer, type WornItem } from './types'

export type Track = Prayer | 'torah' | WornItem

export type Mark = 'done' | 'alone' | 'shema'

export type TrackMark = Mark | 'missed' | 'pending' | 'none'

const ATTENDANCE_MARKS = { minyan: 'done', alone: 'alone', shema: 'shema' } as const satisfies Record<Attendance, Mark>

const PRAYER_TRACKS: readonly Track[] = PRAYERS

export const isPrayerTrack = (track: Track): track is Prayer => PRAYER_TRACKS.includes(track)

export function markOf(record: DayRecord | undefined, track: Track): Mark | null {
  if (!record) {
    return null
  }

  if (track === 'torah') {
    return isLearningDay(record) ? 'done' : null
  }

  if (!isPrayerTrack(track)) {
    return record[track] ? 'done' : null
  }

  const attendance = record.prayers[track]

  return attendance ? ATTENDANCE_MARKS[attendance] : null
}

function appliesOn(track: Track, date: string): boolean {
  if (track === 'torah') {
    return true
  }

  if (!isPrayerTrack(track)) {
    return wornItemsForDay(date).includes(track)
  }

  return prayersForDay(date).includes(track)
}

export function trackMark(
  byDate: ReadonlyMap<string, DayRecord>,
  track: Track,
  date: string,
  today: string,
  trackedFrom: string | null,
): TrackMark {
  if (trackedFrom === null || date < trackedFrom || !appliesOn(track, date)) {
    return 'none'
  }

  return markOf(byDate.get(date), track) ?? (date >= today ? 'pending' : 'missed')
}

export function trackMarks<T extends Track>(records: DayRecord[], tracks: readonly T[], range: DateRange, today: string) {
  const byDate = new Map(records.map((record) => [record.date, record]))
  const trackedFrom = trackingStart(records)
  const dates = daysInRange(range.from, range.to)

  return tracks.map((track) => ({ track, marks: dates.map((date) => trackMark(byDate, track, date, today, trackedFrom)) }))
}

export function marksLabel(marks: TrackMark[], track: Prayer | 'torah'): string {
  const counted = marks.filter((mark) => mark !== 'none' && mark !== 'pending')

  if (counted.length === 0) {
    return COMMON_COPY.noData
  }

  const doneLabel = track === 'torah' ? FORMAT_COPY.withLearning : COMMON_COPY.attendance.minyan

  return FORMAT_COPY.recentDays(counted.filter((mark) => mark === 'done').length, counted.length, doneLabel)
}
