import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { allMinyan, day, days } from '../helpers/days'
import { ionChange, ionElement } from '../helpers/ionic'
import { gemara, mishna } from '../helpers/learning'
import { renderAt } from '../helpers/renderAt'

async function insightLines() {
  const list = await screen.findByRole('list', { name: 'בקצרה' })

  return within(list)
    .getAllByRole('listitem')
    .map((line) =>
      Array.from(
        line.querySelectorAll('.fact-label, .fact-answer, .fact-detail, .fact-estimate'),
        (part) => part.textContent,
      ),
    )
}

describe('stats insights', () => {
  beforeEach(resetDb)
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('adds lines as the period grows', async () => {
    await db.days.bulkPut([
      ...days('2026-10-01', '2026-10-25', {
        prayers: { ...allMinyan, musaf: 'minyan' },
        places: { shacharit: 'הגדול' },
      }),
      day('2026-10-26', {
        prayers: { ...allMinyan, musaf: 'minyan' },
        places: { shacharit: 'הגדול' },
        learning: [gemara('shabbat', 2)],
      }),
      ...days('2026-10-27', '2026-10-28', {
        prayers: { ...allMinyan, musaf: 'minyan' },
        places: { shacharit: 'הגדול' },
      }),
    ])
    renderAt('/tabs/stats')

    await waitFor(async () =>
      expect(await insightLines()).toEqual([
        ['מקום', 'הגדול', '4 מתוך 12 במניין'],
        ['לימוד', 'דף אחד', 'שבת'],
      ]),
    )

    ionChange(await ionElement('ion-segment'), 'month')

    await waitFor(async () =>
      expect((await insightLines()).map(([label]) => label)).toEqual(['מקום', 'תפילה', 'לימוד']),
    )
    expect((await insightLines())[1]).toEqual(['תפילה', 'שחרית, מנחה, ערבית', '28 מתוך 28'])

    ionChange(await ionElement('ion-segment'), 'all')

    await waitFor(async () =>
      expect((await insightLines()).map(([label]) => label)).toEqual(['מקום', 'תפילה', 'יום', 'מסכת']),
    )
    expect((await insightLines())[2]).toEqual(['יום', 'כל הימים', expect.stringMatching(/^\d+ מתוך \d+$/)])
    expect((await insightLines())[3]).toEqual(['מסכת', 'שבת', '1 מתוך 156 דפים'])
  })

  it('shows how much of the current משנה is learned, in כל הזמנים', async () => {
    await db.days.bulkPut([
      day('2026-10-26', { learning: [mishna('peah', 1), mishna('peah', 2)] }),
      day('2026-10-27', { learning: [mishna('peah', 3)] }),
    ])
    renderAt('/tabs/stats')
    ionChange(await ionElement('ion-segment'), 'all')

    await waitFor(async () => expect(await insightLines()).toEqual([['מסכת', 'פאה', '3 מתוך 8 פרקים']]))
    expect(screen.getByRole('img', { name: 'מסכת: פאה, 3 מתוך 8 פרקים' })).toBeInTheDocument()
  })

  it('says when the current מסכת should end, in the same spoken sentence', async () => {
    await db.days.bulkPut([
      day('2026-10-14', { learning: [gemara('shabbat', 2)] }),
      day('2026-10-15', { learning: [gemara('shabbat', 3)] }),
      day('2026-10-16', { learning: [gemara('shabbat', 4)] }),
      day('2026-10-17', { learning: [gemara('shabbat', 5)] }),
      day('2026-10-18', { learning: [gemara('shabbat', 6)] }),
    ])
    renderAt('/tabs/stats')
    ionChange(await ionElement('ion-segment'), 'all')

    await waitFor(async () =>
      expect(await insightLines()).toEqual([
        ['מסכת', 'שבת', '5 מתוך 156 דפים', 'בקצב הנוכחי, סיום בערך בדצמבר 2027'],
      ]),
    )
    expect(
      screen.getByRole('img', { name: 'מסכת: שבת, 5 מתוך 156 דפים, בקצב הנוכחי, סיום בערך בדצמבר 2027' }),
    ).toBeInTheDocument()
  })

  it('has no panel in כל הזמנים when the only דף is outside its מסכת', async () => {
    await db.days.bulkPut([day('2026-10-26', { learning: [gemara('shabbat', 158)] })])
    renderAt('/tabs/stats')

    await screen.findByRole('heading', { name: 'בקצרה' })
    ionChange(await ionElement('ion-segment'), 'all')

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'בקצרה' })).not.toBeInTheDocument())
  })

  it('shows two tied places and two tractates, then ועוד, and speaks each line in full', async () => {
    const places = { shacharit: 'הגדול', mincha: 'הקטן', maariv: 'החדש' }

    await db.days.bulkPut([
      day('2026-10-25', { prayers: allMinyan, places, learning: [gemara('shabbat', 2), gemara('shabbat', 3)] }),
      day('2026-10-26', { prayers: allMinyan, places, learning: [mishna('peah', 1)] }),
      day('2026-10-27', { prayers: allMinyan, places, learning: [gemara('eruvin', 2)] }),
    ])
    renderAt('/tabs/stats')

    await waitFor(async () =>
      expect(await insightLines()).toEqual([
        ['מקום', 'החדש, הקטן ועוד', '3 מתוך 9 במניין'],
        ['לימוד', '3 דפים, פרק אחד', 'שבת, עירובין ועוד'],
      ]),
    )

    const list = screen.getByRole('list', { name: 'בקצרה' })

    expect(within(list).getAllByRole('img').map((line) => line.getAttribute('aria-label'))).toEqual([
      'מקום: החדש, הקטן, הגדול, 3 מתוך 9 תפילות במניין',
      'לימוד: 3 דפים, פרק אחד, שבת, עירובין, פאה',
    ])
  })

  it('has no panel when no line has an answer', async () => {
    await db.days.bulkPut([day('2026-10-26', { prayers: { shacharit: 'alone' }, torah: true })])
    renderAt('/tabs/stats')

    await screen.findByRole('table', { name: 'לפי תפילה' })

    expect(screen.queryByRole('heading', { name: 'בקצרה' })).not.toBeInTheDocument()
  })
})
