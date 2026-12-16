import { DAYS_PER_WEEK, addDays, daysInRange, monthEnd, monthStart, weekStart } from './logicalDay'
import { prayersForDay, wornItemsForDay } from './prayersForDay'
import { type Attendance, type DayRecord, type DayTally, isLearningDay, type PeriodTotals, type Prayer, type PrayerTally } from './types'

export interface DateRange {
  from: string
  to: string
}

export type StatsPeriod = 'week' | 'month' | 'all'

export function weekRange(today: string): DateRange {
  const from = weekStart(today)

  return { from, to: addDays(from, DAYS_PER_WEEK - 1) }
}

export function monthRange(today: string): DateRange {
  return { from: monthStart(today), to: monthEnd(today) }
}

const emptyTally = (): PrayerTally => ({ minyan: 0, alone: 0, shema: 0, total: 0 })

const emptyDayTally = (): DayTally => ({ days: 0, total: 0 })

function emptyTotals(): PeriodTotals {
  return {
    prayers: emptyTally(),
    perPrayer: { shacharit: emptyTally(), musaf: emptyTally(), mincha: emptyTally(), maariv: emptyTally() },
    torah: emptyDayTally(),
    tefillin: emptyDayTally(),
    tallit: emptyDayTally(),
  }
}

function count(tally: PrayerTally, mark: Attendance | undefined) {
  tally.total += 1
  if (mark) {
    tally[mark] += 1
  }
}

function countDay(tally: DayTally, done: boolean | undefined) {
  tally.total += 1
  if (done) {
    tally.days += 1
  }
}

export function trackingStart(records: DayRecord[]): string | null {
  return records.reduce<string | null>((first, day) => (first === null || day.date < first ? day.date : first), null)
}

export function allTimeRange(records: DayRecord[], today: string): DateRange {
  return { from: trackingStart(records) ?? today, to: today }
}

export function periodRange(period: StatsPeriod, records: DayRecord[], today: string): DateRange {
  if (period === 'week') {
    return weekRange(today)
  }

  return period === 'month' ? monthRange(today) : allTimeRange(records, today)
}

export function countedDays(records: DayRecord[], from: string, to: string, today: string): string[] {
  const start = trackingStart(records)
  if (start === null) {
    return []
  }

  return daysInRange(start > from ? start : from, to < today ? to : today)
}

export function countedPrayers(date: string, record: DayRecord | undefined, today: string): Prayer[] {
  const prayers = prayersForDay(date)

  return date === today ? prayers.filter((prayer) => record?.prayers[prayer]) : prayers
}

export function periodTotals(records: DayRecord[], from: string, to: string, today: string): PeriodTotals {
  const totals = emptyTotals()
  const byDate = new Map(records.map((day) => [day.date, day]))
  for (const date of countedDays(records, from, to, today)) {
    const record = byDate.get(date)
    const countsOnDate = (marked: boolean | undefined) => date !== today || Boolean(marked)
    const learned = isLearningDay(record)
    if (countsOnDate(learned)) {
      countDay(totals.torah, learned)
    }
    for (const item of wornItemsForDay(date).filter((item) => countsOnDate(record?.[item]))) {
      countDay(totals[item], record?.[item])
    }
    for (const prayer of countedPrayers(date, record, today)) {
      count(totals.prayers, record?.prayers[prayer])
      count(totals.perPrayer[prayer], record?.prayers[prayer])
    }
  }

  return totals
}
