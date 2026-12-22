import { estimatedFinish } from './estimatedFinish'
import { learningPlace } from './learning'
import { isPlaceInRange, sameTractate } from './learningPlaces'
import { DAYS_PER_WEEK, parseIsoDate } from './logicalDay'
import { prayersForDay } from './prayersForDay'
import { countedDays, countedPrayers, type DateRange, periodTotals } from './totals'
import { placeRange, type TractateId } from './tractates'
import {
  type DayRecord,
  type LearningEntry,
  type LearningKind,
  type PeriodTotals,
  type Prayer,
  PRAYERS,
} from './types'

export const MIN_LEADING_MARKS = 3
export const MIN_DAYS_PER_WEEKDAY = 4

export type InsightKind = 'place' | 'prayer' | 'weekday' | 'learning' | 'tractate'

interface MinyanTally {
  minyan: number
  total: number
}

export interface PlaceInsight extends MinyanTally {
  places: string[]
}

export interface PrayerInsight extends MinyanTally {
  prayers: Prayer[]
}

export interface WeekdayInsight extends MinyanTally {
  weekdays: number[]
}

export interface LearningInsight {
  pages: number
  chapters: number
  tractates: TractateId[]
}

export interface TractateInsight {
  kind: LearningKind
  tractate: TractateId
  learned: number
  total: number
  estimatedFinish: string | null
}

export interface PeriodInsights {
  place: PlaceInsight | null
  prayer: PrayerInsight | null
  weekday: WeekdayInsight | null
  learning: LearningInsight | null
  tractate: TractateInsight | null
}

type CompareTallies = (left: MinyanTally, right: MinyanTally) => number

const byCount: CompareTallies = (left, right) => left.minyan - right.minyan

const byShare: CompareTallies = (left, right) => left.minyan * right.total - right.minyan * left.total

const byCountThenShare: CompareTallies = (left, right) => byCount(left, right) || byShare(left, right)

interface Leaders<Key> {
  keys: Key[]
  best: MinyanTally
}

const hasEnoughMarks = (tally: MinyanTally) => tally.minyan >= MIN_LEADING_MARKS

function leaders<Key>(tallies: [Key, MinyanTally][], compare: CompareTallies): Leaders<Key> | null {
  const best = tallies.reduce<MinyanTally | null>(
    (top, [, tally]) => (top === null || compare(tally, top) > 0 ? tally : top),
    null,
  )
  if (best === null) {
    return null
  }

  return { keys: tallies.filter(([, tally]) => compare(tally, best) === 0).map(([key]) => key), best }
}

function weekdayInsight(dates: string[], byDate: Map<string, DayRecord>, today: string): WeekdayInsight | null {
  const weekdays = Array.from({ length: DAYS_PER_WEEK }, () => ({ days: 0, minyan: 0, total: 0 }))
  for (const date of dates) {
    const weekday = weekdays[parseIsoDate(date).getDay()]
    const record = byDate.get(date)
    const prayers = countedPrayers(date, record, today)
    if (prayers.length === 0) {
      continue
    }
    weekday.days += 1
    weekday.total += prayers.length
    weekday.minyan += prayers.filter((prayer) => record?.prayers[prayer] === 'minyan').length
  }

  if (weekdays.some((weekday) => weekday.days < MIN_DAYS_PER_WEEKDAY)) {
    return null
  }

  const leading = leaders([...weekdays.entries()], byShare)
  if (leading === null) {
    return null
  }

  const tied = leading.keys.map((weekday) => weekdays[weekday])

  const tiedTally = {
    minyan: tied.reduce((sum, weekday) => sum + weekday.minyan, 0),
    total: tied.reduce((sum, weekday) => sum + weekday.total, 0),
  }

  return hasEnoughMarks(tiedTally) ? { weekdays: leading.keys, ...tiedTally } : null
}

function placeInsight(latestFirst: DayRecord[], minyanTotal: number): PlaceInsight | null {
  const counts = new Map<string, number>()
  for (const record of latestFirst) {
    for (const prayer of prayersForDay(record.date).toReversed()) {
      const place = record.places?.[prayer]
      if (place && record.prayers[prayer] === 'minyan') {
        counts.set(place, (counts.get(place) ?? 0) + 1)
      }
    }
  }

  const tallies = [...counts].map(([place, minyan]): [string, MinyanTally] => [place, { minyan, total: minyanTotal }])
  const leading = leaders(tallies, byCount)

  return leading && hasEnoughMarks(leading.best) ? { places: leading.keys, ...leading.best } : null
}

function prayerInsight(totals: PeriodTotals): PrayerInsight | null {
  const tallies = PRAYERS.map((prayer): [Prayer, MinyanTally] => [prayer, totals.perPrayer[prayer]])
  const leading = leaders(tallies, byCountThenShare)

  return leading && hasEnoughMarks(leading.best)
    ? { prayers: leading.keys, minyan: leading.best.minyan, total: leading.best.total }
    : null
}

function learningInsight(latestFirst: DayRecord[]): LearningInsight | null {
  const entries = new Map<string, LearningEntry>()
  for (const entry of latestFirst.flatMap((record) => record.learning?.toReversed() ?? [])) {
    entries.set(`${entry.kind}:${entry.tractate}:${learningPlace(entry)}`, entry)
  }

  if (entries.size === 0) {
    return null
  }

  const perTractate = new Map<TractateId, number>()
  for (const entry of entries.values()) {
    perTractate.set(entry.tractate, (perTractate.get(entry.tractate) ?? 0) + 1)
  }

  const learned = [...entries.values()]

  return {
    pages: learned.filter((entry) => entry.kind === 'gemara').length,
    chapters: learned.filter((entry) => entry.kind === 'mishna').length,
    tractates: [...perTractate].toSorted(([, left], [, right]) => right - left).map(([tractate]) => tractate),
  }
}

function tractateInsight(latestFirst: DayRecord[], today: string): TractateInsight | null {
  const learningDays = latestFirst
    .map(({ date, learning }) => ({ date, entries: (learning ?? []).filter(isPlaceInRange).toReversed() }))
    .filter(({ entries }) => entries.length > 0)

  const latestEntries = learningDays.at(0)?.entries ?? []

  const candidates = latestEntries.map((latest): TractateInsight => {
    const { first, last } = placeRange(latest)
    const total = last - first + 1

    const firstLoggedByPlace = new Map(
      learningDays.flatMap(({ date, entries }) =>
        entries
          .filter((entry) => sameTractate(entry, latest))
          .map((entry): [number, string] => [learningPlace(entry), date]),
      ),
    )

    return {
      kind: latest.kind,
      tractate: latest.tractate,
      learned: firstLoggedByPlace.size,
      total,
      estimatedFinish: estimatedFinish([...firstLoggedByPlace.values()], total, today),
    }
  })

  return candidates.toSorted((left, right) => right.learned - left.learned).at(0) ?? null
}

export function periodInsights(records: DayRecord[], range: DateRange, today: string): PeriodInsights {
  const totals = periodTotals(records, range.from, range.to, today)
  const dates = countedDays(records, range.from, range.to, today)
  const byDate = new Map(records.map((record) => [record.date, record]))
  const latestFirst = dates.toReversed().flatMap((date) => byDate.get(date) ?? [])

  return {
    place: placeInsight(latestFirst, totals.prayers.minyan),
    prayer: prayerInsight(totals),
    weekday: weekdayInsight(dates, byDate, today),
    learning: learningInsight(latestFirst),
    tractate: tractateInsight(latestFirst, today),
  }
}
