import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const DARK_SELECTOR = '.ion-palette-dark'
const HEX_CHANNELS = [1, 3, 5]
const HEX_RADIX = 16

const readCss = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8')

const tokensIn = (css: string) =>
  Object.fromEntries([...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map(([, token, hex]) => [token, hex]))

const tripleFor = (hex: string) =>
  HEX_CHANNELS.map((start) => Number.parseInt(hex.slice(start, start + 2), HEX_RADIX)).join(', ')

const tripleIn = (css: string, property: string) => {
  const declaration = new RegExp(`--ion-${property}-rgb:\\s*([0-9, ]+);`).exec(css)

  if (!declaration) {
    throw new Error(`no --ion-${property}-rgb`)
  }

  return declaration[1].trim()
}

const lightTokens = tokensIn(readCss('design-system/prayer-log/tokens.css'))
const darkTokens = { ...lightTokens, ...tokensIn(readCss('design-system/prayer-log/tokens-dark.css')) }
const ionicColors = readCss('src/ionic-colors.css')
const darkBlockStart = ionicColors.indexOf(DARK_SELECTOR)

const palettes = [
  { mode: 'light', tokens: lightTokens, css: ionicColors.slice(0, darkBlockStart) },
  { mode: 'dark', tokens: darkTokens, css: ionicColors.slice(darkBlockStart) },
]

const triples = [
  { property: 'color-primary', token: 'primary' },
  { property: 'color-primary-contrast', token: 'on-primary' },
  { property: 'color-danger', token: 'destructive' },
  { property: 'color-danger-contrast', token: 'on-destructive' },
  { property: 'background-color', token: 'background' },
  { property: 'text-color', token: 'foreground' },
]

describe('the Ionic colour numbers written by hand', () => {
  describe.each(palettes)('in $mode mode', ({ tokens, css }) => {
    it.each(triples)('--ion-$property-rgb matches the $token token', ({ property, token }) => {
      expect(tripleIn(css, property)).toBe(tripleFor(tokens[token]))
    })
  })

  it('give dark sheets the card colour', () => {
    const darkSheet = readCss('src/theme.css').split(`${DARK_SELECTOR}.ios ion-modal`)[1]

    expect(tripleIn(darkSheet, 'background-color')).toBe(tripleFor(darkTokens.card))
  })
})
