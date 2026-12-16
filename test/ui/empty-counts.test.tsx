import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../src/data/db'
import { freezeDate } from '../helpers/clock'
import { resetDb } from '../helpers/db'
import { day } from '../helpers/days'
import { renderAt } from '../helpers/renderAt'

const SUNDAY_FIRST_OF_MONTH = new Date(2026, 10, 1, 10).getTime()

async function figure(tableName: string, rowName: string) {
  const table = await screen.findByRole('table', { name: tableName })
  const row = within(table).getByRole('rowheader', { name: rowName }).closest('tr')

  if (!row) {
    throw new Error(`no row ${rowName}`)
  }

  return within(row).getByRole('cell')
}

describe('counts with nothing to count yet', () => {
  beforeEach(resetDb)
  freezeDate(SUNDAY_FIRST_OF_MONTH)

  it('השבוע shows a dash that reads as no data yet', async () => {
    renderAt('/tabs/today')

    for (const rowName of ['במניין', 'תפילין', 'טלית', 'למדתי תורה']) {
      const cell = await figure('השבוע', rowName)

      expect(within(cell).getByRole('img', { name: 'עוד אין נתונים' })).toHaveTextContent('–')
    }
  })

  it('סטטיסטיקה says there is no data yet in place of an empty prayer table and zero counts', async () => {
    await db.days.put(day('2026-10-30', { prayers: { shacharit: 'minyan' } }))
    renderAt('/tabs/stats')

    expect(await screen.findByText('עוד אין נתונים')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'לפי תפילה' })).not.toBeInTheDocument()
    expect(within(await figure('תורה', 'ימים עם לימוד')).getByRole('img', { name: 'עוד אין נתונים' })).toBeInTheDocument()
    expect(within(await figure('תפילין וטלית', 'תפילין')).getByRole('img', { name: 'עוד אין נתונים' })).toBeInTheDocument()
  })
})
