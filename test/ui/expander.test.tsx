import { readFileSync } from 'node:fs'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EXPANDER_CLOSE_MS, Expander } from '../../src/components/Expander'
import { animatedIn, expanderOf } from '../helpers/expanders'

const advance = (duration: number) => act(() => vi.advanceTimersByTime(duration))

const expanderCss = readFileSync('src/components/Expander.css', 'utf8')

describe('the expander', () => {
  it('removes a closed row when its close transition ends', () => {
    expect(expanderCss).toContain(`--expander-close: ${EXPANDER_CLOSE_MS}ms;`)
  })

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders nothing while it has never been open', () => {
    const { container } = render(<Expander open={false}>{false}</Expander>)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows a row that is open from the start without animating it in', () => {
    render(<Expander open>שעה</Expander>)

    const expander = expanderOf(screen.getByText('שעה'))

    expect(expander).toHaveAttribute('data-open')
    expect(animatedIn(expander)).toBe(false)
  })

  it('animates in a row opened after it mounted', () => {
    const { rerender } = render(<Expander open={false}>{false}</Expander>)

    rerender(<Expander open>שעה</Expander>)

    const expander = expanderOf(screen.getByText('שעה'))

    expect(expander).toHaveAttribute('data-open')
    expect(animatedIn(expander)).toBe(true)
  })

  it('keeps the last row, out of reach, while it closes, then removes it', () => {
    const { rerender } = render(<Expander open>שעה</Expander>)

    rerender(<Expander open={false}>{false}</Expander>)

    const row = screen.getByText('שעה')

    expect(expanderOf(row)).not.toHaveAttribute('data-open')
    expect(row).toHaveAttribute('inert')

    advance(EXPANDER_CLOSE_MS - 1)
    expect(screen.getByText('שעה')).toBeInTheDocument()

    advance(1)
    expect(screen.queryByText('שעה')).not.toBeInTheDocument()
  })

  it('keeps the same row when it opens again while closing', () => {
    const { rerender } = render(<Expander open>שעה</Expander>)
    const expander = expanderOf(screen.getByText('שעה'))

    rerender(<Expander open={false}>{false}</Expander>)
    advance(EXPANDER_CLOSE_MS / 2)
    rerender(<Expander open>שעה חדשה</Expander>)
    advance(EXPANDER_CLOSE_MS)

    const row = screen.getByText('שעה חדשה')

    expect(expanderOf(row)).toBe(expander)
    expect(expander).toHaveAttribute('data-open')
    expect(row).not.toHaveAttribute('inert')
  })
})
