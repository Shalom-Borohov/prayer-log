import { describe, expect, it, vi } from 'vitest'
import { openToday } from '../../src/sw/openToday'

const scope = 'https://shalom-borohov.github.io/prayer-log/'

const todayUrl = 'https://shalom-borohov.github.io/prayer-log/#/tabs/today'

class FakeWindow {
  focus = vi.fn(async () => this)
  navigate = vi.fn(async (_url: string) => this)
}

function fakeClients(windows: FakeWindow[]) {
  return {
    matchAll: vi.fn(async () => windows),
    openWindow: vi.fn(async (_url: string) => null),
  }
}

describe('openToday', () => {
  it('brings the open window forward and takes it to היום', async () => {
    const open = new FakeWindow()
    const clients = fakeClients([open])

    await openToday(clients, scope)

    expect(open.focus).toHaveBeenCalledBefore(open.navigate)
    expect(open.navigate).toHaveBeenCalledWith(todayUrl)
    expect(clients.openWindow).not.toHaveBeenCalled()
  })

  it('opens היום in a new window when the app isn’t open', async () => {
    const clients = fakeClients([])

    await openToday(clients, scope)

    expect(clients.openWindow).toHaveBeenCalledWith(todayUrl)
  })
})
