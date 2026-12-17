import { COMMON_COPY } from '../../copy/common'
import type { InsightKind } from '../../domain/insights'
import type { TrendUnit } from '../../domain/trend'

const ALONE_OR_SHEMA = 'ביחידות או ק״ש'

export const STATS_COPY = {
  emptyBody: 'מסמנים תפילה במסך היום, והסיכומים והרצפים יופיעו כאן.',
  thisMonth: 'החודש',
  allTime: 'כל הזמנים',
  trendHeading: {
    day: 'לפי יום',
    week: 'לפי שבוע',
    month: 'לפי חודש',
    quarter: 'לפי רבעון',
    year: 'לפי שנה',
  } satisfies Record<TrendUnit, string>,
  trendOther: ALONE_OR_SHEMA,
  trendBucket: (label: string, minyan: number, other: number, total: number) =>
    `${label}: ${minyan} ${COMMON_COPY.attendance.minyan}, ${other} ${ALONE_OR_SHEMA}, מתוך ${total}`,
  byPrayer: 'לפי תפילה',
  shemaColumn: 'ק״ש',
  notApplicable: '–',
  totalColumn: 'מתוך',
  learningDays: 'ימים עם לימוד',
  wornItems: 'תפילין וטלית',
  streaks: 'רצפים',
  currentStreak: 'נוכחי',
  bestStreak: 'שיא',
  marks: 'סימונים',
  insights: 'בקצרה',
  insightLabels: {
    place: 'מקום',
    prayer: 'תפילה',
    weekday: 'יום',
    learning: 'לימוד',
  } satisfies Record<InsightKind, string>,
  insightWeekdays: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
  everyWeekday: 'כל הימים',
  andMore: (shown: string) => `${shown} ועוד`,
  pages: (count: number) => (count === 1 ? 'דף אחד' : `${count} דפים`),
  chapters: (count: number) => (count === 1 ? 'פרק אחד' : `${count} פרקים`),
  minyanOutOf: (minyan: number, total: number) => `${COMMON_COPY.outOf(minyan, total)} ${COMMON_COPY.attendance.minyan}`,
  spokenPlaceDetail: (minyan: number, total: number) =>
    `${COMMON_COPY.outOf(minyan, total)} תפילות ${COMMON_COPY.attendance.minyan}`,
  insightSentence: (label: string, answer: string, detail: string) => `${label}: ${answer}, ${detail}`,
} as const
