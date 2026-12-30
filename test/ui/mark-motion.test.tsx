import { readFileSync } from 'node:fs'
import { fireEvent, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { MARK_MOTION_MS } from '../../src/pages/today/useMarkMotion'
import { freezeDate } from '../helpers/clock'
import { markIn, row } from '../helpers/dayRows'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { gemara, mishna } from '../helpers/learning'
import { entryRow, hintRow, learningSheetCloses, openNewLearning, tapInSheet } from '../helpers/learningSheet'
import { clickToastButton, toasts } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const YESTERDAY = '2026-10-27'
const TODAY = '2026-10-28'

const popped = () => Array.from(document.querySelectorAll('[data-popped]'))

const completedDays = () => document.querySelectorAll('[data-day-completed]').length

const cell = async (prayer: string, state: string) => within(await row(prayer)).getByRole('button', { name: state })

const streakBadge = async (prayer: string) => within(await row(prayer)).getByRole('img')

const wornCheck = async (item: 'תפילין' | 'טלית') => within(await row('שחרית')).getByRole('checkbox', { name: item })

const torahCheck = async () => within(await row('תורה')).getByRole('checkbox')

const ticked = async (check: () => Promise<HTMLElement>) =>
  waitFor(async () => expect(await check()).toHaveAttribute('aria-checked', 'true'))

const picked = async (prayer: string, state: string) =>
  waitFor(async () => expect(await cell(prayer, state)).toHaveAttribute('aria-pressed', 'true'))

const cleared = async (prayer: string, state: string) =>
  waitFor(async () => expect(await cell(prayer, state)).toHaveAttribute('aria-pressed', 'false'))

const rememberPlaces = () =>
  db.days.put(
    day(YESTERDAY, {
      prayers: { shacharit: 'minyan', mincha: 'minyan', maariv: 'minyan' },
      places: { shacharit: 'הגדול', mincha: 'הגדול', maariv: 'הגדול' },
    }),
  )

describe('the motion of a mark on היום', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('pops only the tapped cell for ביחידות', async () => {
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')

    await picked('מנחה', 'ביחידות')
    expect(popped()).toEqual([await cell('מנחה', 'ביחידות')])
  })

  it('pops the cell and the streak it extended for במניין', async () => {
    await rememberPlaces()
    renderAt('/tabs/today')

    await markIn('מנחה', 'במניין')

    await picked('מנחה', 'במניין')
    expect(popped()).toEqual([await streakBadge('מנחה'), await cell('מנחה', 'במניין')])
  })

  it('moves the pop to the new state when the mark changes', async () => {
    renderAt('/tabs/today')

    await markIn('ערבית', 'ביחידות')
    await picked('ערבית', 'ביחידות')
    await markIn('ערבית', 'ק״ש בלבד')
    await picked('ערבית', 'ק״ש בלבד')

    expect(popped()).toEqual([await cell('ערבית', 'ק״ש בלבד')])
  })

  it('plays nothing on a day that opens already marked', async () => {
    await db.days.put(day(TODAY, { prayers: { shacharit: 'alone', mincha: 'alone', maariv: 'alone' }, torah: true }))
    renderAt('/tabs/today')

    await picked('מנחה', 'ביחידות')

    expect(popped()).toEqual([])
  })

  it('plays nothing when a mark is cleared and taken back', async () => {
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')
    await picked('מנחה', 'ביחידות')
    await markIn('מנחה', 'ביחידות')
    await cleared('מנחה', 'ביחידות')
    expect(popped()).toEqual([])

    await clickToastButton('החזרה')
    await picked('מנחה', 'ביחידות')
    expect(popped()).toEqual([])
  })

  it('plays nothing when the save fails', async () => {
    renderAt('/tabs/today')
    await row('מנחה')
    vi.spyOn(db.days, 'put').mockRejectedValue(new DOMException('Connection lost', 'UnknownError'))

    await markIn('מנחה', 'ביחידות')

    await waitFor(() => expect(toasts()).toContain('לא נשמר. אפשר לנסות שוב.'))
    expect(popped()).toEqual([])
  })

  it('pops a check ticked by hand', async () => {
    renderAt('/tabs/today')

    fireEvent.click(await wornCheck('תפילין'))

    await ticked(() => wornCheck('תפילין'))
    expect(popped()).toEqual([await wornCheck('תפילין')])
  })

  it('leaves the checks that שחרית ticks still', async () => {
    renderAt('/tabs/today')

    await markIn('שחרית', 'ביחידות')

    await ticked(() => wornCheck('תפילין'))
    expect(popped()).toEqual([await cell('שחרית', 'ביחידות')])
  })

  it('pops the תורה check and its streak when it is ticked by hand', async () => {
    renderAt('/tabs/today')

    fireEvent.click(await torahCheck())

    await ticked(torahCheck)
    expect(popped()).toEqual([await torahCheck(), await streakBadge('תורה')])
  })

  it('pops the תורה check for the learning entry that ticks the day, once the sheet has closed', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    await tapInSheet('שמירה')
    await learningSheetCloses()

    await waitFor(async () => expect(popped()).toEqual([await torahCheck(), await streakBadge('תורה')]))
  })

  it('leaves the תורה check still for another learning entry', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    await openNewLearning()
    await tapInSheet('שמירה')
    await learningSheetCloses()

    expect((await db.days.get(TODAY))?.learning).toHaveLength(2)
    expect(popped()).toEqual([])
  })

  it('pops the row of learning logged in one tap, and the תורה check it ticks', async () => {
    await db.days.put(day(YESTERDAY, { learning: [mishna('berakhot', 3)] }))
    renderAt('/tabs/today')

    fireEvent.click(await hintRow('משנה · ברכות פרק ג׳'))
    await ticked(torahCheck)

    await waitFor(async () =>
      expect(popped()).toEqual([await torahCheck(), await streakBadge('תורה'), await entryRow('משנה · ברכות פרק ג׳')]),
    )
  })

  it('pops only the row of learning logged in one tap on a day already ticked', async () => {
    await db.days.put(day(YESTERDAY, { learning: [mishna('berakhot', 3)] }))
    await db.days.put(day(TODAY, { torah: true }))
    renderAt('/tabs/today')

    fireEvent.click(await hintRow('משנה · ברכות פרק ג׳'))

    await waitFor(async () => expect(popped()).toEqual([await entryRow('משנה · ברכות פרק ג׳')]))
  })

  it('waves through the marks when the last missing prayer is marked', async () => {
    renderAt('/tabs/today')

    await markIn('שחרית', 'ביחידות')
    await picked('שחרית', 'ביחידות')
    await markIn('מנחה', 'ביחידות')
    await picked('מנחה', 'ביחידות')
    expect(completedDays()).toBe(0)

    await markIn('ערבית', 'ק״ש בלבד')
    await picked('ערבית', 'ק״ש בלבד')
    expect(completedDays()).toBe(1)
  })

  it('has no wave when a mark changes on a day that is already complete', async () => {
    await db.days.put(day(TODAY, { prayers: { shacharit: 'alone', mincha: 'alone', maariv: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('ערבית', 'ק״ש בלבד')
    await picked('ערבית', 'ק״ש בלבד')

    expect(popped()).toEqual([await cell('ערבית', 'ק״ש בלבד')])
    expect(completedDays()).toBe(0)
  })

  it('has no wave when a cleared mark is taken back', async () => {
    await db.days.put(day(TODAY, { prayers: { shacharit: 'alone', mincha: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('ערבית', 'ביחידות')
    await picked('ערבית', 'ביחידות')
    await markIn('ערבית', 'ביחידות')
    await cleared('ערבית', 'ביחידות')
    await clickToastButton('החזרה')
    await picked('ערבית', 'ביחידות')

    expect(completedDays()).toBe(0)
  })

  it('has no wave when a mark taken back completes a day that was just marked', async () => {
    await db.days.put(day(TODAY, { prayers: { shacharit: 'alone', maariv: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('ערבית', 'ביחידות')
    await cleared('ערבית', 'ביחידות')
    await markIn('מנחה', 'ביחידות')
    await picked('מנחה', 'ביחידות')
    await clickToastButton('החזרה')
    await picked('ערבית', 'ביחידות')

    expect(completedDays()).toBe(0)
  })
})

describe('the timings of the motion', () => {
  const css = readFileSync('src/pages/today/mark-motion.css', 'utf8')

  const milliseconds = (token: string) => {
    const match = new RegExp(`${token}: (\\d+)ms`).exec(css)

    if (!match) {
      throw new Error(`no ${token}`)
    }

    return Number(match[1])
  }

  it('starts the wave after the streak has settled', () => {
    expect(milliseconds('--wave-delay')).toBeGreaterThanOrEqual(
      milliseconds('--streak-pop-delay') + milliseconds('--pop-duration'),
    )
  })

  it('ends the wave of a day with four prayers before the motion is forgotten', () => {
    const lastRowDelay = 3 * milliseconds('--wave-step')

    expect(milliseconds('--wave-delay') + lastRowDelay + milliseconds('--wave-duration')).toBeLessThan(MARK_MOTION_MS)
  })
})
