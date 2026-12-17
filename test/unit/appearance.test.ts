import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readAppearance, saveAppearance, schemeFor, startAppearance } from '../../src/appearance/appearance'
import { DARK_PALETTE_CLASS, isDarkApplied, stubPhoneScheme } from '../helpers/colorScheme'

let stopAppearance = () => {}

afterEach(() => {
  stopAppearance()
  stopAppearance = () => {}
  vi.restoreAllMocks()
  saveAppearance('system')
})

describe('schemeFor', () => {
  it('follows the phone when set to follow it', () => {
    expect(schemeFor('system', true)).toBe('dark')
    expect(schemeFor('system', false)).toBe('light')
  })

  it('keeps a chosen appearance whatever the phone is set to', () => {
    expect(schemeFor('light', true)).toBe('light')
    expect(schemeFor('dark', false)).toBe('dark')
  })
})

describe('the stored appearance', () => {
  it('follows the phone until something is chosen', () => {
    expect(readAppearance()).toBe('system')
  })

  it('falls back to following the phone when the stored value is not an appearance', () => {
    localStorage.setItem('prayer-log:color-scheme', 'sepia')

    expect(readAppearance()).toBe('system')
  })

  it('follows the phone when the browser refuses to read site data', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('The operation is insecure.')
    })

    expect(readAppearance()).toBe('system')
  })

  it('goes dark at start on a dark phone', () => {
    stubPhoneScheme(true)

    stopAppearance = startAppearance()

    expect(isDarkApplied()).toBe(true)
  })

  it('applies a choice at once and keeps it', () => {
    stubPhoneScheme(false)

    saveAppearance('dark')

    expect(isDarkApplied()).toBe(true)
    expect(readAppearance()).toBe('dark')
    expect(localStorage.getItem('prayer-log:color-scheme')).toBe('dark')
  })

  it('stays light on a dark phone when light was chosen', () => {
    stubPhoneScheme(true)
    saveAppearance('light')

    stopAppearance = startAppearance()

    expect(isDarkApplied()).toBe(false)
  })

  it('changes with the phone while following it', () => {
    const phone = stubPhoneScheme(false)

    stopAppearance = startAppearance()
    phone.turnDark(true)

    expect(isDarkApplied()).toBe(true)
  })

  it('ignores the phone changing once an appearance was chosen', () => {
    const phone = stubPhoneScheme(false)

    saveAppearance('light')
    stopAppearance = startAppearance()
    phone.turnDark(true)

    expect(isDarkApplied()).toBe(false)
  })

  it('ignores a choice saved by the old appearance switch', () => {
    stubPhoneScheme(false)
    localStorage.setItem('prayer-log:appearance', 'dark')

    stopAppearance = startAppearance()

    expect(readAppearance()).toBe('system')
    expect(isDarkApplied()).toBe(false)
  })

  it('still applies a choice the browser refuses to save, until the app closes', () => {
    stubPhoneScheme(false)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    saveAppearance('dark')

    expect(isDarkApplied()).toBe(true)
    expect(readAppearance()).toBe('dark')
  })
})

describe('the script that sets the appearance before the first paint', () => {
  const headScript = () => {
    const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8')
    const inlineScript = new DOMParser().parseFromString(html, 'text/html').querySelector('script:not([src])')?.textContent

    if (!inlineScript) {
      throw new Error('index.html has no inline script')
    }

    return new Function(inlineScript)
  }

  const cases = [
    { stored: null, phoneIsDark: false },
    { stored: null, phoneIsDark: true },
    { stored: 'light', phoneIsDark: true },
    { stored: 'dark', phoneIsDark: false },
    { stored: 'system', phoneIsDark: true },
    { stored: 'sepia', phoneIsDark: true },
  ]

  it.each(cases)('agrees with the app for $stored on a phone that is dark: $phoneIsDark', ({ stored, phoneIsDark }) => {
    stubPhoneScheme(phoneIsDark)

    if (stored) {
      localStorage.setItem('prayer-log:color-scheme', stored)
    }

    headScript()()
    const darkBeforePaint = isDarkApplied()

    document.documentElement.classList.remove(DARK_PALETTE_CLASS)
    stopAppearance = startAppearance()

    expect(darkBeforePaint).toBe(isDarkApplied())
  })

  it('follows the phone when the browser refuses to read site data', () => {
    stubPhoneScheme(true)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('The operation is insecure.')
    })

    headScript()()

    expect(isDarkApplied()).toBe(true)
  })
})
