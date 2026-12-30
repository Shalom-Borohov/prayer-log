import {
  amudGroups,
  linksOnDaf,
  type AmudGroup,
  type GemaraEntry,
  type PartnerTractates,
  type TractateParallels,
} from '../../domain/parallels'
import type { GemaraTractate } from '../../domain/tractates'
import type { LearningEntry } from '../../domain/types'
import dapimWith from './dapimWith.json'

const DAPIM_WITH: Partial<Record<GemaraTractate, number[]>> = dapimWith

const FILE_URLS = import.meta.glob<string>('./tractates/*.json', { eager: true, query: '?url', import: 'default' })

export interface LoadedParallels {
  groups: AmudGroup[]
  isPartial: boolean
}

export const hasParallels = (entry: LearningEntry): entry is GemaraEntry =>
  entry.kind === 'gemara' && Boolean(DAPIM_WITH[entry.tractate]?.includes(entry.daf))

async function loadTractate(tractate: GemaraTractate): Promise<TractateParallels> {
  const response = await fetch(FILE_URLS[`./tractates/${tractate}.json`])

  if (!response.ok) {
    throw new Error(`${tractate}: ${response.status}`)
  }

  return response.json()
}

export async function loadParallels(entry: GemaraEntry): Promise<LoadedParallels> {
  const source = await loadTractate(entry.tractate)
  const tractates = new Set(linksOnDaf(source, entry.daf).map(({ there }) => there.tractate))
  const partners: PartnerTractates = { [entry.tractate]: source }

  tractates.delete(entry.tractate)

  const results = await Promise.allSettled(
    [...tractates].map(async (tractate) => {
      partners[tractate] = await loadTractate(tractate)
    }),
  )

  const groups = amudGroups(entry, source, partners)

  if (groups.length === 0) {
    throw new Error(`${entry.tractate} ${entry.daf}: no parallels opened`)
  }

  return { groups, isPartial: results.some(({ status }) => status === 'rejected') }
}
