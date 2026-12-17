import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { ionElement, tabButton, visibleAll, visibleButtonsLabelled } from '../helpers/ionic'
import { currentPath, renderAt } from '../helpers/renderAt'

describe('the הגדרות tab', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it.each(['/tabs/today', '/tabs/calendar', '/tabs/stats'])('opens הגדרות from %s', async (path) => {
    renderAt(path)
    await ionElement('ion-title')

    fireEvent.click(tabButton('הגדרות'))

    await waitFor(() => expect(currentPath()).toBe('/tabs/settings'))
    expect(await screen.findByText('גיבוי')).toBeInTheDocument()
  })

  it.each([
    '/tabs/today',
    '/tabs/today/2026-10-27',
    '/tabs/calendar',
    '/tabs/calendar/2026-10-15',
    '/tabs/stats',
    '/tabs/stats/learning',
    '/tabs/stats/2026-10-15',
  ])('leaves no gear on %s', async (path) => {
    renderAt(path)
    await ionElement('ion-title')

    expect(visibleButtonsLabelled('הגדרות')).toEqual([])
  })

  it('has no back button', async () => {
    renderAt('/tabs/settings')

    expect(await screen.findByText('גיבוי')).toBeInTheDocument()
    expect(visibleAll('ion-back-button')).toEqual([])
  })

  it.each([
    ['/tabs/today/settings', 'היום', '/tabs/today'],
    ['/tabs/calendar/settings', 'לוח', '/tabs/calendar'],
    ['/tabs/stats/settings', 'סטטיסטיקה', '/tabs/stats'],
  ])('sends the old link %s to the tab, and %s still opens its own tab', async (oldPath, tabLabel, tabPath) => {
    renderAt(oldPath)

    await waitFor(() => expect(currentPath()).toBe('/tabs/settings'))
    expect(await screen.findByText('גיבוי')).toBeInTheDocument()

    fireEvent.click(tabButton(tabLabel))

    await waitFor(() => expect(currentPath()).toBe(tabPath))
  })
})
