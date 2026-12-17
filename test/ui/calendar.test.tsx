import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { buttonByLabel, cell, shownText, visibleAll } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'

describe('calendar', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('shows the month with each day’s marks', async () => {
    await db.days.put(day('2026-10-15', { prayers: { shacharit: 'minyan', mincha: 'alone' } }))
    renderAt('/tabs/calendar')

    expect(await screen.findByText('אוקטובר 2026')).toBeInTheDocument()
    expect(await cell(15)).toHaveAccessibleName('15 ד׳ בחשון, יום חמישי: שחרית במניין, מנחה ביחידות')
    expect(await cell(16)).toHaveAccessibleName('16 ה׳ בחשון, יום שישי: לא סומן')
    expect(await cell(29)).toBeDisabled()
  })

  it('tells assistive tech which day is today, and only that day', async () => {
    renderAt('/tabs/calendar')

    expect(await cell(28)).toHaveAttribute('aria-current', 'date')
    expect(await cell(27)).not.toHaveAttribute('aria-current')
  })

  it('names each day with the text it shows as one run', async () => {
    renderAt('/tabs/calendar')

    await cell(1)

    const dayButtons = visibleAll('.month-day')

    expect(dayButtons).toHaveLength(31)
    for (const dayButton of dayButtons) {
      const [dayNumber, hebrewDay] = shownText(dayButton).split(' ')

      expect(dayButton).toHaveAccessibleName(expect.stringMatching(new RegExp(`^${dayNumber} ${hebrewDay} `)))
    }
  })

  it('names ק״ש בלבד, תפילין and טלית in a day’s label', async () => {
    await db.days.put(
      day('2026-10-20', {
        prayers: { shacharit: 'shema', mincha: 'minyan' },
        tefillin: true,
        tallit: true,
        torah: true,
      }),
    )
    renderAt('/tabs/calendar')

    expect(await cell(20)).toHaveAccessibleName(
      '20 ט׳ בחשון, יום שלישי: שחרית ק״ש בלבד, מנחה במניין, תפילין, טלית, למדתי תורה',
    )
  })

  it('draws a bar by state in each of the five fixed places', async () => {
    await db.days.put(day('2026-10-20', { prayers: { shacharit: 'shema', mincha: 'alone', maariv: 'minyan' } }))
    renderAt('/tabs/calendar')

    const bars = Array.from((await cell(20)).querySelectorAll('.mark-bar'), (bar) => bar.className)

    expect(bars).toEqual([
      'mark-bar bar-shema bar-track-shacharit',
      'mark-bar bar-none bar-track-musaf',
      'mark-bar bar-alone bar-track-mincha',
      'mark-bar bar-done bar-track-maariv',
      'mark-bar bar-missed bar-track-torah',
    ])
  })

  it('draws a mark for each of תפילין and טלית on a day with both', async () => {
    await db.days.put(day('2026-10-20', { tefillin: true, tallit: true }))
    renderAt('/tabs/calendar')

    const dayCell = await cell(20)

    expect(dayCell.querySelector('.worn-mark-tefillin')).toHaveClass('is-marked')
    expect(dayCell.querySelector('.worn-mark-tallit')).toHaveClass('is-marked')
  })

  it('keeps the תפילין place blank on a day with only טלית', async () => {
    await db.days.put(day('2026-10-20', { tallit: true }))
    renderAt('/tabs/calendar')

    const dayCell = await cell(20)

    expect(dayCell.querySelector('.worn-mark-tefillin')).not.toHaveClass('is-marked')
    expect(dayCell.querySelector('.worn-mark-tallit')).toHaveClass('is-marked')
  })

  it('draws no תפילין or טלית mark on a blank day', async () => {
    await db.days.put(day('2026-10-15', { prayers: { shacharit: 'minyan' } }))
    renderAt('/tabs/calendar')

    const blankDay = await cell(16)

    expect(blankDay.querySelectorAll('.worn-mark')).toHaveLength(2)
    expect(blankDay.querySelectorAll('.is-marked')).toHaveLength(0)
  })

  it('shows the mark alongside unmarked bars on a day with only תפילין', async () => {
    await db.days.put(day('2026-10-20', { tefillin: true }))
    renderAt('/tabs/calendar')

    const dayCell = await cell(20)

    expect(dayCell.querySelectorAll('.bar-missed')).toHaveLength(4)
    expect(dayCell.querySelector('.worn-mark-tefillin')).toHaveClass('is-marked')
  })

  it('does not draw תפילין stored on שבת', async () => {
    await db.days.put(day('2026-10-17', { tefillin: true, tallit: true }))
    renderAt('/tabs/calendar')

    const shabbat = await cell(17)

    expect(shabbat.querySelector('.worn-mark-tefillin')).not.toHaveClass('is-marked')
    expect(shabbat.querySelector('.worn-mark-tallit')).toHaveClass('is-marked')
  })

  it('leaves days before tracking started and an unmarked today without bars', async () => {
    await db.days.put(day('2026-10-15', { prayers: { shacharit: 'minyan' } }))
    renderAt('/tabs/calendar')

    expect((await cell(14)).querySelectorAll('.bar-none')).toHaveLength(5)
    expect((await cell(16)).querySelectorAll('.bar-missed')).toHaveLength(4)
    expect((await cell(28)).querySelectorAll('.bar-pending')).toHaveLength(4)
  })

  it('opens a past day to edit it', async () => {
    renderAt('/tabs/calendar')

    fireEvent.click(await cell(15))

    await waitFor(() => expect(currentPath()).toBe('/tabs/calendar/2026-10-15'))
    expect(await screen.findByText('ד׳ בחשון · נח · 15.10')).toBeInTheDocument()
  })

  it('moves between months but not past this one', async () => {
    renderAt('/tabs/calendar')

    const next = await buttonByLabel('החודש הבא')
    const previous = await buttonByLabel('החודש הקודם')

    expect(next).toHaveAttribute('disabled')
    fireEvent.click(previous)

    expect(await screen.findByText('ספטמבר 2026')).toBeInTheDocument()
    expect(await screen.findByText('יום כיפור')).toBeInTheDocument()
  })

  it('shows the month’s holidays together with the grid, never before it', async () => {
    let holidaysShownAlone = false

    const observer = new MutationObserver(() => {
      const holidaysShown = document.body.textContent?.includes('ראש חודש') === true

      holidaysShownAlone ||= holidaysShown && !document.querySelector('.month-day')
    })

    observer.observe(document.body, { childList: true, subtree: true })

    try {
      renderAt('/tabs/calendar')

      expect(await screen.findAllByText(/ראש חודש/)).not.toEqual([])
      expect(await cell(1)).toBeInTheDocument()
    } finally {
      observer.disconnect()
    }

    expect(holidaysShownAlone).toBe(false)
  })
})
