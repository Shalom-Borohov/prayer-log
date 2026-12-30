import { Fragment, useEffect, useRef, useState } from 'react'
import type { ParallelPair, Passage } from '../../../domain/parallels'
import { compareWording, wordsOf, type WordingRun } from '../../../domain/wordDiff'
import { PARALLELS_COPY } from './copy'

const LONGEST_SIDE_BY_SIDE = 25

const CLOSENESS_NOTES = {
  identical: PARALLELS_COPY.identical,
  close: null,
  mostlyDifferent: PARALLELS_COPY.mostlyDifferent,
} as const

const isOwn = (run: WordingRun | undefined) => run?.kind === 'own'

const wordCount = (runs: WordingRun[]) => runs.reduce((count, { text }) => count + wordsOf(text).length, 0)

const foldedWordCount = (runs: WordingRun[]) => wordCount(visibleRuns(runs, false).runs)

interface VisibleRuns {
  runs: WordingRun[]
  foldedStart: boolean
  foldedEnd: boolean
}

function visibleRuns(runs: WordingRun[], isWhole: boolean): VisibleRuns {
  const canFold = !isWhole && runs.some(({ kind }) => kind === 'shared')
  const foldedStart = canFold && isOwn(runs[0])
  const foldedEnd = canFold && isOwn(runs.at(-1))

  return { runs: runs.slice(foldedStart ? 1 : 0, foldedEnd ? -1 : undefined), foldedStart, foldedEnd }
}

function Run({ run }: { run: WordingRun }) {
  if (run.kind === 'different') {
    return <mark>{run.text}</mark>
  }

  return run.kind === 'own' ? <span className="own-wording">{run.text}</span> : run.text
}

interface PassageTextProps {
  passage: Passage
  spokenReference?: string
  visible: VisibleRuns
  isWhole: boolean
  onShowWhole: () => void
}

function PassageText({ passage, spokenReference, visible, isWhole, onShowWhole }: PassageTextProps) {
  const text = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (isWhole) {
      text.current?.focus({ preventScroll: true })
    }
  }, [isWhole])

  const showWhole = (
    <button
      type="button"
      className="show-whole"
      aria-label={PARALLELS_COPY.showWhole(passage.reference)}
      onClick={onShowWhole}
    >
      {PARALLELS_COPY.folded}
    </button>
  )

  return (
    <div>
      <h4 aria-label={spokenReference}>{passage.reference}</h4>
      <p ref={text} tabIndex={-1}>
        {visible.foldedStart && <>{showWhole} </>}
        {visible.runs.map((run, index) => (
          <Fragment key={index}>
            {index > 0 && ' '}
            <Run run={run} />
          </Fragment>
        ))}
        {visible.foldedEnd && <> {showWhole}</>}
      </p>
    </div>
  )
}

export function ParallelCard({ pair }: { pair: ParallelPair }) {
  const [whole, setWhole] = useState({ here: false, there: false })
  const wording = compareWording(pair.here.text, pair.there.text)
  const here = visibleRuns(wording.here, whole.here)
  const there = visibleRuns(wording.there, whole.there)
  const note = CLOSENESS_NOTES[wording.closeness]
  const isSideBySide =
    Math.max(foldedWordCount(wording.here), foldedWordCount(wording.there)) <= LONGEST_SIDE_BY_SIDE

  return (
    <article className="inset-group parallel-card" data-side-by-side={isSideBySide || undefined}>
      {pair.isFound && <p className="found-by-search">{PARALLELS_COPY.foundBySearch}</p>}
      <div className="parallel-pair">
        <PassageText
          passage={pair.here}
          spokenReference={pair.isFound ? PARALLELS_COPY.foundReference(pair.here.reference) : undefined}
          visible={here}
          isWhole={whole.here}
          onShowWhole={() => setWhole((current) => ({ ...current, here: true }))}
        />
        <PassageText
          passage={pair.there}
          visible={there}
          isWhole={whole.there}
          onShowWhole={() => setWhole((current) => ({ ...current, there: true }))}
        />
      </div>
      {note && <p className="closeness">{note}</p>}
    </article>
  )
}
