import { fireEvent, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { setPrayer } from '../../src/data/repo'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { markIn } from '../helpers/dayRows'
import { buttonByLabel, tabButton } from '../helpers/ionic'
import { clickToastButton, toasts } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const TODAY = '2026-10-28'

const stored = () => db.days.get(TODAY)

describe('taking back a cleared prayer', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('brings back שחרית with its place and both checks', async () => {
    await setPrayer(TODAY, 'shacharit', 'minyan', 'הגדול')
    const before = await stored()
    renderAt('/tabs/today')

    await markIn('שחרית', 'במניין')
    await waitFor(() => expect(toasts()).toContain('הסימון של שחרית הוסר'))
    expect(await stored()).toBeUndefined()

    await clickToastButton('החזרה')

    await waitFor(async () => expect(await stored()).toStrictEqual(before))
  })

  it('offers only the latest clear, and takes back that one', async () => {
    await db.days.put(day(TODAY, { prayers: { mincha: 'alone', maariv: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')
    await waitFor(() => expect(toasts()).toContain('הסימון של מנחה הוסר'))
    await markIn('ערבית', 'ביחידות')
    await waitFor(() => expect(toasts()).toEqual(['הסימון של ערבית הוסר']))

    await clickToastButton('החזרה')

    await waitFor(async () => expect(await stored()).toStrictEqual(day(TODAY, { prayers: { maariv: 'alone' } })))
  })

  it('still closes the offer when a clear follows an undo at once', async () => {
    await db.days.put(day(TODAY, { prayers: { mincha: 'alone', maariv: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')
    await waitFor(() => expect(toasts()).toContain('הסימון של מנחה הוסר'))
    await clickToastButton('החזרה')
    await markIn('ערבית', 'ביחידות')
    await waitFor(() => expect(toasts()).toContain('הסימון של ערבית הוסר'))
    fireEvent.click(await buttonByLabel('היום הקודם'))

    await waitFor(() => expect(toasts()).toEqual([]))
  })

  it('closes the offer when another day opens', async () => {
    await db.days.put(day(TODAY, { prayers: { mincha: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')
    await waitFor(() => expect(toasts()).toContain('הסימון של מנחה הוסר'))
    fireEvent.click(await buttonByLabel('היום הקודם'))

    await waitFor(() => expect(toasts()).toEqual([]))
  })

  it('closes the offer when another tab opens', async () => {
    await db.days.put(day(TODAY, { prayers: { mincha: 'alone' } }))
    renderAt('/tabs/today')

    await markIn('מנחה', 'ביחידות')
    await waitFor(() => expect(toasts()).toContain('הסימון של מנחה הוסר'))
    fireEvent.click(tabButton('סטטיסטיקה'))

    await waitFor(() => expect(toasts()).toEqual([]))
  })
})
