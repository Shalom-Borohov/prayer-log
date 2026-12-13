import { fireEvent, screen, waitFor } from '@testing-library/react'
import { parse } from 'valibot'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reminderRecordSchema } from '../../src/reminder/record'
import { saveReminderSettings } from '../../src/reminder/reminderSettings'
import { readSyncFailure } from '../../src/reminder/syncFailure'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { animatedIn, expanderOf } from '../helpers/expanders'
import { expectInOrder, expectNamedSheet, ionChange, ionElement } from '../helpers/ionic'
import { toasts } from '../helpers/overlays'
import { stubPush } from '../helpers/push'
import { renderAt } from '../helpers/renderAt'
import { leaveAndComeBackAt } from '../helpers/visibility'

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false, vi.fn()], updateServiceWorker: vi.fn() }),
}))

const SETTINGS = '/tabs/today/settings'

const SLOW_FAILURE_MS = 100

const failingLater = () =>
  new Promise<Response>((_resolve, reject) => setTimeout(() => reject(new TypeError('Load failed')), SLOW_FAILURE_MS))

const USUAL_NOTE = 'אם תפילה של היום עוד לא נרשמה, תגיע התראה בשעה שבחרת.'

const NOT_SAVED = 'התזכורת לא נשמרה בשרת, ולכן ייתכן שלא תגיע. ננסה שוב בפתיחה הבאה.'

async function notSavedFooter() {
  const footer = (await screen.findByText(NOT_SAVED, { exact: false })).closest('ion-note')

  if (!footer) {
    throw new Error('no reminder footer')
  }

  return footer
}

const reminderToggle = () => screen.findByRole('switch', { name: 'תזכורת בערב' })

async function turnOn() {
  await waitFor(async () => expect(await reminderToggle()).not.toHaveAttribute('aria-disabled'))
  fireEvent.click(await reminderToggle())
}

describe('the evening reminder setting', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 9, 30).getTime())

  it('sits after היסטוריה and above the report row', async () => {
    renderAt(SETTINGS)

    await expectInOrder(['ייבוא גיבוי', 'היסטוריה', 'ייצוא היסטוריה', 'תזכורת', 'דיווח על באג / הצעה'])
  })

  it('can only be turned on once the app is on the Home Screen', async () => {
    renderAt(SETTINGS)

    expect(await reminderToggle()).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('כדי לקבל תזכורת, צריך קודם להוסיף את האפליקציה למסך הבית.')).toBeInTheDocument()
  })

  it('subscribes and registers the reminder for 22:00 when turned on', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()

    await waitFor(() => expect(push.puts()).toHaveLength(1))

    const [{ url, body }] = push.puts()
    const record = parse(reminderRecordSchema, body)

    expect(url).toBe('https://prayer-log-reminder.spotify-plus-one.workers.dev/subscription')
    expect(record.subscription.endpoint).toBe(push.endpoint)
    expect(record.time).toBe('22:00')
    expect(record.completeDate).toBeNull()
    expect(record.skipNights.slice(0, 2)).toEqual(['2026-10-30', '2026-11-06'])
    expect(push.pushManager.subscribe).toHaveBeenCalledOnce()

    const [options] = push.pushManager.subscribe.mock.calls[0]

    expect(options.userVisibleOnly).toBe(true)
    expect(options.applicationServerKey).toBeInstanceOf(Uint8Array)
    expect(options.applicationServerKey).toHaveLength(65)
    expect(await reminderToggle()).toHaveAttribute('aria-checked', 'true')
  })

  it('registers the new time when it changes', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    ionChange(await ionElement('ion-datetime'), '2026-10-28T21:30:00')

    await waitFor(() => expect(push.puts()).toHaveLength(2))
    expect(push.puts()[1].body.time).toBe('21:30')
  })

  it('offers no time between 02:00 and 02:45, whose hour would run past the end of the day', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))

    const picker = document.querySelector('ion-datetime')

    expect(picker?.hourValues).toContain(1)
    expect(picker?.hourValues).not.toContain(2)
    expect(picker?.hourValues).toContain(3)
    expect(picker?.hourValues).toContain(23)
  })

  it('names the time picker שעה for VoiceOver, after the row that opens it', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))

    const datetimeButton = await ionElement('ion-datetime-button')

    const timeButton = await waitFor(() => {
      const button = datetimeButton.shadowRoot?.querySelector('#time-button')

      if (!(button instanceof HTMLElement)) {
        throw new Error('no time button')
      }

      return button
    })

    fireEvent.click(timeButton)

    await expectNamedSheet((await ionElement('ion-datetime')).closest('ion-modal'), 'שעה')
  })

  it('unsubscribes and removes the reminder when turned off', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    fireEvent.click(await reminderToggle())

    await waitFor(() =>
      expect(push.deletes()).toEqual([
        { url: 'https://prayer-log-reminder.spotify-plus-one.workers.dev/subscription', body: { endpoint: push.endpoint } },
      ]),
    )
    expect(push.subscription.unsubscribe).toHaveBeenCalledOnce()
    expect(await reminderToggle()).toHaveAttribute('aria-checked', 'false')
    await waitFor(() => expect(screen.queryByText('שעה')).not.toBeInTheDocument())
  })

  it('opens the שעה row when turned on and closes it when turned off, so the rows below move smoothly', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()

    const timeRow = await screen.findByText('שעה')

    expect(animatedIn(timeRow)).toBe(true)
    expect(expanderOf(timeRow)).toHaveAttribute('data-open')

    await waitFor(() => expect(push.puts()).toHaveLength(1))
    fireEvent.click(await reminderToggle())

    await waitFor(() => expect(expanderOf(screen.getByText('שעה'))).not.toHaveAttribute('data-open'))
    await waitFor(() => expect(screen.queryByText('שעה')).not.toBeInTheDocument())
  })

  it('says the action failed when turning it off fails', async () => {
    const push = stubPush()

    vi.mocked(push.subscription.unsubscribe).mockRejectedValueOnce(new Error('Unsubscribe failed'))
    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    fireEvent.click(await reminderToggle())

    await waitFor(() => expect(toasts()).toContain('הפעולה נכשלה'))
  })

  it('says the reminder was not saved, and why, when the request to the server fails', async () => {
    const push = stubPush()

    push.failRequests()
    renderAt(SETTINGS)
    await turnOn()

    const footer = await notSavedFooter()

    expect(footer).toHaveAttribute('role', 'status')
    expect(footer).toHaveTextContent('network · TypeError: Load failed')
    expect(await reminderToggle()).toHaveAttribute('aria-checked', 'true')
  })

  it('shows the server’s answer when it refuses the reminder', async () => {
    const push = stubPush()

    push.answerRequestsWith(400)
    renderAt(SETTINGS)
    await turnOn()

    expect(await notSavedFooter()).toHaveTextContent('server · 400')
  })

  it('names the part of the subscription that is malformed, and sends nothing', async () => {
    const push = stubPush()

    push.malformedSubscription()
    renderAt(SETTINGS)
    await turnOn()

    expect(await notSavedFooter()).toHaveTextContent('format · keys.p256dh')
    expect(push.puts()).toHaveLength(0)
  })

  it('drops the note once a later try saves the reminder', async () => {
    const push = stubPush()

    push.failRequests()
    renderAt(SETTINGS)
    await turnOn()
    await notSavedFooter()
    push.answerRequests()
    await leaveAndComeBackAt(new Date(2026, 9, 28, 9, 45).getTime())

    expect(await screen.findByText(USUAL_NOTE)).toBeInTheDocument()
    expect(screen.queryByText(NOT_SAVED, { exact: false })).not.toBeInTheDocument()
  })

  it('drops the note when the reminder is turned off', async () => {
    const push = stubPush()

    push.failRequests()
    renderAt(SETTINGS)
    await turnOn()
    await notSavedFooter()
    fireEvent.click(await reminderToggle())

    expect(await screen.findByText(USUAL_NOTE)).toBeInTheDocument()
    expect(screen.queryByText(NOT_SAVED, { exact: false })).not.toBeInTheDocument()
  })

  it('sends the same reminder again after a failed try, instead of trusting the earlier send', async () => {
    const push = stubPush()

    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    push.failGettingSubscription()
    await leaveAndComeBackAt(new Date(2026, 9, 28, 9, 40).getTime())

    expect(await notSavedFooter()).toHaveTextContent('error · Error: getSubscription failed')

    await leaveAndComeBackAt(new Date(2026, 9, 28, 9, 45).getTime())

    await waitFor(() => expect(push.puts()).toHaveLength(2))
    expect(await screen.findByText(USUAL_NOTE)).toBeInTheDocument()
  })

  it('keeps no failure from a send that fails after the reminder was turned off', async () => {
    const push = stubPush()

    push.fetch.mockImplementationOnce(() => failingLater())
    renderAt(SETTINGS)
    await turnOn()
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    fireEvent.click(await reminderToggle())
    await waitFor(() => expect(push.deletes()).toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, SLOW_FAILURE_MS * 2))

    expect(readSyncFailure()).toBeNull()
  })

  it('lets a send that succeeds after a slower failed one have the last word', async () => {
    const push = stubPush()

    push.alreadySubscribed()
    saveReminderSettings({ enabled: true, time: '22:00' })
    push.fetch.mockImplementationOnce(() => failingLater())
    renderAt(SETTINGS)
    await waitFor(() => expect(push.puts()).toHaveLength(1))
    window.dispatchEvent(new Event('online'))

    await waitFor(() => expect(push.puts()).toHaveLength(2))
    await new Promise((resolve) => setTimeout(resolve, SLOW_FAILURE_MS * 2))
    expect(screen.getByText(USUAL_NOTE)).toBeInTheDocument()
    expect(screen.queryByText(NOT_SAVED, { exact: false })).not.toBeInTheDocument()
  })

  it('goes back off and says where to allow notifications when they are refused', async () => {
    const push = stubPush()
    const refused = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })

    push.pushManager.subscribe.mockRejectedValue(refused)
    renderAt(SETTINGS)
    await turnOn()

    await waitFor(() => expect(toasts()).toContain('ההתראות חסומות. אפשר לאפשר אותן בהגדרות של האייפון.'))
    expect(await reminderToggle()).toHaveAttribute('aria-checked', 'false')
    expect(push.fetch).not.toHaveBeenCalled()
  })
})
