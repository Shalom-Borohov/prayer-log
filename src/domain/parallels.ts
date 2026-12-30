import { gematriya } from '@hebcal/core'
import { PARALLELS_LABELS, TRACTATE_NAMES } from '../copy/learning'
import type { GemaraTractate } from './tractates'
import type { LearningEntry } from './types'

interface ParallelLink {
  here: string[]
  there: { tractate: GemaraTractate; segments: string[] }
  isFound?: true
}

export interface TractateParallels {
  segments: Record<string, string>
  links: ParallelLink[]
}

export type PartnerTractates = Partial<Record<GemaraTractate, TractateParallels>>

export type GemaraEntry = Extract<LearningEntry, { kind: 'gemara' }>

export interface Passage {
  reference: string
  text: string
}

export interface ParallelPair {
  here: Passage
  there: Passage
  isFound: boolean
}

interface PassageGroup {
  key: string
  opening: string
  pairs: ParallelPair[]
}

export interface AmudGroup {
  label: string
  passages: PassageGroup[]
}

const OPENING_WORDS = 4

const GEMATRIYA_MARKS = /[׳״]/g

const amudOf = (segment: string) => segment.split(':')[0]

const dafOf = (segment: string) => Number.parseInt(segment, 10)

function pageLabel(amud: string): string {
  const daf = gematriya(dafOf(amud)).replace(GEMATRIYA_MARKS, '')

  return `${daf} ${amud.endsWith('a') ? PARALLELS_LABELS.amudAlef : PARALLELS_LABELS.amudBet}`
}

export const amudLabel = (tractate: GemaraTractate, amud: string) => `${TRACTATE_NAMES[tractate]} ${pageLabel(amud)}`

function passageOf(tractate: GemaraTractate, segments: string[], texts: Record<string, string>): Passage {
  const firstAmud = amudOf(segments[0])
  const lastAmud = amudOf(segments[segments.length - 1])
  const start = amudLabel(tractate, firstAmud)

  return {
    reference: firstAmud === lastAmud ? start : `${start} – ${pageLabel(lastAmud)}`,
    text: segments.map((segment) => texts[segment]).join(' '),
  }
}

function openingOf(text: string): string {
  const words = text.split(' ')

  return words.length > OPENING_WORDS ? `${words.slice(0, OPENING_WORDS).join(' ')}…` : text
}

export function linksOnDaf(source: TractateParallels, daf: number): ParallelLink[] {
  return source.links.filter(({ here }) => here.some((segment) => dafOf(segment) === daf))
}

export function amudGroups(entry: GemaraEntry, source: TractateParallels, partners: PartnerTractates): AmudGroup[] {
  const groups: AmudGroup[] = []

  for (const { here, there, isFound = false } of source.links) {
    const firstOnDaf = here.find((segment) => dafOf(segment) === entry.daf)
    const partner = partners[there.tractate]

    if (!firstOnDaf || !partner) {
      continue
    }

    const label = amudLabel(entry.tractate, amudOf(firstOnDaf))

    const pair = {
      here: passageOf(entry.tractate, here, source.segments),
      there: passageOf(there.tractate, there.segments, partner.segments),
      isFound,
    }

    let group = groups.find((existing) => existing.label === label)

    if (!group) {
      group = { label, passages: [] }
      groups.push(group)
    }

    const passage = group.passages.find(({ key }) => key === here[0])

    if (passage) {
      passage.pairs.push(pair)
    } else {
      group.passages.push({ key: here[0], opening: openingOf(pair.here.text), pairs: [pair] })
    }
  }

  return groups
}
