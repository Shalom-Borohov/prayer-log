import { COMMON_COPY } from '../copy/common'

export function CountOf({ done, total }: { done: number; total: number }) {
  if (total === 0) {
    return (
      <span role="img" aria-label={COMMON_COPY.noData}>
        {COMMON_COPY.nothingCounted}
      </span>
    )
  }

  return COMMON_COPY.outOf(done, total)
}
