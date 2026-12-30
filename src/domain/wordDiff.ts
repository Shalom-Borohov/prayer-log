type WordingKind = 'shared' | 'different' | 'own'

type Closeness = 'identical' | 'close' | 'mostlyDifferent'

export interface WordingRun {
  kind: WordingKind
  text: string
}

interface Wording {
  here: WordingRun[]
  there: WordingRun[]
  closeness: Closeness
}

const LONGEST_DIFFERENCE = 3

const MOSTLY_DIFFERENT_BELOW = 0.3

const NOT_A_LETTER = /[^א-ת]/g

const SPACE_BETWEEN_WORDS = /(?<=[א-ת].*?)\s+(?=\S*[א-ת])/

export const wordsOf = (passage: string) => passage.split(SPACE_BETWEEN_WORDS)

const comparable = (word: string) => word.replace(NOT_A_LETTER, '')

function sharedLengths(here: string[], there: string[]): number[][] {
  const lengths = Array.from({ length: here.length + 1 }, () => new Array<number>(there.length + 1).fill(0))

  for (let hereIndex = here.length - 1; hereIndex >= 0; hereIndex -= 1) {
    for (let thereIndex = there.length - 1; thereIndex >= 0; thereIndex -= 1) {
      lengths[hereIndex][thereIndex] =
        here[hereIndex] === there[thereIndex]
          ? lengths[hereIndex + 1][thereIndex + 1] + 1
          : Math.max(lengths[hereIndex + 1][thereIndex], lengths[hereIndex][thereIndex + 1])
    }
  }

  return lengths
}

function sharedWords(here: string[], there: string[]) {
  const lengths = sharedLengths(here, there)
  const shared = { here: new Set<number>(), there: new Set<number>() }
  let hereIndex = 0
  let thereIndex = 0

  while (hereIndex < here.length && thereIndex < there.length) {
    if (here[hereIndex] === there[thereIndex]) {
      shared.here.add(hereIndex)
      shared.there.add(thereIndex)
      hereIndex += 1
      thereIndex += 1
    } else if (lengths[hereIndex + 1][thereIndex] >= lengths[hereIndex][thereIndex + 1]) {
      hereIndex += 1
    } else {
      thereIndex += 1
    }
  }

  return shared
}

interface WordRun {
  kind: WordingKind
  words: string[]
}

function mergeNeighbours(runs: WordRun[]): WordRun[] {
  const merged: WordRun[] = []

  for (const { kind, words } of runs) {
    const last = merged.at(-1)

    if (last?.kind === kind) {
      last.words.push(...words)
    } else {
      merged.push({ kind, words: [...words] })
    }
  }

  return merged
}

function runsOf(words: string[], shared: Set<number>): WordingRun[] {
  const matched = mergeNeighbours(
    words.map((word, index) => ({ kind: shared.has(index) ? 'shared' : 'different', words: [word] })),
  )

  const stretches = matched.map<WordRun>((run) =>
    run.kind === 'different' && run.words.length > LONGEST_DIFFERENCE ? { ...run, kind: 'own' } : run,
  )

  const joined = stretches.map<WordRun>((run, index) => {
    const neighbours = [stretches[index - 1], stretches[index + 1]].filter(Boolean)
    const isLone = run.kind === 'shared' && run.words.length === 1 && neighbours.length > 0

    return isLone && neighbours.every(({ kind }) => kind === 'own') ? { ...run, kind: 'own' } : run
  })

  return mergeNeighbours(joined).map(({ kind, words: runWords }) => ({ kind, text: runWords.join(' ') }))
}

function closenessOf(here: string[], there: string[], sharedCount: number): Closeness {
  if (sharedCount === here.length && sharedCount === there.length) {
    return 'identical'
  }

  return sharedCount / Math.min(here.length, there.length) < MOSTLY_DIFFERENT_BELOW ? 'mostlyDifferent' : 'close'
}

export function compareWording(here: string, there: string): Wording {
  const hereWords = wordsOf(here)
  const thereWords = wordsOf(there)
  const shared = sharedWords(hereWords.map(comparable), thereWords.map(comparable))

  return {
    here: runsOf(hereWords, shared.here),
    there: runsOf(thereWords, shared.there),
    closeness: closenessOf(hereWords, thereWords, shared.here.size),
  }
}
