import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { reminderNotification, todayNotification } from '../../src/sw/notification'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'

describe('reminderNotification', () => {
  it('names every prayer of the day when nothing is logged', () => {
    expect(reminderNotification(undefined, '2026-10-28')).toEqual({
      title: 'תפילות',
      body: 'עוד לא נרשמו: שחרית, מנחה, ערבית',
    })
  })

  it('names the one prayer still missing', () => {
    const tuesday = day('2026-10-28', { prayers: { shacharit: 'minyan', mincha: 'shema' } })

    expect(reminderNotification(tuesday, '2026-10-28')).toEqual({ title: 'תפילות', body: 'עוד לא נרשמה: ערבית' })
  })

  it('names מוסף on a day that has it', () => {
    const shabbat = day('2026-10-31', { prayers: { shacharit: 'minyan', mincha: 'minyan', maariv: 'alone' } })

    expect(reminderNotification(shabbat, '2026-10-31').body).toBe('עוד לא נרשמה: מוסף')
  })

  it('says the day is logged when nothing is missing', () => {
    const tuesday = day('2026-10-28', { prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'shema' } })

    expect(reminderNotification(tuesday, '2026-10-28')).toEqual({
      title: 'תפילות',
      body: 'כל התפילות של היום נרשמו',
    })
  })
})

describe('todayNotification', () => {
  freezeDate(new Date(2026, 9, 28, 22).getTime())

  beforeEach(resetDb)

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('says the day is logged when the phone has every prayer of today', async () => {
    await db.days.put(day('2026-10-28', { prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'shema' } }))

    expect(await todayNotification()).toEqual({ title: 'תפילות', body: 'כל התפילות של היום נרשמו' })
  })

  it('names the prayers of today the phone has no mark for', async () => {
    await db.days.put(day('2026-10-28', { prayers: { shacharit: 'minyan' } }))

    expect(await todayNotification()).toEqual({ title: 'תפילות', body: 'עוד לא נרשמו: מנחה, ערבית' })
  })

  it('falls back to the Worker’s own text when the phone’s data can’t be read', async () => {
    vi.spyOn(db.days, 'get').mockRejectedValueOnce(new Error('read failed'))

    expect(await todayNotification()).toEqual({ title: 'תפילות', body: 'יש תפילות של היום שעוד לא נרשמו' })
  })

  describe('after midnight', () => {
    freezeDate(new Date(2026, 9, 29, 0, 30).getTime())

    it('reads the evening’s day, which runs until 03:00', async () => {
      await db.days.put(day('2026-10-28', { prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'shema' } }))

      expect(await todayNotification()).toEqual({ title: 'תפילות', body: 'כל התפילות של היום נרשמו' })
    })
  })
})
