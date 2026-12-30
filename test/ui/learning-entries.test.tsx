import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import type { LearningEntry } from '../../src/domain/types'
import { REPEAT_TAP_MS } from '../../src/pages/today/learning/oneTapLog'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { expectNamedSheet, sheetDialog } from '../helpers/ionic'
import { gemara, mishna } from '../helpers/learning'
import {
  chooseKind,
  choosePlace,
  chooseTractate,
  entryRow,
  hintRow,
  learningSheet,
  learningSheetCloses,
  openNewLearning,
  placeColumn,
  tapInSheet,
  tractateColumn,
} from '../helpers/learningSheet'
import { clickToastButton, toasts } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const TODAY = '2026-10-28'

const stored = () => db.days.get(TODAY)

const learnedCheck = () => screen.findByLabelText('למדתי תורה', { selector: 'button' })

const learningTexts = () => Array.from(document.querySelectorAll('.learning-text'), (text) => text.textContent)

describe('learning entries on the Torah row', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('adds a גמרא entry chosen in the sheet, and למדתי shows ticked', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    await chooseKind('גמרא')
    await chooseTractate('shabbat')
    await choosePlace('דף', 12)
    await tapInSheet('שמירה')

    await learningSheetCloses()
    await waitFor(async () => expect((await stored())?.learning).toEqual([gemara('shabbat', 12)]))
    expect(await learnedCheck()).toHaveAttribute('aria-checked', 'true')
  })

  it('adds a second entry of the other kind after the first', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    await openNewLearning()
    await chooseKind('משנה')
    await chooseTractate('avot')
    await choosePlace('פרק', 3)
    await tapInSheet('שמירה')

    await waitFor(async () => expect((await stored())?.learning).toEqual([gemara('shabbat', 12), mishna('avot', 3)]))
    expect(await entryRow('גמרא · שבת דף י״ב')).toBeInTheDocument()
    expect(await entryRow('משנה · אבות פרק ג׳')).toBeInTheDocument()
  })

  it('edits an entry in place from its row', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12), mishna('avot', 3)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('גמרא · שבת דף י״ב'))
    expect(await tractateColumn()).toHaveProperty('value', 'shabbat')
    expect(await placeColumn('דף')).toHaveProperty('value', 12)
    await choosePlace('דף', 13)
    await tapInSheet('שמירה')

    await learningSheetCloses()
    expect((await stored())?.learning).toEqual([gemara('shabbat', 13), mishna('avot', 3)])
  })

  it('deletes an entry from its sheet and keeps a למדתי ticked by hand', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('גמרא · שבת דף י״ב'))
    await tapInSheet('מחיקת הלימוד')

    await learningSheetCloses()
    expect(await stored()).toStrictEqual(day(TODAY, { torah: true }))
    await waitFor(() => expect(screen.queryByText('גמרא · שבת דף י״ב')).not.toBeInTheDocument())
  })

  it('takes back a deleted entry into its place from the message', async () => {
    const learning = [gemara('shabbat', 12), mishna('berakhot', 2)]
    await db.days.put(day(TODAY, { torah: true, learning }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('גמרא · שבת דף י״ב'))
    await tapInSheet('מחיקת הלימוד')
    await learningSheetCloses()
    await waitFor(() => expect(toasts()).toContain('הלימוד נמחק'))

    await clickToastButton('החזרה')

    await waitFor(async () => expect(await stored()).toStrictEqual(day(TODAY, { torah: true, learning })))
  })

  it('keeps the למדתי tick while the day has entries, and says why', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    const tick = await screen.findByRole('checkbox', { name: 'למדתי תורה' })
    expect(tick).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(tick)

    await waitFor(() => expect(toasts()).toContain('כדי לבטל, מוחקים קודם את הלימוד'))
    expect(await stored()).toStrictEqual(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
  })

  it('shows the למדתי tick on a day with entries and no check', async () => {
    await db.days.put(day(TODAY, { learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    expect(await screen.findByRole('checkbox', { name: 'למדתי תורה' })).toHaveAttribute('aria-checked', 'true')
  })

  it('names the sheet לימוד for VoiceOver, with its grabber in Hebrew', async () => {
    renderAt('/tabs/today')

    await openNewLearning()

    const sheet = await learningSheet()

    await expectNamedSheet(sheet, 'לימוד')
    expect(await within(sheetDialog(sheet)).findByRole('button', { name: 'שינוי גודל החלונית' })).toBeInTheDocument()
  })

  it('offers no delete on a new entry', async () => {
    renderAt('/tabs/today')

    await openNewLearning()

    expect(within(await learningSheet()).queryByText('מחיקת הלימוד')).not.toBeInTheDocument()
    await tapInSheet('ביטול')
    await learningSheetCloses()
  })

  it('changes nothing on ביטול', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('גמרא · שבת דף י״ב'))
    await chooseTractate('berakhot')
    await tapInSheet('ביטול')

    await learningSheetCloses()
    expect(await stored()).toStrictEqual(day(TODAY, { torah: true, learning: [gemara('shabbat', 12)] }))
  })

  it('clamps the place into the range of a newly chosen מסכת', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    await chooseKind('גמרא')
    await chooseTractate('bavaBatra')
    await choosePlace('דף', 150)
    await chooseTractate('makkot')

    expect(await placeColumn('דף')).toHaveProperty('value', 24)
    await tapInSheet('שמירה')

    await waitFor(async () => expect((await stored())?.learning).toEqual([gemara('makkot', 24)]))
  })

  it('opens a stored place past the end of its מסכת on the last place', async () => {
    await db.days.put(day(TODAY, { torah: true, learning: [mishna('avot', 9)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('משנה · אבות פרק ט׳'))

    expect(await placeColumn('פרק')).toHaveProperty('value', 6)
  })
})

describe('last time\'s entries as hints', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  const YESTERDAY = '2026-10-27'
  const lastLearned = (...learning: LearningEntry[]) => db.days.put(day(YESTERDAY, { learning }))
  const logged = (label: string) => screen.findByText(`הלימוד נרשם: ${label}`)

  it('logs the same place in one tap, with no sheet', async () => {
    await lastLearned(mishna('berakhot', 3))
    renderAt('/tabs/today')

    const check = await learnedCheck()

    fireEvent.click(await hintRow('משנה · ברכות פרק ג׳'))
    await logged('משנה · ברכות פרק ג׳')

    expect((await stored())?.learning).toEqual([mishna('berakhot', 3)])
    await waitFor(() => expect(check).toHaveAttribute('aria-checked', 'true'))
    expect(screen.queryByText('לימוד', { selector: 'ion-title' })).not.toBeInTheDocument()
  })

  it('ignores a second tap at once, and opens the entry on a later one', async () => {
    await lastLearned(mishna('berakhot', 3))
    renderAt('/tabs/today')

    const row = await hintRow('משנה · ברכות פרק ג׳')

    fireEvent.click(row)
    fireEvent.click(row)
    await logged('משנה · ברכות פרק ג׳')
    fireEvent.click(await entryRow('משנה · ברכות פרק ג׳'))

    expect(screen.queryByText('לימוד', { selector: 'ion-title' })).not.toBeInTheDocument()
    expect((await stored())?.learning).toEqual([mishna('berakhot', 3)])

    await new Promise((resolve) => setTimeout(resolve, REPEAT_TAP_MS))
    fireEvent.click(await entryRow('משנה · ברכות פרק ג׳'))

    expect(await placeColumn('פרק')).toHaveProperty('value', 3)
    await tapInSheet('ביטול')
    await learningSheetCloses()
  })

  it('logs two hints tapped one right after the other, each in its place', async () => {
    await lastLearned(gemara('shabbat', 12), mishna('avot', 3))
    renderAt('/tabs/today')

    fireEvent.click(await hintRow('משנה · אבות פרק ג׳'))
    await logged('משנה · אבות פרק ג׳')
    expect(learningTexts()).toEqual(['גמרא · שבת דף י״ב', 'משנה · אבות פרק ג׳'])

    fireEvent.click(await hintRow('גמרא · שבת דף י״ב'))
    await logged('גמרא · שבת דף י״ב')

    expect((await stored())?.learning).toEqual([mishna('avot', 3), gemara('shabbat', 12)])
    expect(learningTexts()).toEqual(['גמרא · שבת דף י״ב', 'משנה · אבות פרק ג׳'])
  })

  it('opens the entry of the tapped row when the rows are not in stored order', async () => {
    await lastLearned(gemara('shabbat', 12), mishna('avot', 3))
    await db.days.put(day(TODAY, { learning: [mishna('avot', 3), gemara('shabbat', 12)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('גמרא · שבת דף י״ב'))
    await choosePlace('דף', 13)
    await tapInSheet('שמירה')
    await learningSheetCloses()

    expect((await stored())?.learning).toEqual([mishna('avot', 3), gemara('shabbat', 13)])
  })

  it('keeps the focus on the row it logged', async () => {
    await lastLearned(mishna('berakhot', 3))
    renderAt('/tabs/today')

    const row = await hintRow('משנה · ברכות פרק ג׳')

    row.focus()
    fireEvent.click(row)
    await logged('משנה · ברכות פרק ג׳')

    expect(await entryRow('משנה · ברכות פרק ג׳')).toBe(row)
    expect(row).toHaveFocus()
    expect(row).not.toHaveAttribute('aria-label')
  })

  it('logs the nearest place for one outside its מסכת', async () => {
    await lastLearned(mishna('avot', 9))
    renderAt('/tabs/today')

    fireEvent.click(await hintRow('משנה · אבות פרק ו׳'))
    await logged('משנה · אבות פרק ו׳')

    expect((await stored())?.learning).toEqual([mishna('avot', 6)])
  })

  it('leaves the day as it was when the logged entry is deleted, and החזרה brings it back', async () => {
    await lastLearned(mishna('berakhot', 3))
    await db.days.put(day(TODAY, { learning: [mishna('berakhot', 3)] }))
    renderAt('/tabs/today')

    fireEvent.click(await entryRow('משנה · ברכות פרק ג׳'))
    await tapInSheet('מחיקת הלימוד')
    await learningSheetCloses()

    expect(await stored()).toBeUndefined()
    await hintRow('משנה · ברכות פרק ג׳')
    expect(await learnedCheck()).toHaveAttribute('aria-checked', 'false')

    await clickToastButton('החזרה')
    await waitFor(async () => expect((await stored())?.learning).toEqual([mishna('berakhot', 3)]))
  })

  it('keeps the hint and says so when the save fails', async () => {
    await lastLearned(mishna('berakhot', 3))
    renderAt('/tabs/today')

    const row = await hintRow('משנה · ברכות פרק ג׳')
    const failedWrite = vi.spyOn(db.days, 'put').mockRejectedValue(new Error('lost'))

    fireEvent.click(row)
    await waitFor(() => expect(toasts()).toContain('לא נשמר. אפשר לנסות שוב.'))
    failedWrite.mockRestore()

    expect(await hintRow('משנה · ברכות פרק ג׳')).toBe(row)
    expect(screen.queryByText(/הלימוד נרשם/)).not.toBeInTheDocument()
    expect(await stored()).toBeUndefined()
  })

  it('opens "+" on the latest kind and place', async () => {
    await db.days.put(day('2026-10-26', { torah: true, learning: [gemara('shabbat', 12), mishna('avot', 3)] }))
    renderAt('/tabs/today')

    await openNewLearning()

    expect(await tractateColumn()).toHaveProperty('value', 'avot')
    expect(await placeColumn('פרק')).toHaveProperty('value', 3)

    await chooseKind('גמרא')

    expect(await tractateColumn()).toHaveProperty('value', 'shabbat')
    expect(await placeColumn('דף')).toHaveProperty('value', 12)
    await tapInSheet('ביטול')
    await learningSheetCloses()
  })
})

describe('saving an entry', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the sheet open with the message when the write fails', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    vi.spyOn(db.days, 'put').mockRejectedValue(new Error('lost'))
    await tapInSheet('שמירה')

    await waitFor(() => expect(toasts()).toContain('לא נשמר. אפשר לנסות שוב.'))
    expect(await learningSheet()).toBeInTheDocument()

    vi.restoreAllMocks()
    await tapInSheet('שמירה')

    await learningSheetCloses()
    expect((await stored())?.learning).toEqual([gemara('berakhot', 2)])
  })

  it('stores one entry when שמירה is tapped twice', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    await tapInSheet('שמירה')
    await tapInSheet('שמירה')

    await learningSheetCloses()
    expect((await stored())?.learning).toEqual([gemara('berakhot', 2)])
  })

  it('ignores שמירה tapped again after the write, while the sheet closes', async () => {
    renderAt('/tabs/today')

    await openNewLearning()
    const save = within(await learningSheet()).getByText('שמירה')

    fireEvent.click(save)
    await waitFor(async () => expect((await stored())?.learning).toEqual([gemara('berakhot', 2)]))
    fireEvent.click(save)

    await learningSheetCloses()
    expect((await stored())?.learning).toEqual([gemara('berakhot', 2)])
  })
})
