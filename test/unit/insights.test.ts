import { describe, expect, it } from 'vitest'
import { periodInsights } from '../../src/domain/insights'
import { allMinyan, day, days } from '../helpers/days'
import { gemara, mishna } from '../helpers/learning'

const WEEK = { from: '2026-10-25', to: '2026-10-31' }
const TODAY = '2026-10-28'

describe('periodInsights', () => {
  it('has no lines with no records', () => {
    expect(periodInsights([], WEEK, TODAY)).toEqual({ place: null, prayer: null, weekday: null, learning: null })
  })

  describe('place', () => {
    it('is the place with the most prayers במניין, out of every prayer במניין', () => {
      const records = [
        day('2026-10-25', {
          prayers: { shacharit: 'minyan', mincha: 'minyan', maariv: 'minyan' },
          places: { shacharit: 'הגדול', mincha: 'הקטן' },
        }),
        day('2026-10-26', { prayers: { shacharit: 'minyan', mincha: 'alone' }, places: { shacharit: 'הגדול' } }),
        day('2026-10-27', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } }),
      ]

      expect(periodInsights(records, WEEK, TODAY).place).toEqual({ places: ['הגדול'], minyan: 3, total: 5 })
    })

    it('shows tied places together, the most recent first', () => {
      const records = [
        day('2026-10-25', { prayers: { shacharit: 'minyan', mincha: 'minyan' }, places: { shacharit: 'א', mincha: 'ב' } }),
        day('2026-10-26', { prayers: { shacharit: 'minyan', mincha: 'minyan' }, places: { shacharit: 'א', mincha: 'ב' } }),
        day('2026-10-27', { prayers: { shacharit: 'minyan', mincha: 'minyan' }, places: { shacharit: 'ב', mincha: 'א' } }),
      ]

      expect(periodInsights(records, WEEK, TODAY).place).toEqual({ places: ['א', 'ב'], minyan: 3, total: 6 })
    })

    it('needs at least 3 prayers במניין at the leading place', () => {
      const records = [
        day('2026-10-25', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } }),
        day('2026-10-26', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } }),
      ]

      expect(periodInsights(records, WEEK, TODAY).place).toBeNull()
    })

    it('counts only the days from the period start through today', () => {
      const atPlace = { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } } as const
      const records = [
        day('2026-10-24', atPlace),
        day('2026-10-25', atPlace),
        day('2026-10-26', atPlace),
        day('2026-10-29', atPlace),
      ]

      expect(periodInsights(records, WEEK, TODAY).place).toBeNull()
    })

    it('skips מוסף on a day without מוסף', () => {
      const records = [
        day('2026-10-25', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } }),
        day('2026-10-26', { prayers: { shacharit: 'minyan', musaf: 'minyan' }, places: { shacharit: 'הגדול', musaf: 'הגדול' } }),
      ]

      expect(periodInsights(records, WEEK, TODAY).place).toBeNull()
    })
  })

  describe('prayer', () => {
    const KISLEV_WEEK = { from: '2026-11-08', to: '2026-11-14' }
    const KISLEV_SHABBAT = '2026-11-14'

    it('is the prayer with the most prayers במניין, ahead of מוסף with a higher share', () => {
      const records = [
        ...days('2026-11-08', '2026-11-09', { prayers: { shacharit: 'minyan' } }),
        day('2026-11-10', { prayers: { shacharit: 'minyan', musaf: 'minyan' } }),
        day('2026-11-11', { prayers: { shacharit: 'minyan', musaf: 'minyan' } }),
        day(KISLEV_SHABBAT, { prayers: { musaf: 'minyan' } }),
      ]

      expect(periodInsights(records, KISLEV_WEEK, KISLEV_SHABBAT).prayer).toEqual({
        prayers: ['shacharit'],
        minyan: 4,
        total: 6,
      })
    })

    it('breaks an equal count by the higher share', () => {
      const records = [
        day('2026-11-08', { prayers: { shacharit: 'minyan' } }),
        day('2026-11-10', { prayers: { shacharit: 'minyan', musaf: 'minyan' } }),
        day('2026-11-11', { prayers: { shacharit: 'minyan', musaf: 'minyan' } }),
        day(KISLEV_SHABBAT, { prayers: { musaf: 'minyan' } }),
      ]

      expect(periodInsights(records, KISLEV_WEEK, KISLEV_SHABBAT).prayer).toEqual({
        prayers: ['musaf'],
        minyan: 3,
        total: 3,
      })
    })

    it('shows tied prayers together in the order of the day', () => {
      const records = days('2026-10-25', TODAY, { prayers: allMinyan })

      expect(periodInsights(records, WEEK, TODAY).prayer).toEqual({
        prayers: ['shacharit', 'mincha', 'maariv'],
        minyan: 4,
        total: 4,
      })
    })

    it('needs at least 3 prayers במניין', () => {
      const records = days('2026-10-27', TODAY, { prayers: allMinyan })

      expect(periodInsights(records, WEEK, TODAY).prayer).toBeNull()
    })
  })

  describe('weekday', () => {
    const ALL_TIME = { from: '2026-01-01', to: '2026-12-31' }
    const NOVEMBER_28 = '2026-11-28'
    const SHABBAT_DATES = new Set(['2026-11-07', '2026-11-14', '2026-11-21', NOVEMBER_28])
    const MUSAF_DATES = new Set([...SHABBAT_DATES, '2026-11-10', '2026-11-11'])

    const fullAttendance = (from: string, to: string) =>
      days(from, to).map((record) =>
        day(record.date, { prayers: MUSAF_DATES.has(record.date) ? { ...allMinyan, musaf: 'minyan' } : allMinyan }),
      )

    it('needs 4 counted days on every weekday', () => {
      expect(periodInsights(fullAttendance('2026-11-02', NOVEMBER_28), ALL_TIME, NOVEMBER_28).weekday).toBeNull()
      expect(periodInsights(fullAttendance('2026-11-01', NOVEMBER_28), ALL_TIME, NOVEMBER_28).weekday).not.toBeNull()
    })

    it('is the weekday with the highest share, with שבת counting מוסף', () => {
      const records = days('2026-11-01', NOVEMBER_28).map((record) =>
        day(record.date, {
          prayers: SHABBAT_DATES.has(record.date)
            ? { shacharit: 'minyan', musaf: 'minyan' }
            : { shacharit: 'minyan' },
        }),
      )

      expect(periodInsights(records, ALL_TIME, NOVEMBER_28).weekday).toEqual({ weekdays: [6], minyan: 8, total: 14 })
    })

    it('shows weekdays with equal shares together, adding up their numbers', () => {
      const records = days('2026-11-01', '2026-12-01', { prayers: allMinyan })

      expect(periodInsights(records, ALL_TIME, '2026-12-01').weekday).toEqual({
        weekdays: [0, 1, 4, 5],
        minyan: 54,
        total: 54,
      })
    })

    it('gives all seven weekdays at full attendance', () => {
      expect(periodInsights(fullAttendance('2026-11-01', NOVEMBER_28), ALL_TIME, NOVEMBER_28).weekday).toEqual({
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        minyan: 90,
        total: 90,
      })
    })

    it('counts today only once one of its prayers is marked, and only its marked prayers', () => {
      const throughYesterday = fullAttendance('2026-11-01', '2026-11-27')

      expect(periodInsights(throughYesterday, ALL_TIME, NOVEMBER_28).weekday).toBeNull()

      const records = [...throughYesterday, day(NOVEMBER_28, { prayers: { shacharit: 'minyan' } })]

      expect(periodInsights(records, ALL_TIME, NOVEMBER_28).weekday).toEqual({
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        minyan: 87,
        total: 87,
      })
    })

    it('needs at least 3 prayers במניין on the leading weekday', () => {
      const minyanDates = new Set(['2026-11-01', '2026-11-08'])
      const records = days('2026-11-01', NOVEMBER_28).map((record) =>
        day(record.date, { prayers: { shacharit: minyanDates.has(record.date) ? 'minyan' : 'alone' } }),
      )

      expect(periodInsights(records, ALL_TIME, NOVEMBER_28).weekday).toBeNull()
    })

    it('counts the 3 on the added-up numbers of tied weekdays', () => {
      const minyanDates = new Set(['2026-11-01', '2026-11-08', '2026-11-02', '2026-11-09'])
      const records = days('2026-11-01', '2026-12-01').map((record) =>
        day(record.date, { prayers: { shacharit: minyanDates.has(record.date) ? 'minyan' : 'alone' } }),
      )

      expect(periodInsights(records, ALL_TIME, '2026-12-01').weekday).toEqual({ weekdays: [0, 1], minyan: 4, total: 30 })
    })
  })

  describe('learning', () => {
    it('counts a repeated דף once', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('shabbat', 2)] }),
        day('2026-10-26', { learning: [gemara('shabbat', 2)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).learning).toEqual({ pages: 1, chapters: 0, tractates: ['shabbat'] })
    })

    it('adds up גמרא and משנה of one tractate under one name, the most learned first', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
        day('2026-10-26', { learning: [gemara('berakhot', 2), mishna('berakhot', 1), mishna('berakhot', 2)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).learning).toEqual({
        pages: 3,
        chapters: 2,
        tractates: ['berakhot', 'shabbat'],
      })
    })

    it('puts the tractate learned most recently first on equal counts', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('berakhot', 2)] }),
        day('2026-10-26', { learning: [mishna('peah', 1)] }),
        day('2026-10-27', { learning: [gemara('eruvin', 2)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).learning?.tractates).toEqual(['eruvin', 'peah', 'berakhot'])
    })

    it('has no line for a day with only the תורה check or a note, or for learning after today', () => {
      const records = [
        day('2026-10-25', { torah: true, torahNote: 'פרשת השבוע' }),
        day('2026-10-29', { learning: [gemara('shabbat', 2)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).learning).toBeNull()
    })
  })
})
