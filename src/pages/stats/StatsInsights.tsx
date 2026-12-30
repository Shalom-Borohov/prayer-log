import { useId } from 'react'
import { COMMON_COPY } from '../../copy/common'
import { TRACTATE_NAMES } from '../../copy/learning'
import { monthTitle } from '../../domain/format'
import { type InsightKind, type PeriodInsights, periodInsights } from '../../domain/insights'
import { DAYS_PER_WEEK } from '../../domain/logicalDay'
import type { DateRange, StatsPeriod } from '../../domain/totals'
import type { DayRecord } from '../../domain/types'
import { NO_CAPTURE_CLASS } from '../../usage/usageTracking'
import { STATS_COPY } from './copy'

const INSIGHTS_BY_PERIOD: Record<StatsPeriod, InsightKind[]> = {
  week: ['place', 'learning'],
  month: ['place', 'prayer', 'learning'],
  all: ['place', 'prayer', 'weekday', 'tractate'],
}

const MAX_NAMES_SHOWN = 2

const NAME_SEPARATOR = ', '

const joinNames = (names: string[]) => names.join(NAME_SEPARATOR)

const shortList = (names: string[]) =>
  names.length > MAX_NAMES_SHOWN ? STATS_COPY.andMore(joinNames(names.slice(0, MAX_NAMES_SHOWN))) : joinNames(names)

interface InsightLine {
  kind: InsightKind
  answer: string
  detail: string
  estimate?: string
  spokenAnswer: string
  spokenDetail: string
}

function insightLine(kind: InsightKind, insights: PeriodInsights): InsightLine | null {
  switch (kind) {
    case 'place': {
      const { place } = insights
      if (!place) {
        return null
      }

      return {
        kind,
        answer: shortList(place.places),
        detail: STATS_COPY.minyanOutOf(place.minyan, place.total),
        spokenAnswer: joinNames(place.places),
        spokenDetail: STATS_COPY.spokenPlaceDetail(place.minyan, place.total),
      }
    }
    case 'prayer': {
      const { prayer } = insights
      if (!prayer) {
        return null
      }

      const names = joinNames(prayer.prayers.map((name) => COMMON_COPY.prayers[name]))

      return {
        kind,
        answer: names,
        detail: COMMON_COPY.outOf(prayer.minyan, prayer.total),
        spokenAnswer: names,
        spokenDetail: STATS_COPY.minyanOutOf(prayer.minyan, prayer.total),
      }
    }
    case 'weekday': {
      const { weekday } = insights
      if (!weekday) {
        return null
      }

      const names = weekday.weekdays.map((index) => STATS_COPY.insightWeekdays[index])
      const isEveryWeekday = names.length === DAYS_PER_WEEK

      return {
        kind,
        answer: isEveryWeekday ? STATS_COPY.everyWeekday : shortList(names),
        detail: COMMON_COPY.outOf(weekday.minyan, weekday.total),
        spokenAnswer: isEveryWeekday ? STATS_COPY.everyWeekday : joinNames(names),
        spokenDetail: STATS_COPY.minyanOutOf(weekday.minyan, weekday.total),
      }
    }
    case 'learning': {
      const { learning } = insights
      if (!learning) {
        return null
      }

      const amounts = [
        learning.pages > 0 ? STATS_COPY.pages(learning.pages) : null,
        learning.chapters > 0 ? STATS_COPY.chapters(learning.chapters) : null,
      ].filter((amount) => amount !== null)

      const tractates = learning.tractates.map((tractate) => TRACTATE_NAMES[tractate])
      const answer = joinNames(amounts)

      return { kind, answer, detail: shortList(tractates), spokenAnswer: answer, spokenDetail: joinNames(tractates) }
    }
    case 'tractate': {
      const { tractate } = insights
      if (!tractate) {
        return null
      }

      const answer = TRACTATE_NAMES[tractate.tractate]
      const detail = STATS_COPY.tractateProgress[tractate.kind](tractate.learned, tractate.total)
      if (tractate.estimatedFinish === null) {
        return { kind, answer, detail, spokenAnswer: answer, spokenDetail: detail }
      }

      const estimate = STATS_COPY.estimatedFinish(monthTitle(tractate.estimatedFinish))

      return { kind, answer, detail, estimate, spokenAnswer: answer, spokenDetail: joinNames([detail, estimate]) }
    }
  }
}

interface StatsInsightsProps {
  records: DayRecord[]
  range: DateRange
  period: StatsPeriod
  today: string
}

export function StatsInsights({ records, range, period, today }: StatsInsightsProps) {
  const headingId = useId()
  const insights = periodInsights(records, range, today)

  const lines = INSIGHTS_BY_PERIOD[period]
    .map((kind) => insightLine(kind, insights))
    .filter((line) => line !== null)

  if (lines.length === 0) {
    return null
  }

  return (
    <>
      <h3 className="visually-hidden" id={headingId}>
        {STATS_COPY.insights}
      </h3>
      <ul className={`inset-group facts ${NO_CAPTURE_CLASS}`} aria-labelledby={headingId}>
        {lines.map(({ kind, answer, detail, estimate, spokenAnswer, spokenDetail }) => (
          <li key={kind}>
            <div
              className="fact"
              role="img"
              aria-label={STATS_COPY.insightSentence(STATS_COPY.insightLabels[kind], spokenAnswer, spokenDetail)}
            >
              <span className="fact-label">{STATS_COPY.insightLabels[kind]}</span>
              <span className="fact-body">
                <b className="fact-answer">{answer}</b>
                <span className="fact-detail">{detail}</span>
                {estimate && <span className="fact-estimate">{estimate}</span>}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
