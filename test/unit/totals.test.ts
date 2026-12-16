import { describe, expect, it } from 'vitest'
import { allTimeRange, countedDays, monthRange, periodTotals, weekRange } from '../../src/domain/totals'
import { allMinyan, day, days, tally } from '../helpers/days'

describe('periodTotals', () => {
  it('is all zeros with no records', () => {
    expect(periodTotals([], '2026-10-25', '2026-10-31', '2026-10-28')).toEqual({
      prayers: tally(0, 0, 0),
      perPrayer: { shacharit: tally(0, 0, 0), musaf: tally(0, 0, 0), mincha: tally(0, 0, 0), maariv: tally(0, 0, 0) },
      torah: { days: 0, total: 0 },
      tefillin: { days: 0, total: 0 },
      tallit: { days: 0, total: 0 },
    })
  })

  it('counts a partial week from the first record through today', () => {
    const records = [
      day('2026-10-28', { prayers: { mincha: 'minyan' }, torah: true }),
      day('2026-10-26', { prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'minyan' }, torah: true }),
      day('2026-10-27', { prayers: { shacharit: 'alone' } }),
    ]

    expect(periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-28')).toEqual({
      prayers: tally(3, 2, 7),
      perPrayer: { shacharit: tally(1, 1, 2), musaf: tally(0, 0, 0), mincha: tally(1, 1, 3), maariv: tally(1, 0, 2) },
      torah: { days: 2, total: 3 },
      tefillin: { days: 0, total: 2 },
      tallit: { days: 0, total: 2 },
    })
  })

  it('counts days without a record after the first record as applicable but unmarked', () => {
    const records = [day('2026-10-20', { prayers: allMinyan })]

    const totals = periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-28')

    expect(totals.prayers).toEqual(tally(0, 0, 9))
    expect(totals.torah).toEqual({ days: 0, total: 3 })
  })

  it('counts today only what is marked', () => {
    const records = [
      day('2026-10-27', { prayers: allMinyan }),
      day('2026-10-28', { prayers: { shacharit: 'alone' }, tefillin: true }),
    ]

    const totals = periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-28')

    expect(totals.prayers).toEqual(tally(3, 1, 4))
    expect(totals.perPrayer.mincha).toEqual(tally(1, 0, 1))
    expect(totals.torah).toEqual({ days: 0, total: 1 })
    expect(totals.tefillin).toEqual({ days: 1, total: 2 })
    expect(totals.tallit).toEqual({ days: 0, total: 1 })
  })

  it('counts an entry-only day as a day of learning', () => {
    const records = [day('2026-10-27', { learning: [{ kind: 'gemara', tractate: 'berakhot', daf: 2 }] })]

    expect(periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-28').torah).toEqual({ days: 1, total: 1 })
  })

  it('adds מוסף only on days that have it', () => {
    const records = [day('2026-10-30', { prayers: allMinyan }), day('2026-10-31', { prayers: { ...allMinyan, musaf: 'minyan' } })]

    const totals = periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-31')

    expect(totals.prayers).toEqual(tally(7, 0, 7))
    expect(totals.perPrayer.musaf).toEqual(tally(1, 0, 1))
  })

  it('counts every שבת, חול המועד and ראש חודש day in a month for מוסף', () => {
    const records = days('2026-10-01', '2026-10-28', { prayers: allMinyan })

    const totals = periodTotals(records, '2026-10-01', '2026-10-31', '2026-10-28')

    expect(totals.perPrayer.musaf).toEqual(tally(0, 0, 8))
    expect(totals.prayers).toEqual(tally(84, 0, 92))
  })

  it('counts ק״ש בלבד apart from במניין and ביחידות', () => {
    const records = [
      day('2026-10-26', { prayers: { shacharit: 'shema', maariv: 'shema' } }),
      day('2026-10-27', { prayers: { shacharit: 'minyan' } }),
    ]

    const totals = periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-28')

    expect(totals.prayers).toEqual(tally(1, 0, 6, 2))
    expect(totals.perPrayer.shacharit).toEqual(tally(1, 0, 2, 1))
    expect(totals.perPrayer.maariv).toEqual(tally(0, 0, 2, 1))
  })

  it('counts טלית every day and תפילין only on days they are worn', () => {
    const records = [
      ...days('2026-10-25', '2026-10-29', { tefillin: true, tallit: true }),
      day('2026-10-30', { tallit: true }),
      day('2026-10-31', { tallit: true }),
    ]

    const totals = periodTotals(records, '2026-10-25', '2026-10-31', '2026-10-31')

    expect(totals.tefillin).toEqual({ days: 5, total: 6 })
    expect(totals.tallit).toEqual({ days: 7, total: 7 })
  })

  it('leaves חול המועד and the חג out of the תפילין count', () => {
    const records = days('2026-09-27', '2026-10-06', { tallit: true })

    expect(periodTotals(records, '2026-09-27', '2026-10-03', '2026-10-06').tefillin).toEqual({ days: 0, total: 0 })
    expect(periodTotals(records, '2026-09-27', '2026-10-03', '2026-10-06').tallit).toEqual({ days: 7, total: 7 })
    expect(periodTotals(records, '2026-10-04', '2026-10-10', '2026-10-06').tefillin).toEqual({ days: 0, total: 2 })
  })

  it('is all zeros for a period before the first record or after today', () => {
    const records = [day('2026-10-20', { prayers: allMinyan, torah: true })]

    expect(periodTotals(records, '2026-10-11', '2026-10-17', '2026-10-28').torah).toEqual({ days: 0, total: 0 })
    expect(periodTotals(records, '2026-11-01', '2026-11-07', '2026-10-28').prayers).toEqual(tally(0, 0, 0))
  })
})

describe('weekRange', () => {
  it('is Sunday through Saturday', () => {
    expect(weekRange('2026-10-28')).toEqual({ from: '2026-10-25', to: '2026-10-31' })
    expect(weekRange('2026-11-01')).toEqual({ from: '2026-11-01', to: '2026-11-07' })
  })
})

describe('monthRange', () => {
  it('is the Gregorian month', () => {
    expect(monthRange('2026-10-28')).toEqual({ from: '2026-10-01', to: '2026-10-31' })
  })
})

describe('allTimeRange', () => {
  it('runs from the first record through today', () => {
    const records = [day('2026-10-20'), day('2026-09-14'), day('2026-10-27')]

    expect(allTimeRange(records, '2026-10-28')).toEqual({ from: '2026-09-14', to: '2026-10-28' })
  })

  it('is just today with no records', () => {
    expect(allTimeRange([], '2026-10-28')).toEqual({ from: '2026-10-28', to: '2026-10-28' })
  })
})

describe('countedDays', () => {
  it('is empty with no records', () => {
    expect(countedDays([], '2026-10-25', '2026-10-31', '2026-10-28')).toEqual([])
  })

  it('runs from the first logged day to today inside the range', () => {
    const records = [day('2026-10-26'), day('2026-10-30')]

    expect(countedDays(records, '2026-10-25', '2026-10-31', '2026-10-28')).toEqual([
      '2026-10-26',
      '2026-10-27',
      '2026-10-28',
    ])
  })
})
