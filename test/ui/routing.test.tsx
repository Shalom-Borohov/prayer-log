import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { TODAY_PATH } from '../../src/navigation/paths'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { currentPath, pauseForRouting, renderAt } from '../helpers/renderAt'

describe('opening the app without a tab', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it.each(['/', '/tabs'])('sends %s to היום and stays there', async (path) => {
    renderAt(path)

    await waitFor(() => expect(currentPath()).toBe(TODAY_PATH))
    await pauseForRouting()

    expect(currentPath()).toBe(TODAY_PATH)
  })
})
