import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { setupIonicReact } from '@ionic/react'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { saveSeenVersion } from '../src/appUpdate/seenVersion'
import { DARK_PALETTE_CLASS } from './helpers/colorScheme'

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

Object.defineProperty(window, 'IntersectionObserver', { writable: true, value: IntersectionObserverStub })

setupIonicReact({ mode: 'ios' })

beforeEach(() => {
  localStorage.clear()
  document.documentElement.classList.remove(DARK_PALETTE_CLASS)
  saveSeenVersion(__APP_VERSION__)
})

afterEach(() => {
  cleanup()
})
