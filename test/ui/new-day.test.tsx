import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { buttonByLabel, tabButton } from '../helpers/ionic'
import { currentPath, pauseForRouting, renderAt } from '../helpers/renderAt'
import { leaveAndComeBackAt } from '../helpers/visibility'

const tuesdayEvening = new Date(2026, 9, 27, 21).getTime()

const wednesdayEvening = new Date(2026, 9, 28, 21).getTime()

const lateWednesdayNight = new Date(2026, 9, 29, 2, 30).getTime()

const thursdayMorning = new Date(2026, 9, 29, 8).getTime()

async function stepBackFromToday() {
  renderAt('/tabs/today')
  fireEvent.click(await buttonByLabel('היום הקודם'))
  await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-27'))
}

describe('היום when the app comes back', () => {
  beforeEach(resetDb)
  freezeDate(wednesdayEvening)

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns to today from a past day when the logical day has changed', async () => {
    await stepBackFromToday()

    await leaveAndComeBackAt(thursdayMorning)

    await waitFor(() => expect(currentPath()).toBe('/tabs/today'))
    expect(await screen.findByText('יום חמישי · י״ח בחשון · וירא · 29.10')).toBeInTheDocument()
  })

  it('can still step back after returning to today', async () => {
    await stepBackFromToday()
    await leaveAndComeBackAt(thursdayMorning)
    await waitFor(() => expect(currentPath()).toBe('/tabs/today'))

    fireEvent.click(await buttonByLabel('היום הקודם'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-28'))
    await pauseForRouting()
    expect(currentPath()).toBe('/tabs/today/2026-10-28')
  })

  it('stays on the past day when it comes back on the same logical day', async () => {
    await stepBackFromToday()

    await leaveAndComeBackAt(wednesdayEvening + 60_000)
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('stays on the past day after midnight and before 03:00', async () => {
    await stepBackFromToday()

    await leaveAndComeBackAt(lateWednesdayNight)
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('does not move while the app stays open across the rollover', async () => {
    await stepBackFromToday()

    await act(async () => {
      vi.setSystemTime(thursdayMorning)
    })
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('stays on the past day when the rollover happened before it left the app', async () => {
    await stepBackFromToday()

    await act(async () => {
      vi.setSystemTime(thursdayMorning)
    })
    await leaveAndComeBackAt(thursdayMorning + 60_000)
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('stays on the past day when it changes tabs after a rollover it stayed open across', async () => {
    await stepBackFromToday()

    await act(async () => {
      vi.setSystemTime(thursdayMorning)
    })
    fireEvent.click(tabButton('לוח'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/calendar'))
    fireEvent.click(tabButton('היום'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/today/2026-10-27'))
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('stays on the past day when the clock has moved back to an earlier logical day', async () => {
    await stepBackFromToday()

    await leaveAndComeBackAt(tuesdayEvening)
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/today/2026-10-27')
  })

  it('leaves a day opened from לוח where it is', async () => {
    renderAt('/tabs/calendar/2026-10-27')
    await buttonByLabel('היום הקודם')

    await leaveAndComeBackAt(thursdayMorning)
    await pauseForRouting()

    expect(currentPath()).toBe('/tabs/calendar/2026-10-27')
  })

  it('stays on לוח when it comes back there, and היום then opens today', async () => {
    await stepBackFromToday()
    fireEvent.click(tabButton('לוח'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/calendar'))

    await leaveAndComeBackAt(thursdayMorning)
    await pauseForRouting()
    expect(currentPath()).toBe('/tabs/calendar')

    fireEvent.click(tabButton('היום'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/today'))
  })

  it('keeps the הגדרות tab open on a new day, and היום opens on today', async () => {
    await stepBackFromToday()
    await pauseForRouting()
    fireEvent.click(tabButton('הגדרות'))
    await waitFor(() => expect(currentPath()).toBe('/tabs/settings'))
    await pauseForRouting()

    await leaveAndComeBackAt(thursdayMorning)
    await pauseForRouting()
    expect(currentPath()).toBe('/tabs/settings')

    fireEvent.click(tabButton('היום'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/today'))
    await pauseForRouting()
    expect(currentPath()).toBe('/tabs/today')
  })
})
