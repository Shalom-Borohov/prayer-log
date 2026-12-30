import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, onTestFinished, vi } from 'vitest'
import { sheetTitled } from './ionic'

const FOLDER = 'src/data/parallels/tractates'

export const tractatesExcept = (tractate: string) =>
  readdirSync(FOLDER)
    .map((file) => basename(file, '.json'))
    .filter((name) => name !== tractate)

export function serveParallels() {
  const missing = new Set<string>()

  vi.stubGlobal('fetch', async (url: string) => {
    const file = basename(url)

    return missing.has(file.replace('.json', ''))
      ? new Response(null, { status: 404 })
      : new Response(readFileSync(join(FOLDER, file), 'utf8'))
  })

  onTestFinished(() => {
    vi.unstubAllGlobals()
  })

  return missing
}

export const parallelsButton = (place: string) => screen.findByRole('button', { name: `מקבילות, ${place}` })

export async function openParallels(place: string) {
  fireEvent.click(await parallelsButton(place))

  const sheet = await sheetTitled('מקבילות')

  await waitFor(() => expect(sheet).not.toHaveClass('overlay-hidden'))

  return sheet
}

export async function cardWith(sheet: Element, reference: string) {
  return waitFor(() => {
    const card = Array.from(sheet.querySelectorAll('article')).find((article) => article.textContent.includes(reference))

    if (!card) {
      throw new Error(`no card with ${reference}`)
    }

    return card
  })
}
