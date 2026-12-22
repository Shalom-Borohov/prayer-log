import { describe, expect, it } from 'vitest'
import { periodInsights } from '../../src/domain/insights'
import { allMinyan, day, days } from '../helpers/days'
import { gemara, mishna } from '../helpers/learning'

const WEEK = { from: '2026-10-25', to: '2026-10-31' }
const TODAY = '2026-10-28'
const SINCE_JANUARY = { from: '2026-01-01', to: TODAY }

describe('periodInsights', () => {
  it('has no lines with no records', () => {
    expect(periodInsights([], WEEK, TODAY)).toEqual({
      place: null,
      prayer: null,
      weekday: null,
      learning: null,
      tractate: null,
    })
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

  describe('tractate', () => {
    it('counts a repeated דף once, out of the whole מסכת', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
        day('2026-10-26', { learning: [gemara('shabbat', 3)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).tractate).toEqual({
        kind: 'gemara',
        tractate: 'shabbat',
        learned: 2,
        total: 156,
        estimatedFinish: null,
      })
    })

    it('is the מסכת of the latest day, ahead of a more learned one, whatever order the days come in', () => {
      const records = [
        day('2026-10-27', { learning: [gemara('eruvin', 2)] }),
        day('2026-10-25', { learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).tractate).toEqual({
        kind: 'gemara',
        tractate: 'eruvin',
        learned: 1,
        total: 104,
        estimatedFinish: null,
      })
    })

    it('is the more learned one when the latest day has two, in either order', () => {
      const earlier = day('2026-10-25', { learning: [gemara('shabbat', 2)] })
      const shabbatFirst = day('2026-10-26', { learning: [gemara('shabbat', 3), mishna('peah', 1)] })
      const shabbatLast = day('2026-10-26', { learning: [mishna('peah', 1), gemara('shabbat', 3)] })

      expect(periodInsights([earlier, shabbatFirst], WEEK, TODAY).tractate?.tractate).toBe('shabbat')
      expect(periodInsights([earlier, shabbatLast], WEEK, TODAY).tractate?.tractate).toBe('shabbat')
    })

    it('is the last one added when the latest day has two learned equally', () => {
      const records = [day('2026-10-26', { learning: [gemara('shabbat', 2), mishna('peah', 1)] })]

      expect(periodInsights(records, WEEK, TODAY).tractate?.tractate).toBe('peah')
    })

    it('counts פרקים of משנה apart from דפים of the same מסכת', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
        day('2026-10-26', { learning: [mishna('shabbat', 1)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).tractate).toEqual({
        kind: 'mishna',
        tractate: 'shabbat',
        learned: 1,
        total: 24,
        estimatedFinish: null,
      })
    })

    it('estimates when a משנה will be finished, from its own פרקים', () => {
      const records = [
        day('2026-10-14', { learning: [mishna('shabbat', 1), gemara('shabbat', 2)] }),
        day('2026-10-20', { learning: [mishna('shabbat', 2), mishna('shabbat', 3)] }),
        day('2026-10-27', { learning: [mishna('shabbat', 4)] }),
      ]

      expect(periodInsights(records, SINCE_JANUARY, TODAY).tractate).toEqual({
        kind: 'mishna',
        tractate: 'shabbat',
        learned: 4,
        total: 24,
        estimatedFinish: '2027-01-05',
      })
    })

    it('leaves a דף learned again out of the pace', () => {
      const records = [
        day('2026-08-01', { learning: [gemara('shabbat', 2)] }),
        day('2026-10-20', { learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
        day('2026-10-21', { learning: [gemara('shabbat', 4), gemara('shabbat', 5)] }),
      ]

      const withNewDaf = [...records, day('2026-10-22', { learning: [gemara('shabbat', 6)] })]

      expect(periodInsights(records, SINCE_JANUARY, TODAY).tractate?.estimatedFinish).toBeNull()
      expect(periodInsights(withNewDaf, SINCE_JANUARY, TODAY).tractate?.estimatedFinish).not.toBeNull()
    })

    it('completes a מסכת that starts in the middle of its volume', () => {
      const dapim = [26, 27, 28, 29, 30, 31, 32, 33]
      const records = [day('2026-10-26', { learning: dapim.map((daf) => gemara('tamid', daf)) })]

      expect(periodInsights(records, WEEK, TODAY).tractate).toMatchObject({ learned: 8, total: 8 })
    })

    it('ignores an entry outside its מסכת, for choosing and for counting', () => {
      const records = [
        day('2026-10-25', { learning: [gemara('shabbat', 1), gemara('shabbat', 157), gemara('shabbat', 158)] }),
        day('2026-10-26', { learning: [mishna('peah', 9)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).tractate).toMatchObject({ tractate: 'shabbat', learned: 1 })
      expect(periodInsights(records.slice(1), WEEK, TODAY).tractate).toBeNull()
    })

    it('ignores learning after today', () => {
      const records = [
        day('2026-10-26', { learning: [gemara('shabbat', 2)] }),
        day('2026-10-29', { learning: [gemara('eruvin', 2)] }),
      ]

      expect(periodInsights(records, WEEK, TODAY).tractate?.tractate).toBe('shabbat')
    })
  })
})
