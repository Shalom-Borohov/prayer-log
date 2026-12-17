import { cleanup, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Appearance } from '../../src/appearance/appearance'
import { isDarkApplied, stubPhoneScheme } from '../helpers/colorScheme'
import { resetDb } from '../helpers/db'
import { ionChange } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'

const SETTINGS = '/tabs/settings'

async function appearanceOption(label: string) {
  const option = (await screen.findByText(label)).closest('ion-segment-button')

  if (!option) {
    throw new Error(`no appearance option ${label}`)
  }

  return option
}

const expectSelected = (label: string) =>
  waitFor(async () => expect(await appearanceOption(label)).toHaveClass('segment-button-checked'))

const choose = async (appearance: Appearance) =>
  ionChange(await screen.findByLabelText('מראה'), appearance)

describe('the appearance setting', () => {
  beforeEach(async () => {
    await resetDb()
  })

  it('follows the phone until something is chosen', async () => {
    stubPhoneScheme(false)
    renderAt(SETTINGS)

    await expectSelected('אוטומטי')
    expect(await appearanceOption('כהה')).not.toHaveClass('segment-button-checked')
  })

  it('goes dark when dark is chosen, and keeps the choice', async () => {
    stubPhoneScheme(false)
    renderAt(SETTINGS)

    await choose('dark')

    await waitFor(() => expect(isDarkApplied()).toBe(true))
    cleanup()
    renderAt(SETTINGS)
    await expectSelected('כהה')
  })

  it('stays light on a dark phone when light is chosen', async () => {
    stubPhoneScheme(true)
    renderAt(SETTINGS)

    await choose('dark')
    await waitFor(() => expect(isDarkApplied()).toBe(true))
    await choose('light')

    await waitFor(() => expect(isDarkApplied()).toBe(false))
    await expectSelected('בהיר')
  })

  it('follows a light phone again when set back to automatic', async () => {
    stubPhoneScheme(false)
    renderAt(SETTINGS)
    await choose('dark')
    await waitFor(() => expect(isDarkApplied()).toBe(true))

    await choose('system')

    await waitFor(() => expect(isDarkApplied()).toBe(false))
    await expectSelected('אוטומטי')
  })
})
