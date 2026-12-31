import { expect, it } from 'vitest'
import { getManifest } from 'workbox-build'

it('finds files for the offline list with a brace pattern', async () => {
  const { manifestEntries } = await getManifest({
    globDirectory: 'public',
    globPatterns: ['**/*.{svg,png}'],
  })

  expect(manifestEntries.map(({ url }) => url).sort()).toEqual([
    'apple-touch-icon.png',
    'favicon.svg',
    'icon-192.png',
    'icon-512.png',
  ])
})
