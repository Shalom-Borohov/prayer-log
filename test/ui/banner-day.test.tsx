import { fireEvent, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { allMinyan, days } from '../helpers/days'
import { buttonByLabel, ionElement, shownPage, tabButton, visibleAll } from '../helpers/ionic'
import { currentPath, pauseForRouting, renderAt } from '../helpers/renderAt'
import { leaveAndComeBackAt } from '../helpers/visibility'

const wednesdayMorning = new Date(2026, 9, 28, 10).getTime()

const thursdayMorning = new Date(2026, 9, 29, 8).getTime()

async function expectCanGoBack(canGoBack: boolean) {
  if (!canGoBack) {
    await pauseForRouting()
    await waitFor(() => expect(visibleAll('ion-header')).toHaveLength(1))
  }

  await waitFor(() => expect(shownPage().classList.contains('can-go-back')).toBe(canGoBack))
}

async function goTo(path: string, click: () => Promise<void>) {
  await click()
  await waitFor(() => expect(currentPath()).toBe(path))
}

const tap = (label: string) => async () => {
  fireEvent.click(await buttonByLabel(label))
}

const tapRow = (text: string) => async () => {
  fireEvent.click(await waitFor(() => within(shownPage()).getByText(text), { timeout: 3000 }))
}

const tapBack = async () => {
  fireEvent.click(await ionElement('ion-back-button'))
}

const tapTodayTab = async () => {
  fireEvent.click(tabButton('היום'))
}

async function openFromBanner() {
  await goTo('/tabs/today/2026-10-24', tapRow('שבת 24.10 לא מולאה'))
  await expectCanGoBack(true)
}

describe('a day opened from the backfill banner on היום', () => {
  beforeEach(async () => {
    await resetDb()
    await db.days.bulkPut([
      ...days('2026-10-20', '2026-10-23', { prayers: allMinyan }),
      ...days('2026-10-25', '2026-10-27', { prayers: { shacharit: 'alone' } }),
    ])
  })
  freezeDate(wednesdayMorning)

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('is pushed, with a back button to היום', async () => {
    renderAt('/tabs/today')

    await openFromBanner()

    expect(await ionElement('ion-back-button')).toHaveAttribute('text', 'היום')
    await goTo('/tabs/today', tapBack)
  })

  it('keeps the back button while stepping to the previous day', async () => {
    renderAt('/tabs/today')
    await openFromBanner()

    await goTo('/tabs/today/2026-10-23', tap('היום הקודם'))

    await expectCanGoBack(true)
    await goTo('/tabs/today', tapBack)
  })

  it('has no back button on a day stepped to from today', async () => {
    renderAt('/tabs/today')

    await goTo('/tabs/today/2026-10-27', tap('היום הקודם'))

    await expectCanGoBack(false)
  })

  it('drops the back button when stepping forward to today, and the banner pushes again', async () => {
    renderAt('/tabs/today')
    await openFromBanner()

    await goTo('/tabs/today/2026-10-25', tap('היום הבא'))
    await goTo('/tabs/today/2026-10-26', tap('היום הבא'))
    await goTo('/tabs/today/2026-10-27', tap('היום הבא'))
    await goTo('/tabs/today', tap('היום הבא'))

    await expectCanGoBack(false)
    await openFromBanner()
  })

  it('drops the back button when the היום tab is tapped, and the banner pushes again', async () => {
    renderAt('/tabs/today')
    await openFromBanner()

    await goTo('/tabs/today', tapTodayTab)

    await expectCanGoBack(false)
    await openFromBanner()
  })

  it('drops the back button on a new logical day, and the banner pushes again', async () => {
    renderAt('/tabs/today')
    await openFromBanner()

    await leaveAndComeBackAt(thursdayMorning)
    await waitFor(() => expect(currentPath()).toBe('/tabs/today'))

    await expectCanGoBack(false)
    await goTo('/tabs/today/2026-10-28', tapRow('יום רביעי 28.10 לא מולא'))
    await expectCanGoBack(true)
  })
})
