import { beforeEach, describe, expect, it } from 'vitest'
import {
  addLearning,
  allDays,
  removeLearning,
  repeatLearning,
  replaceLearning,
  setPlace,
  setPrayer,
  setTorah,
  setTorahNote,
  setWorn,
} from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { gemara, mishna } from '../helpers/learning'

describe('repo', () => {
  beforeEach(resetDb)

  it('marking a prayer creates the day', async () => {
    await setPrayer('2026-10-28', 'mincha', 'minyan')

    expect(await allDays()).toEqual([{ date: '2026-10-28', prayers: { mincha: 'minyan' }, torah: false }])
  })

  it('clearing a prayer keeps the other marks', async () => {
    await setPrayer('2026-10-28', 'shacharit', 'minyan')
    await setPrayer('2026-10-28', 'mincha', 'alone')
    await setPrayer('2026-10-28', 'shacharit', null)

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: { mincha: 'alone' }, torah: false }])
  })

  it('clearing the last prayer removes the day', async () => {
    await setPrayer('2026-10-28', 'maariv', 'alone')
    await setPrayer('2026-10-28', 'maariv', null)

    expect(await allDays()).toEqual([])
  })

  it('learning Torah alone creates the day', async () => {
    await setTorah('2026-10-28', true)

    expect(await allDays()).toEqual([{ date: '2026-10-28', prayers: {}, torah: true }])
  })

  it('Torah and prayers are kept together on the same day', async () => {
    await setPrayer('2026-10-28', 'maariv', 'alone')
    await setTorah('2026-10-28', true)
    await setPrayer('2026-10-28', 'mincha', 'alone')

    expect(await allDays()).toEqual([
      { date: '2026-10-28', prayers: { maariv: 'alone', mincha: 'alone' }, torah: true },
    ])

    await setPrayer('2026-10-28', 'maariv', null)
    await setPrayer('2026-10-28', 'mincha', null)

    expect(await allDays()).toEqual([{ date: '2026-10-28', prayers: {}, torah: true }])

    await setPrayer('2026-10-28', 'maariv', 'minyan')
    await setTorah('2026-10-28', false)

    expect(await allDays()).toEqual([{ date: '2026-10-28', prayers: { maariv: 'minyan' }, torah: false }])
  })

  it('unmarking Torah on a day with nothing else removes the day', async () => {
    await setTorah('2026-10-28', true)
    await setTorah('2026-10-28', false)

    expect(await allDays()).toEqual([])
  })

  it('stores the Torah note trimmed', async () => {
    await setTorah('2026-10-28', true)
    await setTorahNote('2026-10-28', '  דף יומי ברכות ה  ')

    expect(await allDays()).toEqual([
      { date: '2026-10-28', prayers: {}, torah: true, torahNote: 'דף יומי ברכות ה' },
    ])
  })

  it('a blank Torah note removes the note', async () => {
    await setTorah('2026-10-28', true)
    await setTorahNote('2026-10-28', 'משנה ברורה')
    await setTorahNote('2026-10-28', '   ')

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: {}, torah: true }])
  })

  it('a Torah note alone keeps the day until it is cleared', async () => {
    await setTorahNote('2026-10-28', 'פרשת השבוע')

    expect(await allDays()).toEqual([
      { date: '2026-10-28', prayers: {}, torah: false, torahNote: 'פרשת השבוע' },
    ])

    await setTorahNote('2026-10-28', '')

    expect(await allDays()).toEqual([])
  })

  it('marking תפילין or טלית alone creates the day', async () => {
    await setWorn('2026-10-28', 'tefillin', true)
    await setWorn('2026-10-28', 'tallit', true)

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: {}, torah: false, tefillin: true, tallit: true }])
  })

  it('unmarking תפילין removes the field and, with nothing else, the day', async () => {
    await setWorn('2026-10-28', 'tefillin', true)
    await setWorn('2026-10-28', 'tallit', true)
    await setWorn('2026-10-28', 'tefillin', false)

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: {}, torah: false, tallit: true }])

    await setWorn('2026-10-28', 'tallit', false)

    expect(await allDays()).toEqual([])
  })

  it('stores ק״ש בלבד like any other mark', async () => {
    await setPrayer('2026-10-28', 'maariv', 'shema')

    expect(await allDays()).toEqual([{ date: '2026-10-28', prayers: { maariv: 'shema' }, torah: false }])
  })

  it('lists days oldest first', async () => {
    await setPrayer('2026-10-28', 'shacharit', 'minyan')
    await setTorah('2025-12-31', true)
    await setPrayer('2026-01-05', 'maariv', 'alone')

    const dates = (await allDays()).map((day) => day.date)

    expect(dates).toEqual(['2025-12-31', '2026-01-05', '2026-10-28'])
  })

  it('stores the place a prayer was prayed במניין', async () => {
    await setPrayer('2026-10-28', 'mincha', 'minyan', 'אוהל משה')

    expect(await allDays()).toStrictEqual([
      { date: '2026-10-28', prayers: { mincha: 'minyan' }, places: { mincha: 'אוהל משה' }, torah: false },
    ])
  })

  it.each([
    ['ביחידות', 'alone'],
    ['ק״ש בלבד', 'shema'],
    ['nothing', null],
  ] as const)('marking %s drops only that prayer’s place', async (_label, attendance) => {
    await setPrayer('2026-10-28', 'maariv', 'minyan', 'הגר"א')
    await setPrayer('2026-10-28', 'shacharit', 'minyan', 'בית יוסף')
    await setPrayer('2026-10-28', 'shacharit', attendance)

    expect((await allDays())[0].places).toStrictEqual({ maariv: 'הגר"א' })
  })

  it('removes the places field with the last place', async () => {
    await setPrayer('2026-10-28', 'mincha', 'minyan', 'אוהל משה')
    await setPrayer('2026-10-28', 'mincha', 'alone')

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: { mincha: 'alone' }, torah: false }])
  })

  it('sets a place and removes it with null', async () => {
    await setPrayer('2026-10-28', 'mincha', 'minyan')
    await setPlace('2026-10-28', 'mincha', 'אוהל משה')

    expect((await allDays())[0].places).toStrictEqual({ mincha: 'אוהל משה' })

    await setPlace('2026-10-28', 'mincha', null)

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: { mincha: 'minyan' }, torah: false }])
  })

  it.each([
    ['ביחידות', 'alone'],
    ['unmarked', null],
  ] as const)('never stores a place on a prayer marked %s', async (_label, attendance) => {
    await setPrayer('2026-10-28', 'shacharit', 'minyan')
    await setPrayer('2026-10-28', 'mincha', attendance, 'אוהל משה')
    await setPlace('2026-10-28', 'mincha', 'אוהל משה')

    expect((await allDays())[0].places).toBeUndefined()
  })

  it('clearing a prayer on an empty day stores nothing', async () => {
    await setPrayer('2026-10-28', 'musaf', null)

    expect(await allDays()).toEqual([])
  })

  it('adding a learning entry stores only the entry, not a tick by hand', async () => {
    await addLearning('2026-10-28', gemara('shabbat', 12))

    expect(await allDays()).toStrictEqual([
      { date: '2026-10-28', prayers: {}, torah: false, learning: [gemara('shabbat', 12)] },
    ])
  })

  it('repeating last time\'s learning twice stores one entry', async () => {
    await repeatLearning('2026-10-28', mishna('berakhot', 3))
    await repeatLearning('2026-10-28', mishna('berakhot', 3))

    expect(await allDays()).toStrictEqual([
      { date: '2026-10-28', prayers: {}, torah: false, learning: [mishna('berakhot', 3)] },
    ])
  })

  it('repeating last time\'s learning goes after the day\'s other entries', async () => {
    await addLearning('2026-10-28', gemara('berakhot', 3))
    await repeatLearning('2026-10-28', mishna('berakhot', 3))

    expect((await allDays())[0].learning).toStrictEqual([gemara('berakhot', 3), mishna('berakhot', 3)])
  })

  it('keeps learning entries in the order they were added', async () => {
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await addLearning('2026-10-28', mishna('berakhot', 2))

    expect((await allDays())[0].learning).toStrictEqual([gemara('shabbat', 12), mishna('berakhot', 2)])
  })

  it('editing a learning entry replaces only it and leaves למדתי alone', async () => {
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await addLearning('2026-10-28', mishna('berakhot', 2))
    await replaceLearning('2026-10-28', 0, gemara('shabbat', 13))

    expect(await allDays()).toStrictEqual([
      { date: '2026-10-28', prayers: {}, torah: false, learning: [gemara('shabbat', 13), mishna('berakhot', 2)] },
    ])
  })

  it('deleting the last learning entry leaves nothing of the day it made', async () => {
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await removeLearning('2026-10-28', 0)

    expect(await allDays()).toEqual([])
  })

  it('deleting the last learning entry keeps a למדתי ticked by hand', async () => {
    await setTorah('2026-10-28', true)
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await removeLearning('2026-10-28', 0)

    expect(await allDays()).toStrictEqual([{ date: '2026-10-28', prayers: {}, torah: true }])
  })

  it('unticking למדתי keeps the learning entries and the day', async () => {
    await setTorah('2026-10-28', true)
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await setTorah('2026-10-28', false)

    expect(await allDays()).toStrictEqual([
      { date: '2026-10-28', prayers: {}, torah: false, learning: [gemara('shabbat', 12)] },
    ])
  })

  it('editing or deleting an entry that is no longer there changes nothing', async () => {
    await addLearning('2026-10-28', gemara('shabbat', 12))
    await replaceLearning('2026-10-28', 3, gemara('eruvin', 2))
    await removeLearning('2026-10-28', 3)

    expect((await allDays())[0].learning).toStrictEqual([gemara('shabbat', 12)])
  })
})
