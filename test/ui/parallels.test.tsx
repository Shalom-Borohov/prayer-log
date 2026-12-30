import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import type { LearningEntry } from '../../src/domain/types'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { expectNamedSheet, sheetDialog } from '../helpers/ionic'
import { gemara, mishna } from '../helpers/learning'
import { entryRow, hintRow } from '../helpers/learningSheet'
import { cardWith, openParallels, parallelsButton, serveParallels, tractatesExcept } from '../helpers/parallels'
import { toasts } from '../helpers/overlays'
import { renderAt } from '../helpers/renderAt'

const TODAY = '2026-10-28'

const TEMURAH_VAV = 'תמורה דף ו׳'

const PICTURE_PAIR = 'בבא קמא כח ע״א'

const FOUND_NOTE =
  /^מקבילות שנמצאו בחיפוש ממוחשב לא נלקחו ממסורת הש״ס\. הן מופיעות כאן כי בספריא אותו מקור הלכתי מקושר לשני הקטעים\. .*״דיווח על באג \/ הצעה״\.$/

const log = (...learning: LearningEntry[]) => db.days.put(day(TODAY, { torah: true, learning }))

const markedWords = (card: Element) => Array.from(card.querySelectorAll('mark')).map((mark) => mark.textContent)

async function openDaf(entry: LearningEntry, place: string) {
  await log(entry)
  renderAt('/tabs/today')

  return openParallels(place)
}

const openTemurahVav = () => openDaf(gemara('temurah', 6), TEMURAH_VAV)

describe('parallels of a logged daf', () => {
  let missing: Set<string>

  beforeEach(async () => {
    await resetDb()
    missing = serveParallels()
  })
  freezeDate(new Date(2026, 9, 28, 10).getTime())

  it('opens a named sheet from a saved גמרא entry, with a heading for each עמוד', async () => {
    const sheet = await openTemurahVav()

    await expectNamedSheet(sheet, `מקבילות · ${TEMURAH_VAV}`)
    expect(sheetDialog(sheet).querySelector('button')).toBeNull()
    expect(await within(sheet).findByRole('heading', { name: 'תמורה ו ע״א', level: 2 })).toBeInTheDocument()
    expect(within(sheet).getByRole('heading', { name: 'תמורה ו ע״ב', level: 2 })).toBeInTheDocument()
  })

  it('puts the passage beside its parallel and marks the words that differ', async () => {
    const card = await cardWith(await openTemurahVav(), PICTURE_PAIR)
    const [here, there] = within(card).getAllByRole('heading', { level: 4 })

    expect(here).toHaveTextContent('תמורה ו ע״א')
    expect(there).toHaveTextContent(PICTURE_PAIR)
    expect(here.compareDocumentPosition(there) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(there.nextElementSibling).toHaveTextContent(/המפקיר את כרמו/)
    expect(markedWords(card)).toEqual(expect.arrayContaining(['לשחר', 'ועוללות בשכחה', 'את', 'בבקר', 'ובעוללות ובשכחה']))
  })

  it('offers no parallels on משנה, on a tractate without Bavli text, or on a hint', async () => {
    await db.days.put(day('2026-10-26', { torah: true, learning: [gemara('temurah', 6)] }))
    await log(mishna('avot', 3), gemara('shekalim', 5))
    renderAt('/tabs/today')

    await entryRow('משנה · אבות פרק ג׳')
    await entryRow('גמרא · שקלים דף ה׳')
    await hintRow('גמרא · תמורה דף ו׳')
    expect(screen.queryByRole('button', { name: /^מקבילות/ })).not.toBeInTheDocument()
  })

  it('names each button by its own daf', async () => {
    await log(gemara('temurah', 6), gemara('berakhot', 5))
    renderAt('/tabs/today')

    expect(await parallelsButton(TEMURAH_VAV)).toBeInTheDocument()
    expect(await parallelsButton('ברכות דף ה׳')).toBeInTheDocument()
  })

  it('closes and changes nothing in the log', async () => {
    fireEvent.click(within(await openTemurahVav()).getByText('סגירה'))

    await waitFor(() => expect(screen.queryByText('מקבילות', { selector: 'ion-title' })).not.toBeInTheDocument())
    expect(await db.days.get(TODAY)).toStrictEqual(day(TODAY, { torah: true, learning: [gemara('temurah', 6)] }))
  })

  it('says when the parallels did not open, and opens them on a retry', async () => {
    missing.add('temurah')

    const sheet = await openTemurahVav()

    expect(await within(sheet).findByText('לא הצלחנו לפתוח את המקבילות')).toBeInTheDocument()
    missing.clear()
    fireEvent.click(within(sheet).getByRole('button', { name: 'לנסות שוב' }))

    const card = await cardWith(sheet, PICTURE_PAIR)
    await waitFor(() => expect(sheet.querySelector(':focus')).toContainElement(card))
    expect(within(sheet).getByRole('status')).toBeEmptyDOMElement()
    expect(within(sheet).queryByRole('button', { name: 'לנסות שוב' })).not.toBeInTheDocument()
  })

  it('shows what did open when one tractate is missing, and the rest on a retry', async () => {
    missing.add('bavaKamma')

    const sheet = await openTemurahVav()

    expect(await cardWith(sheet, 'חולין')).toBeInTheDocument()
    expect(within(sheet).getByText('חלק מהמקבילות לא נפתחו')).toBeInTheDocument()
    expect(sheet).not.toHaveTextContent(PICTURE_PAIR)
    missing.clear()
    fireEvent.click(within(sheet).getByRole('button', { name: 'לנסות שוב' }))

    expect(await cardWith(sheet, PICTURE_PAIR)).toBeInTheDocument()
    expect(within(sheet).queryByText('חלק מהמקבילות לא נפתחו')).not.toBeInTheDocument()
  })

  it('says that the parallels did not open when none of the other tractates did', async () => {
    tractatesExcept('tamid').forEach((tractate) => missing.add(tractate))
    await log(gemara('tamid', 27))
    renderAt('/tabs/today')

    const sheet = await openParallels('תמיד דף כ״ז')

    expect(await within(sheet).findByText('לא הצלחנו לפתוח את המקבילות')).toBeInTheDocument()
    expect(within(sheet).queryByText('חלק מהמקבילות לא נפתחו')).not.toBeInTheDocument()
  })

  it('keeps the parallels on screen when a retry for the rest fails', async () => {
    missing.add('bavaKamma')

    const sheet = await openTemurahVav()
    await cardWith(sheet, 'חולין')
    missing.add('temurah')

    fireEvent.click(within(sheet).getByRole('button', { name: 'לנסות שוב' }))

    expect(within(sheet).getByRole('status')).toHaveTextContent('המקבילות נפתחות…')
    await waitFor(() => expect(toasts()).toEqual(['עדיין לא הצלחנו. אפשר לנסות שוב בהמשך.']))
    expect(await cardWith(sheet, 'חולין')).toBeInTheDocument()
    expect(within(sheet).getByText('חלק מהמקבילות לא נפתחו')).toBeInTheDocument()
  })

  it('explains the found pairs at the end of a daf that has some', async () => {
    const sheet = await openTemurahVav()
    await cardWith(sheet, PICTURE_PAIR)

    expect(within(sheet).getAllByText('נמצאה בחיפוש ממוחשב, לא נבדקה')).toHaveLength(1)
    expect(within(sheet).getByText(FOUND_NOTE)).toBeInTheDocument()
    expect(within(sheet).getByText(/מקבילות ממסורת הש״ס: מתוך ספריא, אחרי סינון/)).toBeInTheDocument()
  })

  it('says nothing about found pairs on a daf without any', async () => {
    const sheet = await openDaf(gemara('temurah', 7), 'תמורה דף ז׳')

    expect(await within(sheet).findByText(/מקבילות ממסורת הש״ס: מתוך ספריא, אחרי סינון/)).toBeInTheDocument()
    expect(sheet).not.toHaveTextContent('חיפוש ממוחשב')
  })

  it('does not credit מסורת הש״ס on a daf with only found pairs', async () => {
    const sheet = await openDaf(gemara('chullin', 41), 'חולין דף מ״א')

    expect(await within(sheet).findByText(/הקישורים למקורות ההלכתיים: מתוך ספריא/)).toBeInTheDocument()
    expect(within(sheet).getByText(FOUND_NOTE)).toBeInTheDocument()
    expect(within(sheet).queryByText(/מקבילות ממסורת הש״ס/)).not.toBeInTheDocument()
    expect(within(sheet).getByRole('link', { name: 'CC BY' })).toBeInTheDocument()
  })

  it('credits the text and the links with their licences', async () => {
    const sheet = await openTemurahVav()
    await cardWith(sheet, PICTURE_PAIR)

    expect(within(sheet).getByRole('link', { name: 'CC BY-NC' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-nc/4.0/',
    )
    expect(within(sheet).getByRole('link', { name: 'CC BY' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/',
    )
  })
})
