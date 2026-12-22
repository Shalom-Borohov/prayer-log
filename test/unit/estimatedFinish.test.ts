import { describe, expect, it } from 'vitest'
import { estimatedFinish } from '../../src/domain/estimatedFinish'
import { daysInRange } from '../../src/domain/logicalDay'

const TODAY = '2026-10-28'
const SHABBAT_TOTAL = 156

describe('estimatedFinish', () => {
  it('takes the pace from the whole weeks since the first entry, when there are fewer than 4', () => {
    const logged = daysInRange('2026-10-14', '2026-10-18')

    expect(estimatedFinish(logged, SHABBAT_TOTAL, TODAY)).toBe('2027-12-24')
  })

  it('needs 14 days since the first entry', () => {
    const recent = ['2026-10-20', '2026-10-21', '2026-10-22']

    expect(estimatedFinish(['2026-10-15', ...recent], SHABBAT_TOTAL, TODAY)).toBeNull()
    expect(estimatedFinish(['2026-10-14', ...recent], SHABBAT_TOTAL, TODAY)).not.toBeNull()
  })

  it('needs 4 logged in the last 28 days', () => {
    const old = daysInRange('2026-08-01', '2026-08-10')
    const recent = ['2026-10-20', '2026-10-21', '2026-10-22']

    expect(estimatedFinish([...old, ...recent], SHABBAT_TOTAL, TODAY)).toBeNull()
    expect(estimatedFinish([...old, ...recent, '2026-10-23'], SHABBAT_TOTAL, TODAY)).not.toBeNull()
  })

  it('counts from the first of the 28 days that end yesterday, and not the day before it', () => {
    const recent = ['2026-10-20', '2026-10-21', '2026-10-22']

    expect(estimatedFinish(['2026-08-01', '2026-09-30', ...recent], SHABBAT_TOTAL, TODAY)).not.toBeNull()
    expect(estimatedFinish(['2026-08-01', '2026-09-29', ...recent], SHABBAT_TOTAL, TODAY)).toBeNull()
  })

  it('keeps the same date before and after today is logged, at one דף a day', () => {
    const untilYesterday = daysInRange('2026-09-01', '2026-10-27')

    expect(estimatedFinish(untilYesterday, SHABBAT_TOTAL, TODAY)).toBe('2027-02-03')
    expect(estimatedFinish([...untilYesterday, TODAY], SHABBAT_TOTAL, TODAY)).toBe('2027-02-03')
  })

  it('moves by less than a week between one שבת and the next, at 2 דפים every שבת', () => {
    const shabbatot = ['2026-09-19', '2026-09-26', '2026-10-03', '2026-10-10', '2026-10-17', '2026-10-24']
    const logged = shabbatot.flatMap((date) => [date, date])
    const finishes = daysInRange('2026-10-24', '2026-10-30').map((today) => estimatedFinish(logged, 20, today))

    expect(finishes).toEqual([
      '2026-11-21',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ])
  })

  it('stays on one month at 2 דפים every שבת, also in the first weeks of a מסכת', () => {
    const logged = ['2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'].flatMap((date) => [date, date])

    const finishMonths = daysInRange('2026-10-24', '2026-10-31').map((today) => {
      const loggedByToday = logged.filter((date) => date <= today)

      return estimatedFinish(loggedByToday, SHABBAT_TOTAL, today)?.slice(0, '2028-04'.length)
    })

    expect(new Set(finishMonths)).toEqual(new Set(['2028-04']))
  })

  it('has none once the whole מסכת is logged', () => {
    const logged = daysInRange('2026-10-10', '2026-10-17')

    expect(estimatedFinish(logged, logged.length, TODAY)).toBeNull()
  })

  it('takes the dates in any order, and rounds up to a whole day', () => {
    const logged = ['2026-10-20', '2026-10-05', '2026-08-01', '2026-10-21', '2026-10-22', '2026-10-23']

    expect(estimatedFinish(logged, 7, TODAY)).toBe('2026-11-02')
  })
})
