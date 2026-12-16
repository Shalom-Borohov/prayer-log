import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { allDays, renamePlace } from '../../src/data/repo'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'

describe('renaming a place', () => {
  beforeEach(resetDb)

  it('renames the place on every day and prayer that has it, and nothing else', async () => {
    await db.days.bulkPut([
      day('2026-10-27', { prayers: { shacharit: 'minyan', mincha: 'minyan' }, places: { shacharit: 'אהל משה', mincha: 'בית יוסף' } }),
      day('2026-10-28', { prayers: { maariv: 'minyan' }, places: { maariv: 'אהל משה' } }),
      day('2026-10-29', { prayers: { maariv: 'minyan' }, places: { maariv: 'בית יוסף' } }),
    ])

    await renamePlace('אהל משה', 'אוהל משה')

    expect(await allDays()).toStrictEqual([
      day('2026-10-27', { prayers: { shacharit: 'minyan', mincha: 'minyan' }, places: { shacharit: 'אוהל משה', mincha: 'בית יוסף' } }),
      day('2026-10-28', { prayers: { maariv: 'minyan' }, places: { maariv: 'אוהל משה' } }),
      day('2026-10-29', { prayers: { maariv: 'minyan' }, places: { maariv: 'בית יוסף' } }),
    ])
  })

  it('joins two places when renamed to one already used', async () => {
    await db.days.bulkPut([
      day('2026-10-27', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'אהל משה' } }),
      day('2026-10-28', { prayers: { shacharit: 'minyan' }, places: { shacharit: 'בית יוסף' } }),
    ])

    await renamePlace('אהל משה', 'בית יוסף')

    expect((await allDays()).map((stored) => stored.places)).toStrictEqual([
      { shacharit: 'בית יוסף' },
      { shacharit: 'בית יוסף' },
    ])
  })
})
