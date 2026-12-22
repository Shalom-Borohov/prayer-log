import { addDays, DAYS_PER_WEEK, daysInRange } from './logicalDay'

const MAX_PACE_WEEKS = 4
const MIN_DAYS_SINCE_START = 14
const MIN_RECENTLY_LOGGED = 4

export function estimatedFinish(firstLoggedDates: string[], total: number, today: string): string | null {
  const lastCounted = firstLoggedDates.includes(today) ? today : addDays(today, -1)
  const firstDate = firstLoggedDates.toSorted()[0]
  const wholeWeeksSinceStart = Math.floor(daysInRange(firstDate, lastCounted).length / DAYS_PER_WEEK)
  const paceDays = Math.min(wholeWeeksSinceStart, MAX_PACE_WEEKS) * DAYS_PER_WEEK
  const paceStart = addDays(lastCounted, 1 - paceDays)
  const recentlyLogged = firstLoggedDates.filter((date) => date >= paceStart).length
  const left = total - firstLoggedDates.length

  if (left === 0 || recentlyLogged < MIN_RECENTLY_LOGGED || firstDate > addDays(today, -MIN_DAYS_SINCE_START)) {
    return null
  }

  return addDays(lastCounted, Math.ceil((left * paceDays) / recentlyLogged))
}
