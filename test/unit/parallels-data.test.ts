import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hasParallels } from '../../src/data/parallels/loadParallels'
import type { TractateParallels } from '../../src/domain/parallels'
import { GEMARA_TRACTATES, placeRange } from '../../src/domain/tractates'
import { gemara } from '../helpers/learning'

const FOLDER = 'src/data/parallels/tractates'

const SEGMENT = /^(\d+)[ab]:\d+$/

const files = new Map<string, TractateParallels>(
  readdirSync(FOLDER).map((name) => [name.replace('.json', ''), JSON.parse(readFileSync(join(FOLDER, name), 'utf8'))]),
)

describe('the shipped parallels', () => {
  it('has one file for each tractate with Bavli text', () => {
    const withoutText = ['shekalim', 'kinnim', 'middot']

    expect([...files.keys()].toSorted()).toEqual(
      GEMARA_TRACTATES.filter((tractate) => !withoutText.includes(tractate)).toSorted(),
    )
  })

  it.each(GEMARA_TRACTATES.filter((tractate) => files.has(tractate)))('%s: every link leads to text, and the button shows on exactly the linked dapim', (tractate) => {
    const { segments, links } = files.get(tractate)!
    const { first, last } = placeRange(gemara(tractate, 0))

    const missing = links.filter(
      ({ here, there }) =>
        here.some((segment) => !segments[segment]) ||
        there.segments.some((segment) => !files.get(there.tractate)?.segments[segment]),
    )

    const linkedDapim = new Set(links.flatMap(({ here }) => here).map((segment) => Number(SEGMENT.exec(segment)?.[1])))

    const dapimWithButton = Array.from({ length: last - first + 1 }, (_, offset) => first + offset).filter((daf) =>
      hasParallels(gemara(tractate, daf)),
    )

    expect(missing).toHaveLength(0)
    expect([...linkedDapim].toSorted((lower, higher) => lower - higher)).toEqual(dapimWithButton)
  })

  it('lists the marked parallels of a passage before the found ones', () => {
    const outOfOrder = [...files].flatMap(([tractate, { links }]) =>
      links
        .filter(({ here, isFound }, index) => !isFound && links[index - 1]?.isFound && links[index - 1].here[0] === here[0])
        .map(({ here }) => `${tractate} ${here[0]}`),
    )

    expect(outOfOrder).toEqual([])
  })

  it('says that a pair was found in both of its tractates', () => {
    const sideOf = (tractate: string, segments: string[]) => `${tractate} ${segments.join()}`

    const found = [...files].flatMap(([tractate, { links }]) =>
      links
        .filter(({ isFound }) => isFound)
        .map(({ here, there }) => [sideOf(tractate, here), sideOf(there.tractate, there.segments)]),
    )

    const names = new Set(found.map((sides) => sides.join(' = ')))

    expect(found).toHaveLength(854)
    expect(found.filter(([here, there]) => !names.has(`${there} = ${here}`))).toEqual([])
  })
})
