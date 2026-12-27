import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MARK_MOTION_MS, useMarkMotion } from '../../src/pages/today/useMarkMotion'

const advance = (duration: number) => act(() => vi.advanceTimersByTime(duration))

describe('the motion of a mark', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('plays nothing until a mark is played', () => {
    const { result } = renderHook(() => useMarkMotion<string>())

    expect(result.current.played).toBeUndefined()
  })

  it('forgets the mark once its motion has ended', () => {
    const { result } = renderHook(() => useMarkMotion<string>())

    act(() => result.current.play('minyan'))
    advance(MARK_MOTION_MS - 1)
    expect(result.current.played).toBe('minyan')

    advance(1)
    expect(result.current.played).toBeUndefined()
  })

  it('gives the same mark its full time when it is played again', () => {
    const { result } = renderHook(() => useMarkMotion<string>())

    act(() => result.current.play('minyan'))
    advance(MARK_MOTION_MS / 2)
    act(() => result.current.play('minyan'))
    advance(MARK_MOTION_MS - 1)

    expect(result.current.played).toBe('minyan')
  })

  it('stops at once', () => {
    const { result } = renderHook(() => useMarkMotion<string>())

    act(() => result.current.play('minyan'))
    act(() => result.current.stop())

    expect(result.current.played).toBeUndefined()
  })
})
