import { type DaySummary, summarizeDates } from '../domain/restorePreview'
import {
  type Attendance,
  type DayRecord,
  isEmptyDay,
  type LearningEntry,
  type Prayer,
  PRAYERS,
  type WornItem,
} from '../domain/types'
import { withWornFollowingShacharit } from '../domain/wornWithShacharit'
import { db } from './db'

async function updateDay(date: string, change: (day: DayRecord) => DayRecord) {
  await db.transaction('rw', db.days, async () => {
    const day = normalizeDay(change((await db.days.get(date)) ?? { date, prayers: {}, torah: false }))

    if (isEmptyDay(day)) {
      await db.days.delete(date)
    } else {
      await db.days.put(day)
    }
  })
}

export function normalizeDay(day: DayRecord): DayRecord {
  const { learning, ...withoutLearning } = withTrimmedNote(withMinyanPlacesOnly(day))

  return learning?.length ? { ...withoutLearning, learning } : withoutLearning
}

function withTrimmedNote({ torahNote, ...day }: DayRecord): DayRecord {
  const trimmed = torahNote?.trim()

  return trimmed ? { ...day, torahNote: trimmed } : day
}

function withMinyanPlacesOnly({ places, ...day }: DayRecord): DayRecord {
  const kept: Partial<Record<Prayer, string>> = {}

  for (const prayer of PRAYERS) {
    const place = places?.[prayer]

    if (place && day.prayers[prayer] === 'minyan') {
      kept[prayer] = place
    }
  }

  return Object.keys(kept).length > 0 ? { ...day, places: kept } : day
}

function withPlace(day: DayRecord, prayer: Prayer, place: string | null): DayRecord {
  const { [prayer]: _previous, ...others } = { ...day.places }

  return { ...day, places: place ? { ...others, [prayer]: place } : others }
}

export async function setPrayer(date: string, prayer: Prayer, attendance: Attendance | null, place?: string) {
  await updateDay(date, (day) => {
    const { [prayer]: _previous, ...prayers } = day.prayers

    const marked = withWornFollowingShacharit(day, {
      ...day,
      prayers: attendance ? { ...prayers, [prayer]: attendance } : prayers,
    })

    return place ? withPlace(marked, prayer, place) : marked
  })
}

export async function setPlace(date: string, prayer: Prayer, place: string | null) {
  await updateDay(date, (day) => withPlace(day, prayer, place))
}

export async function setTorah(date: string, learned: boolean) {
  await updateDay(date, (day) => ({ ...day, torah: learned }))
}

export async function setTorahNote(date: string, note: string) {
  await updateDay(date, (day) => ({ ...day, torahNote: note }))
}

export async function addLearning(date: string, entry: LearningEntry) {
  await updateDay(date, (day) => ({ ...day, torah: true, learning: [...(day.learning ?? []), entry] }))
}

export async function replaceLearning(date: string, index: number, entry: LearningEntry) {
  await updateDay(date, (day) => ({
    ...day,
    learning: day.learning?.map((current, at) => (at === index ? entry : current)),
  }))
}

export async function removeLearning(date: string, index: number) {
  await updateDay(date, (day) => ({ ...day, learning: day.learning?.filter((_entry, at) => at !== index) }))
}

export async function setWorn(date: string, item: WornItem, worn: boolean) {
  await updateDay(date, ({ [item]: _previous, ...day }) => (worn ? { ...day, [item]: true } : day))
}

export function allDays(): Promise<DayRecord[]> {
  return db.days.orderBy('date').toArray()
}

export const storedDaysSummary = async (): Promise<DaySummary> =>
  summarizeDates(await db.days.toCollection().primaryKeys())
