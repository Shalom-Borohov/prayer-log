import { beforeEach, describe, expect, it, vi } from 'vitest'
import { startUsageTracking } from '../../src/usage/usageTracking'

const { init } = vi.hoisted(() => ({ init: vi.fn() }))

vi.mock('posthog-js/no-external', () => ({ default: { init } }))
vi.mock('posthog-js/dist/dead-clicks-autocapture', () => ({}))

const TOKEN = 'phc_test_token'

async function sentEvent(event: string, properties: Record<string, unknown>) {
  await startUsageTracking(TOKEN)

  return init.mock.calls[0][1].before_send({ uuid: 'event-id', event, properties })
}

beforeEach(() => {
  init.mockReset()
  document.body.replaceChildren()
})

describe('starting usage tracking', () => {
  it('stays off without a token', async () => {
    await startUsageTracking(undefined)
    await startUsageTracking('')

    expect(init).not.toHaveBeenCalled()
  })

  it('starts PostHog with the signals the owner chose and its own storage key', async () => {
    await startUsageTracking(TOKEN)

    expect(init).toHaveBeenCalledTimes(1)
    expect(init).toHaveBeenCalledWith(TOKEN, {
      api_host: 'https://eu.i.posthog.com',
      defaults: '2026-08-30',
      persistence: 'localStorage',
      persistence_name: 'prayer-log',
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
      capture_exceptions: false,
      capture_performance: false,
      capture_heatmaps: true,
      capture_dead_clicks: true,
      disable_capture_url_hashes: false,
      capture_pageview: { hash: true },
      before_send: expect.any(Function),
    })
  })

  it('drops a failure to start', async () => {
    init.mockImplementation(() => {
      throw new RangeError('storage is full')
    })

    await expect(startUsageTracking(TOKEN)).resolves.toBeUndefined()
  })
})

describe('what a tap sends', () => {
  it('removes the numbers from a tapped label and keeps its words', async () => {
    const sent = await sentEvent('$autocapture', {
      $el_text: 'שחרית 3 ימים ברצף',
      $elements: [{ tag_name: 'button', $el_text: 'שחרית 3 ימים ברצף', nth_child: 2 }, { tag_name: 'ion-item' }],
    })

    expect(sent.properties.$el_text).toBe('שחרית  ימים ברצף')
    expect(sent.properties.$elements).toEqual([{ tag_name: 'button', $el_text: 'שחרית  ימים ברצף', nth_child: 2 }, { tag_name: 'ion-item' }])
  })

  it('leaves a label with no numbers as it is', async () => {
    const sent = await sentEvent('$autocapture', { $el_text: 'במניין', $elements: [{ tag_name: 'button', $el_text: 'במניין' }] })

    expect(sent.properties.$el_text).toBe('במניין')
    expect(sent.properties.$elements).toEqual([{ tag_name: 'button', $el_text: 'במניין' }])
  })

  it('removes the numbers from an accessible name and keeps the digits of a class', async () => {
    const sent = await sentEvent('$dead_click', {
      $elements: [{ tag_name: 'button', 'attr__aria-label': 'מקום 2: בית כנסת 7', attr__class: 'place-button size-44', classes: ['place-button', 'size-44'] }],
    })

    expect(sent.properties.$elements).toEqual([
      { tag_name: 'button', 'attr__aria-label': 'מקום : בית כנסת ', attr__class: 'place-button size-44', classes: ['place-button', 'size-44'] },
    ])
  })

  it('never sends what was typed, which Ionic mirrors onto a wrapper attribute', async () => {
    const sent = await sentEvent('$autocapture', {
      $elements: [{ tag_name: 'div', 'attr__data-replicated-value': 'התאריך לא נשמר', attr__value: '22:00', 'attr__aria-pressed': 'true' }],
      $elements_chain: 'div:attr__data-replicated-value="התאריך לא נשמר"',
    })

    expect(sent.properties.$elements).toEqual([{ tag_name: 'div', 'attr__aria-pressed': 'true' }])
    expect(JSON.stringify(sent)).not.toContain('התאריך לא נשמר')
  })

  it('removes the numbers from the name of an Ionic control', async () => {
    const sent = await sentEvent('$rageclick', {
      control: 'שמירה 2',
      $elements: [{ tag_name: 'ion-button', 'attr__data-ph-capture-attribute-control': 'שמירה 2' }],
    })

    expect(sent.properties.control).toBe('שמירה ')
    expect(sent.properties.$elements).toEqual([{ tag_name: 'ion-button', 'attr__data-ph-capture-attribute-control': 'שמירה ' }])
  })

  it('keeps the screen address and everything else on the event', async () => {
    const sent = await sentEvent('$pageview', { $current_url: 'https://example.test/prayer-log/#/tabs/calendar/2026-12-10' })

    expect(sent).toEqual({
      uuid: 'event-id',
      event: '$pageview',
      properties: { $current_url: 'https://example.test/prayer-log/#/tabs/calendar/2026-12-10', $geoip_disable: true },
    })
  })

  it('tells PostHog not to work out a location, on every kind of event', async () => {
    const tap = await sentEvent('$autocapture', { $el_text: 'היום' })
    const positions = init.mock.calls[0][1].before_send({ uuid: 'heatmap-id', event: '$$heatmap', properties: {} })

    expect(tap.properties.$geoip_disable).toBe(true)
    expect(positions.properties.$geoip_disable).toBe(true)
  })
})

describe('naming Ionic controls, whose label PostHog cannot read', () => {
  const tap = (target: Element) => target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))

  it('names an icon-only button by the label on its inner button', async () => {
    await startUsageTracking(TOKEN)
    const control = document.createElement('ion-button')
    const inner = document.createElement('button')
    const shadow = control.shadowRoot ?? control.attachShadow({ mode: 'open' })
    inner.setAttribute('aria-label', 'הגדרות')
    shadow.append(inner)
    document.body.append(control)

    tap(inner)

    expect(control.getAttribute('data-ph-capture-attribute-control')).toBe('הגדרות')
  })

  it('names a text control by its text', async () => {
    const control = document.createElement('ion-segment-button')
    const label = document.createElement('ion-label')
    label.textContent = 'חודש'
    control.append(label)
    document.body.append(control)
    await startUsageTracking(TOKEN)

    tap(label)

    expect(control.getAttribute('data-ph-capture-attribute-control')).toBe('חודש')
  })

  it('leaves a control that already has its name untouched, so a tap that changes nothing still shows as one', async () => {
    const control = document.createElement('ion-segment-button')
    control.textContent = 'שבוע'
    document.body.append(control)
    await startUsageTracking(TOKEN)
    tap(control)
    const writeAttribute = vi.spyOn(control, 'setAttribute')

    tap(control)

    expect(writeAttribute).not.toHaveBeenCalled()
  })

  it('leaves other elements alone', async () => {
    const row = document.createElement('button')
    row.textContent = 'שחרית'
    document.body.append(row)
    await startUsageTracking(TOKEN)

    tap(row)

    expect(row.hasAttribute('data-ph-capture-attribute-control')).toBe(false)
  })
})
