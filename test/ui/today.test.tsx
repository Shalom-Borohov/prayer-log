import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { allMinyan, day, days } from '../helpers/days'
import { markIn, markInMinyanSkippingPlace, row } from '../helpers/dayRows'
import { buttonByLabel, ionField, ionInput } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'

const wednesday = new Date(2026, 9, 28, 10).getTime()

function weekRows(table: HTMLElement) {
  return within(table)
    .getAllByRole('row')
    .map((weekRow) => {
      const [marks, count] = within(weekRow).getAllByRole('cell')

      return [
        within(weekRow).getByRole('rowheader').textContent,
        within(marks).queryByRole('img')?.getAttribute('aria-label') ?? null,
        count.textContent,
        within(count).getByRole('img').getAttribute('aria-label'),
      ]
    })
}

const legendItems = () =>
  within(screen.getByRole('list', { name: 'מקרא' }))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('today', () => {
  beforeEach(resetDb)
  freezeDate(wednesday)

  it('shows the date header and the three daily prayers', async () => {
    renderAt('/tabs/today')

    expect(await screen.findByText('יום רביעי · י״ז בחשון · וירא · 28.10')).toBeInTheDocument()
    expect(await row('שחרית')).toBeInTheDocument()
    expect(await row('מנחה')).toBeInTheDocument()
    expect(await row('ערבית')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'מוסף' })).not.toBeInTheDocument()
  })

  it('treats 02:30 as the previous day', async () => {
    vi.setSystemTime(new Date(2026, 9, 29, 2, 30))
    renderAt('/tabs/today')

    expect(await screen.findByText('יום רביעי · י״ז בחשון · וירא · 28.10')).toBeInTheDocument()
  })

  it('marks a prayer and clears it with a second tap', async () => {
    renderAt('/tabs/today')

    await markInMinyanSkippingPlace('שחרית')

    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.prayers).toEqual({ shacharit: 'minyan' }))
    expect(within(await row('שחרית')).getByRole('button', { name: 'במניין' })).toHaveAttribute('aria-pressed', 'true')

    await markIn('שחרית', 'ביחידות')
    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.prayers).toEqual({ shacharit: 'alone' }))

    await markIn('שחרית', 'ביחידות')
    await waitFor(async () => expect(await db.days.get('2026-10-28')).toBeUndefined())
  })

  it('offers ק״ש בלבד on שחרית and ערבית but not on מנחה', async () => {
    renderAt('/tabs/today')

    const segments = async (label: string) =>
      within(await row(label))
        .getAllByRole('button')
        .map((segment) => segment.textContent)

    expect(await segments('שחרית')).toEqual(['במניין', 'ביחידות', 'ק״ש בלבד'])
    expect(await segments('ערבית')).toEqual(['במניין', 'ביחידות', 'ק״ש בלבד'])
    expect(await segments('מנחה')).toEqual(['במניין', 'ביחידות'])
  })

  it('marks ק״ש בלבד and clears it with a second tap', async () => {
    renderAt('/tabs/today')

    await markIn('שחרית', 'ק״ש בלבד')

    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.prayers).toEqual({ shacharit: 'shema' }))
    expect(within(await row('שחרית')).getByRole('button', { name: 'ק״ש בלבד' })).toHaveAttribute('aria-pressed', 'true')

    await markIn('שחרית', 'ק״ש בלבד')
    await waitFor(async () => expect(await db.days.get('2026-10-28')).toBeUndefined())
  })

  it('records wearing תפילין in the שחרית row and clears it with a second tap', async () => {
    renderAt('/tabs/today')

    const shacharit = await row('שחרית')

    expect(within(shacharit).getByRole('checkbox', { name: 'טלית' })).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(within(shacharit).getByRole('checkbox', { name: 'תפילין' }))
    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.tefillin).toBe(true))
    expect(within(await row('שחרית')).getByRole('checkbox', { name: 'תפילין' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(within(await row('שחרית')).getByRole('checkbox', { name: 'תפילין' }))
    await waitFor(async () => expect(await db.days.get('2026-10-28')).toBeUndefined())
  })

  it.each([
    ['שבת', '2026-10-24'],
    ['חול המועד', '2026-09-28'],
  ])('offers only טלית on %s', async (_occasion, date) => {
    renderAt(`/tabs/today/${date}`)

    const shacharit = await row('שחרית')

    expect(within(shacharit).getByRole('checkbox', { name: 'טלית' })).toBeInTheDocument()
    expect(within(shacharit).queryByRole('checkbox', { name: 'תפילין' })).not.toBeInTheDocument()
  })

  it('shows each prayer streak, counting a still-blank today, and nothing at 0', async () => {
    await db.days.bulkPut([
      ...days('2026-10-24', '2026-10-27', { prayers: { shacharit: 'minyan' } }),
      day('2026-10-27', { prayers: { shacharit: 'minyan', mincha: 'alone' } }),
    ])
    renderAt('/tabs/today')

    expect(await within(await row('שחרית')).findByRole('img', { name: '4 ימים ברצף' })).toBeInTheDocument()
    expect(within(await row('מנחה')).queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows no streak on the Torah row once its streak is broken', async () => {
    await db.days.bulkPut([day('2026-10-25', { torah: true }), day('2026-10-26', { prayers: { shacharit: 'minyan' } })])
    renderAt('/tabs/today')

    await screen.findByRole('table')
    expect(within(await row('תורה')).queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows מוסף on שבת', async () => {
    renderAt('/tabs/today/2026-10-24')

    expect(await screen.findByText('י״ג בחשון · לך־לך · 24.10')).toBeInTheDocument()
    expect(await row('מוסף')).toBeInTheDocument()
  })

  it('shows the holiday name in the header', async () => {
    vi.setSystemTime(new Date(2026, 10, 11, 10))
    renderAt('/tabs/today')

    expect(await screen.findByText('ראש חודש כסלו')).toBeInTheDocument()
    expect(await row('מוסף')).toBeInTheDocument()
  })

  it('records Torah learning with a note', async () => {
    renderAt('/tabs/today')

    fireEvent.click(await screen.findByRole('checkbox', { name: 'למדתי תורה' }))
    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.torah).toBe(true))

    ionInput(await ionField('הערה'), ' דף יומי ברכות ה׳ ')
    await waitFor(async () => expect((await db.days.get('2026-10-28'))?.torahNote).toBe('דף יומי ברכות ה׳'))
  })

  it('marks the last 7 days by weekday, leaving out days before tracking and an unmarked today', async () => {
    await db.days.bulkPut([
      day('2026-10-25', { prayers: allMinyan, torah: true }),
      day('2026-10-26', { prayers: { shacharit: 'minyan', mincha: 'alone' } }),
    ])
    renderAt('/tabs/today')

    const table = await screen.findByRole('table', { name: '7 הימים האחרונים' })

    await waitFor(() =>
      expect(weekRows(table)).toEqual([
        ['שחרית', 'במניין: יום ראשון, יום שני · לא סומן: יום שלישי', '2/3', '2 מתוך 3 במניין'],
        ['מוסף', null, '–', 'עוד אין נתונים'],
        ['מנחה', 'במניין: יום ראשון · ביחידות: יום שני · לא סומן: יום שלישי', '1/3', '1 מתוך 3 במניין'],
        ['ערבית', 'במניין: יום ראשון · לא סומן: יום שני, יום שלישי', '1/3', '1 מתוך 3 במניין'],
        ['תורה', 'סומן: יום ראשון · לא סומן: יום שני, יום שלישי', '1/3', '1 מתוך 3'],
        ['תפילין', 'לא סומן: יום ראשון, יום שני, יום שלישי', '0/3', '0 מתוך 3'],
        ['טלית', 'לא סומן: יום ראשון, יום שני, יום שלישי', '0/3', '0 מתוך 3'],
      ]),
    )
    expect(legendItems()).toEqual(['במניין 4 מתוך 9', 'ביחידות 1', 'ק״ש בלבד 0', 'לא סומן 4'])
  })

  it('titles a past day’s 7 days by their dates, with תפילין skipping שבת', async () => {
    await db.days.bulkPut([
      day('2026-10-22', {
        prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'shema' },
        torah: true,
        tefillin: true,
        tallit: true,
      }),
      day('2026-10-23', { prayers: { shacharit: 'shema' } }),
      day('2026-10-24', { prayers: { shacharit: 'minyan', musaf: 'minyan' }, tallit: true }),
    ])
    renderAt('/tabs/today/2026-10-24')

    const table = await screen.findByRole('table', { name: '18.10–24.10' })

    await waitFor(() =>
      expect(weekRows(table)).toEqual([
        ['שחרית', 'במניין: יום חמישי, שבת · ק״ש בלבד: יום שישי', '2/3', '2 מתוך 3 במניין'],
        ['מוסף', 'במניין: שבת', '1/1', '1 מתוך 1 במניין'],
        ['מנחה', 'ביחידות: יום חמישי · לא סומן: יום שישי, שבת', '0/3', '0 מתוך 3 במניין'],
        ['ערבית', 'ק״ש בלבד: יום חמישי · לא סומן: יום שישי, שבת', '0/3', '0 מתוך 3 במניין'],
        ['תורה', 'סומן: יום חמישי · לא סומן: יום שישי, שבת', '1/3', '1 מתוך 3'],
        ['תפילין', 'סומן: יום חמישי · לא סומן: יום שישי', '1/2', '1 מתוך 2'],
        ['טלית', 'סומן: יום חמישי, שבת · לא סומן: יום שישי', '2/3', '2 מתוך 3'],
      ]),
    )
    expect(legendItems()).toEqual(['במניין 3 מתוך 10', 'ביחידות 1', 'ק״ש בלבד 2', 'לא סומן 4'])
  })

  it('steps back through past days but never into the future', async () => {
    renderAt('/tabs/today')

    const next = await buttonByLabel('היום הבא')
    const previous = await buttonByLabel('היום הקודם')

    expect(next).toHaveAttribute('disabled')
    fireEvent.click(previous)

    await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-27'))
    expect(await screen.findByText('ט״ז בחשון · וירא · 27.10')).toBeInTheDocument()

    await markIn('ערבית', 'במניין')
    await waitFor(async () => expect((await db.days.get('2026-10-27'))?.prayers).toEqual({ maariv: 'minyan' }))
  })

  it('offers to fill a fully empty recent day', async () => {
    await db.days.bulkPut([
      ...days('2026-10-20', '2026-10-23', { prayers: allMinyan }),
      ...days('2026-10-25', '2026-10-27', { prayers: { shacharit: 'alone' } }),
    ])
    renderAt('/tabs/today')

    fireEvent.click(await screen.findByText('שבת 24.10 לא מולאה'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-24'))
  })

  it('offers to fill a blank ערבית on the eve of שבת', async () => {
    await db.days.bulkPut([
      day('2026-10-22', { prayers: allMinyan }),
      day('2026-10-23', { prayers: { shacharit: 'minyan', mincha: 'minyan' } }),
      ...days('2026-10-24', '2026-10-27', { prayers: { shacharit: 'minyan' } }),
    ])
    renderAt('/tabs/today')

    fireEvent.click(await screen.findByText('ערבית של יום שישי 23.10 לא סומנה'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-23'))
  })
})
