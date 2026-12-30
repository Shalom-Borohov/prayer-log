import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ParallelCard } from '../../src/pages/today/parallels/ParallelCard'

const LONG_ENDING = 'לומר בתוך ביתו ערב שבת עם חשכה'

const renderPair = (here: string, there: string, isFound = false) =>
  render(
    <ParallelCard
      pair={{ here: { reference: 'שבת לד ע״א', text: here }, there: { reference: 'גיטין ז ע״א', text: there }, isFound }}
    />,
  )

const thereText = () => screen.getByRole('heading', { name: 'גיטין ז ע״א' }).nextElementSibling

describe('a parallel card', () => {
  it('folds a long ending that only one passage has, and opens it in place', () => {
    renderPair('שלשה דברים צריך אדם', `שלשה דברים צריך אדם ${LONG_ENDING}`)

    expect(thereText()).not.toHaveTextContent(LONG_ENDING)
    fireEvent.click(screen.getByRole('button', { name: 'הצגת הקטע המלא, גיטין ז ע״א' }))

    expect(thereText()).toHaveTextContent(`שלשה דברים צריך אדם ${LONG_ENDING}`)
    expect(screen.queryByRole('button', { name: 'הצגת הקטע המלא, גיטין ז ע״א' })).not.toBeInTheDocument()
    expect(thereText()).toHaveFocus()
  })

  it('shows both passages whole when they share no words', () => {
    renderPair('אחד שנים שלשה ארבעה חמשה', LONG_ENDING)

    expect(thereText()).toHaveTextContent(LONG_ENDING)
    expect(screen.getByText('הנוסח שונה ברובו')).toBeInTheDocument()
  })

  it('says when the wording is the same', () => {
    renderPair('שלשה דברים צריך אדם', 'שלשה דברים צריך אדם:')

    expect(screen.getByText('נוסח זהה')).toBeInTheDocument()
  })

  it('says above the passages that a pair was found by a computer search, and in its first heading', () => {
    renderPair('שלשה דברים צריך אדם', 'שלשה דברים צריך', true)

    const label = screen.getByText('נמצאה בחיפוש ממוחשב, לא נבדקה')
    const [here, there] = screen.getAllByRole('heading', { level: 4 })

    expect(label.compareDocumentPosition(here) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(here).toHaveAccessibleName('שבת לד ע״א, נמצאה בחיפוש ממוחשב')
    expect(there).toHaveAccessibleName('גיטין ז ע״א')
  })

  it('says nothing about a search on a marked pair', () => {
    renderPair('שלשה דברים צריך אדם', 'שלשה דברים צריך')

    expect(screen.queryByText(/חיפוש ממוחשב/)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'שבת לד ע״א' })).toBeInTheDocument()
  })

  it('stacks a pair once either passage shows more than 25 words', () => {
    const twentyFive = Array.from({ length: 25 }, () => 'אמר').join(' ')
    const { container, rerender } = renderPair(twentyFive, twentyFive)
    const card = () => container.querySelector('article')

    expect(card()).toHaveAttribute('data-side-by-side')
    rerender(
      <ParallelCard
        pair={{ here: { reference: 'א', text: twentyFive }, there: { reference: 'ב', text: `${twentyFive} אמר` }, isFound: false }}
      />,
    )
    expect(card()).not.toHaveAttribute('data-side-by-side')
  })

  it('keeps its layout when a folded passage opens past 25 words', () => {
    const longEnding = Array.from({ length: 25 }, () => 'אמר').join(' ')
    const { container } = renderPair('שלשה דברים צריך אדם', `שלשה דברים צריך אדם ${longEnding}`)

    fireEvent.click(screen.getByRole('button', { name: 'הצגת הקטע המלא, גיטין ז ע״א' }))

    expect(thereText()).toHaveTextContent(longEnding)
    expect(container.querySelector('article')).toHaveAttribute('data-side-by-side')
  })
})
