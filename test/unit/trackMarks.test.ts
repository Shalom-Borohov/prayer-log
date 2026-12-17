import { describe, expect, it } from 'vitest'
import { markOf, marksLabel, trackMark, trackMarks } from '../../src/domain/trackMarks'
import { day } from '../helpers/days'
import { gemara } from '../helpers/learning'

describe('markOf', () => {
  it('reads a prayer as its attendance, with במניין as done', () => {
    const record = day('2026-10-26', { prayers: { shacharit: 'minyan', mincha: 'alone', maariv: 'shema' } })

    expect(markOf(record, 'shacharit')).toBe('done')
    expect(markOf(record, 'mincha')).toBe('alone')
    expect(markOf(record, 'maariv')).toBe('shema')
    expect(markOf(record, 'musaf')).toBeNull()
  })

  it('reads learning from the תורה check or from entries', () => {
    expect(markOf(day('2026-10-26', { torah: true }), 'torah')).toBe('done')
    expect(markOf(day('2026-10-26', { learning: [gemara('berakhot', 2)] }), 'torah')).toBe('done')
    expect(markOf(day('2026-10-26'), 'torah')).toBeNull()
  })

  it('reads תפילין and טלית', () => {
    const record = day('2026-10-26', { tefillin: true })

    expect(markOf(record, 'tefillin')).toBe('done')
    expect(markOf(record, 'tallit')).toBeNull()
  })

  it('has no mark without a record', () => {
    expect(markOf(undefined, 'shacharit')).toBeNull()
  })
})

describe('trackMark', () => {
  const records = [
    day('2026-10-22', { prayers: { shacharit: 'minyan' } }),
    day('2026-10-24', { prayers: { musaf: 'alone' }, tallit: true }),
  ]

  const byDate = new Map(records.map((record) => [record.date, record]))
  const today = '2026-10-26'
  const trackedFrom = '2026-10-22'

  it('gives the day its mark', () => {
    expect(trackMark(byDate, 'shacharit', '2026-10-22', today, trackedFrom)).toBe('done')
    expect(trackMark(byDate, 'musaf', '2026-10-24', today, trackedFrom)).toBe('alone')
    expect(trackMark(byDate, 'tallit', '2026-10-24', today, trackedFrom)).toBe('done')
  })

  it('counts an unmarked past day as missed and an unmarked today as pending', () => {
    expect(trackMark(byDate, 'mincha', '2026-10-22', today, trackedFrom)).toBe('missed')
    expect(trackMark(byDate, 'shacharit', '2026-10-25', today, trackedFrom)).toBe('missed')
    expect(trackMark(byDate, 'shacharit', today, today, trackedFrom)).toBe('pending')
  })

  it('leaves out days before tracking and with no records at all', () => {
    expect(trackMark(byDate, 'shacharit', '2026-10-21', today, trackedFrom)).toBe('none')
    expect(trackMark(new Map(), 'shacharit', today, today, null)).toBe('none')
  })

  it('leaves out מוסף on a weekday and תפילין on שבת', () => {
    expect(trackMark(byDate, 'musaf', '2026-10-23', today, trackedFrom)).toBe('none')
    expect(trackMark(byDate, 'tefillin', '2026-10-24', today, trackedFrom)).toBe('none')
    expect(trackMark(byDate, 'tefillin', '2026-10-23', today, trackedFrom)).toBe('missed')
  })
})

describe('trackMarks', () => {
  const records = [
    day('2026-10-22', { prayers: { shacharit: 'minyan' } }),
    day('2026-10-24', { prayers: { shacharit: 'alone' }, torah: true }),
  ]

  const range = { from: '2026-10-20', to: '2026-10-26' }

  it('marks the range oldest first, one row per track', () => {
    expect(trackMarks(records, ['shacharit', 'torah'], range, '2026-10-26')).toEqual([
      { track: 'shacharit', marks: ['none', 'none', 'done', 'missed', 'alone', 'missed', 'pending'] },
      { track: 'torah', marks: ['none', 'none', 'missed', 'missed', 'done', 'missed', 'pending'] },
    ])
  })

  it('has only blank places with no records', () => {
    expect(trackMarks([], ['torah'], range, '2026-10-26')).toEqual([{ track: 'torah', marks: Array(7).fill('none') }])
  })
})

describe('marksLabel', () => {
  it('counts done days out of the tracked ones, leaving out pending and blank days', () => {
    expect(marksLabel(['none', 'done', 'missed', 'alone', 'pending'], 'shacharit')).toBe('1 מתוך 3 הימים האחרונים במניין')
  })

  it('names learning days', () => {
    expect(marksLabel(['done', 'missed'], 'torah')).toBe('1 מתוך 2 הימים האחרונים עם לימוד')
  })

  it('has no count when nothing is tracked yet', () => {
    expect(marksLabel(['none', 'pending'], 'shacharit')).toBe('עוד אין נתונים')
  })
})
