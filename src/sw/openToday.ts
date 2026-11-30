import { TODAY_PATH } from '../navigation/paths'

interface AppWindow {
  focus(): Promise<AppWindow>
  navigate(url: string): Promise<AppWindow | null>
}

interface WindowQuery {
  type: 'window'
  includeUncontrolled: boolean
}

interface AppWindows {
  matchAll(options: WindowQuery): Promise<readonly AppWindow[]>
  openWindow(url: string): Promise<AppWindow | null>
}

const todayUrl = (scope: string) => `${scope}#${TODAY_PATH}`

export async function openToday(clients: AppWindows, scope: string) {
  const url = todayUrl(scope)
  const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true })
  const [open] = windows

  if (open) {
    await open.focus()
    await open.navigate(url)

    return
  }

  await clients.openWindow(url)
}
