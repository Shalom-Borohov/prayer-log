import type { Track, TrackMark } from '../domain/trackMarks'
import { NO_CAPTURE_CLASS } from '../usage/usageTracking'
import './MarkBars.css'

interface MarkBarsProps {
  bars: readonly { track: Track; mark: TrackMark }[]
  label?: string
}

export function MarkBars({ bars, label }: MarkBarsProps) {
  const speech = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }

  return (
    <span className={`mark-bars ${NO_CAPTURE_CLASS}`} {...speech}>
      {bars.map(({ track, mark }, index) => (
        <i key={index} className={`mark-bar bar-${mark} bar-track-${track}`} />
      ))}
    </span>
  )
}
