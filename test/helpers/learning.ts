import type { GemaraEntry } from '../../src/domain/parallels'
import type { LearningEntry } from '../../src/domain/types'
import type { GemaraTractate, MishnaTractate } from '../../src/domain/tractates'

export const gemara = (tractate: GemaraTractate, daf: number): GemaraEntry => ({ kind: 'gemara', tractate, daf })

export const mishna = (tractate: MishnaTractate, chapter: number): LearningEntry => ({
  kind: 'mishna',
  tractate,
  chapter,
})
