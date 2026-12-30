import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { cell, ionField } from '../helpers/ionic'
import { gemara } from '../helpers/learning'
import { entryRow, hintRow, learningSheet, openNewLearning } from '../helpers/learningSheet'
import { openParallels, parallelsButton, serveParallels } from '../helpers/parallels'
import { renderAt } from '../helpers/renderAt'

const NO_CAPTURE = 'ph-no-capture'

describe('what usage tracking never reads from a tap', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('a calendar day, whose name lists that day\'s marks and places', async () => {
    renderAt('/tabs/calendar')

    expect(await cell(27)).toHaveClass(NO_CAPTURE)
  })

  it('today\'s learning entries and last time\'s hints', async () => {
    await db.days.bulkPut([
      day('2026-10-26', { torah: true, learning: [gemara('shabbat', 12)] }),
      day('2026-10-28', { torah: true, learning: [gemara('berakhot', 5)] }),
    ])
    renderAt('/tabs/today')

    expect(await entryRow('גמרא · ברכות דף ה׳')).toHaveClass(NO_CAPTURE)
    expect(await hintRow('גמרא · שבת דף י״ב')).toHaveClass(NO_CAPTURE)
  })

  it('the מקבילות button and its sheet', async () => {
    serveParallels()
    await db.days.put(day('2026-10-28', { torah: true, learning: [gemara('temurah', 6)] }))
    renderAt('/tabs/today')

    expect(await parallelsButton('תמורה דף ו׳')).toHaveClass(NO_CAPTURE)
    expect(await openParallels('תמורה דף ו׳')).toHaveClass(NO_CAPTURE)
  })

  it('today\'s streaks, banner day rows, note field and 7-day table', async () => {
    await db.days.bulkPut([
      day('2026-10-25', { prayers: { shacharit: 'minyan' } }),
      day('2026-10-27', { prayers: { shacharit: 'minyan' } }),
      day('2026-10-28', { prayers: { shacharit: 'minyan' }, torah: true }),
    ])
    renderAt('/tabs/today')

    expect(await screen.findByText('יום שני 26.10 לא מולא')).toHaveClass(NO_CAPTURE)
    expect(screen.getByRole('img', { name: '2 ימים ברצף' })).toHaveClass(NO_CAPTURE)
    expect(await ionField('הערה')).toHaveClass(NO_CAPTURE)
    expect(screen.getByRole('table', { name: '7 הימים האחרונים' }).closest(`.${NO_CAPTURE}`)).not.toBeNull()
  })

  it('the marks and the trend chart in סטטיסטיקה', async () => {
    await db.days.put(day('2026-10-27', { prayers: { shacharit: 'minyan' } }))
    renderAt('/tabs/stats')

    expect(await screen.findByRole('img', { name: '1 מתוך יום אחד במניין' })).toHaveClass(NO_CAPTURE)
    expect(document.querySelector('.trend-plot')).toHaveClass(NO_CAPTURE)
  })

  it('the בקצרה panel in סטטיסטיקה, with its place names and learning', async () => {
    const atPlace = { prayers: { shacharit: 'minyan' }, places: { shacharit: 'הגדול' } } as const
    await db.days.bulkPut([day('2026-10-26', atPlace), day('2026-10-27', atPlace), day('2026-10-28', atPlace)])
    renderAt('/tabs/stats')

    expect(await screen.findByRole('list', { name: 'בקצרה' })).toHaveClass(NO_CAPTURE)
  })

  it('the learning sheet\'s kinds and picker', async () => {
    renderAt('/tabs/today')

    await openNewLearning()

    const sheet = await learningSheet()

    expect(sheet.querySelector('ion-segment')).toHaveClass(NO_CAPTURE)
    expect(sheet.querySelector('ion-picker')).toHaveClass(NO_CAPTURE)
  })

  it('a מה למדתי row, with its dates, entries and note', async () => {
    await db.days.put(day('2026-10-26', { torah: true, torahNote: 'הלכות שבת עם חברותא', learning: [gemara('berakhot', 5)] }))
    renderAt('/tabs/stats/learning')

    const note = await screen.findByText('הלכות שבת עם חברותא')

    expect(note.closest(`.${NO_CAPTURE}`)).toHaveClass('learning-log-row')
    expect(within(note.closest('ion-item')!).getByText('גמרא · ברכות דף ה׳').closest(`.${NO_CAPTURE}`)).not.toBeNull()
  })
})
