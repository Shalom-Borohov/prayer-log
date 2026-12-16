import { fireEvent, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { markIn, row } from '../helpers/dayRows'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import {
  actionSheetPresented,
  alertButtons,
  alertDismissed,
  alertHeader,
  alertInput,
  alertMessage,
  alertShown,
  clickAlertButton,
  clickSheetButton,
  overlaysSettled,
  sheetButtons,
  typeInAlert,
} from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const YESTERDAY = '2026-10-27'

const TODAY = '2026-10-28'

const placesOn = async (date: string) => (await db.days.get(date))?.places

async function openRename(prayer: string, place: string) {
  const sheetPresented = actionSheetPresented()

  fireEvent.click(await within(await row(prayer)).findByRole('button', { name: `בית כנסת ב${prayer}: ${place}` }))
  await sheetPresented

  const alertPresented = alertShown()

  clickSheetButton('שינוי שם…')
  await alertPresented
}

describe('renaming a בית כנסת', () => {
  beforeEach(async () => {
    await resetDb()
    await db.days.bulkPut([
      day(YESTERDAY, { prayers: { shacharit: 'minyan' }, places: { shacharit: 'אהל משה' } }),
      day(TODAY, { prayers: { mincha: 'minyan', maariv: 'minyan' }, places: { mincha: 'אהל משה', maariv: 'בית יוסף' } }),
    ])
  })
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('renames it on every day, starting from the current name', async () => {
    renderAt('/tabs/today')
    await openRename('מנחה', 'אהל משה')

    expect(alertHeader()).toBe('שינוי שם')
    expect(alertMessage()).toBe('השם ישתנה בכל הימים')
    expect(alertInput()).toHaveValue('אהל משה')

    typeInAlert(' אוהל משה ')
    clickAlertButton('שמירה')

    await waitFor(async () => expect(await placesOn(YESTERDAY)).toEqual({ shacharit: 'אוהל משה' }))
    expect(await placesOn(TODAY)).toEqual({ mincha: 'אוהל משה', maariv: 'בית יוסף' })
  })

  it('offers no rename while the prayer has no place', async () => {
    await db.days.delete(TODAY)
    renderAt('/tabs/today')
    const sheetPresented = actionSheetPresented()

    await markIn('מנחה', 'במניין')
    await sheetPresented

    expect(sheetButtons()).not.toContain('שינוי שם…')
  })

  it('changes nothing for an unchanged or empty name', async () => {
    renderAt('/tabs/today')
    await openRename('מנחה', 'אהל משה')
    const dismissed = alertDismissed()

    typeInAlert('  ')
    clickAlertButton('שמירה')
    await dismissed
    await overlaysSettled()

    expect(await placesOn(YESTERDAY)).toEqual({ shacharit: 'אהל משה' })
  })

  it('asks before joining two places, and ביטול keeps both', async () => {
    renderAt('/tabs/today')
    await openRename('מנחה', 'אהל משה')
    const mergeShown = alertShown()

    typeInAlert('בית יוסף')
    clickAlertButton('שמירה')
    await mergeShown

    expect(alertHeader()).toBe('אהל משה ובית יוסף יהיו מקום אחד בכל הימים')
    expect(alertButtons()).toEqual(['ביטול', 'איחוד'])

    const dismissed = alertDismissed()

    clickAlertButton('ביטול')
    await dismissed
    await overlaysSettled()

    expect(await placesOn(TODAY)).toEqual({ mincha: 'אהל משה', maariv: 'בית יוסף' })
  })

  it('joins the two places on איחוד', async () => {
    renderAt('/tabs/today')
    await openRename('מנחה', 'אהל משה')
    const mergeShown = alertShown()

    typeInAlert('בית יוסף')
    clickAlertButton('שמירה')
    await mergeShown
    clickAlertButton('איחוד')

    await waitFor(async () => expect(await placesOn(TODAY)).toEqual({ mincha: 'בית יוסף', maariv: 'בית יוסף' }))
    expect(await placesOn(YESTERDAY)).toEqual({ shacharit: 'בית יוסף' })
  })
})
