import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { addLearning, allDays, removeLearning, repeatLearning, restoreLearning, restorePrayer, setPrayer, setWorn } from '../../src/data/repo'
import type { DayRecord } from '../../src/domain/types'
import { resetDb } from '../helpers/db'
import { gemara, mishna } from '../helpers/learning'

const DATE = '2026-10-28'

const TISHA_BAV = '2027-08-12'

async function storedDay(): Promise<DayRecord> {
  const stored = await db.days.get(DATE)

  if (!stored) {
    throw new Error('no stored day')
  }

  return stored
}

describe('undoing a clear', () => {
  beforeEach(resetDb)

  it('brings back a cleared שחרית with its place and both checks', async () => {
    await setPrayer(DATE, 'shacharit', 'minyan', 'הגדול')
    const before = await storedDay()
    await setPrayer(DATE, 'shacharit', null)

    await restorePrayer(before, 'shacharit')

    expect(await allDays()).toStrictEqual([before])
  })

  it('leaves a check unticked when it was unticked before the clear', async () => {
    await setPrayer(DATE, 'shacharit', 'alone')
    await setWorn(DATE, 'tallit', false)
    const before = await storedDay()
    await setPrayer(DATE, 'shacharit', null)

    await restorePrayer(before, 'shacharit')

    expect(await allDays()).toStrictEqual([{ date: DATE, prayers: { shacharit: 'alone' }, torah: false, tefillin: true }])
  })

  it('keeps a prayer marked after the clear', async () => {
    await setPrayer(DATE, 'maariv', 'minyan', 'הקטן')
    const before = await storedDay()
    await setPrayer(DATE, 'maariv', null)
    await setPrayer(DATE, 'mincha', 'alone')

    await restorePrayer(before, 'maariv')

    expect(await allDays()).toStrictEqual([
      { date: DATE, prayers: { mincha: 'alone', maariv: 'minyan' }, places: { maariv: 'הקטן' }, torah: false },
    ])
  })

  it('leaves a prayer marked again before the undo as it was marked', async () => {
    await setPrayer(DATE, 'maariv', 'minyan', 'הקטן')
    const before = await storedDay()
    await setPrayer(DATE, 'maariv', null)
    await setPrayer(DATE, 'maariv', 'alone')

    await restorePrayer(before, 'maariv')

    expect(await allDays()).toStrictEqual([{ date: DATE, prayers: { maariv: 'alone' }, torah: false }])
  })

  it('leaves the checks alone on ט׳ באב, where clearing שחרית keeps them', async () => {
    await setWorn(TISHA_BAV, 'tefillin', true)
    await setPrayer(TISHA_BAV, 'shacharit', 'alone')
    const before = await db.days.get(TISHA_BAV)
    await setPrayer(TISHA_BAV, 'shacharit', null)
    await setWorn(TISHA_BAV, 'tefillin', false)

    if (!before) {
      throw new Error('no stored day')
    }

    await restorePrayer(before, 'shacharit')

    expect((await db.days.get(TISHA_BAV))?.tefillin).toBeUndefined()
  })

  it('puts a deleted learning entry back in its place, leaving the stored tick alone', async () => {
    const learning = [gemara('shabbat', 12), mishna('berakhot', 2)]
    await addLearning(DATE, gemara('shabbat', 12))
    await addLearning(DATE, mishna('berakhot', 2))
    await removeLearning(DATE, 0)

    await restoreLearning(DATE, learning, 0)

    expect(await allDays()).toStrictEqual([{ date: DATE, prayers: {}, torah: false, learning }])
  })

  it('adds nothing when the same place was logged again meanwhile', async () => {
    await addLearning(DATE, gemara('shabbat', 12))
    await removeLearning(DATE, 0)
    await repeatLearning(DATE, gemara('shabbat', 12))

    await restoreLearning(DATE, [gemara('shabbat', 12)], 0)

    expect((await storedDay()).learning).toStrictEqual([gemara('shabbat', 12)])
  })

  it('brings back one of two entries for the same place', async () => {
    const learning = [gemara('shabbat', 12), gemara('shabbat', 12)]
    await addLearning(DATE, gemara('shabbat', 12))
    await addLearning(DATE, gemara('shabbat', 12))
    await removeLearning(DATE, 1)

    await restoreLearning(DATE, learning, 1)

    expect((await storedDay()).learning).toStrictEqual(learning)
  })

  it('brings back the only entry of a day that has since been removed', async () => {
    await restoreLearning(DATE, [gemara('shabbat', 12)], 0)

    expect(await allDays()).toStrictEqual([{ date: DATE, prayers: {}, torah: false, learning: [gemara('shabbat', 12)] }])
  })
})
