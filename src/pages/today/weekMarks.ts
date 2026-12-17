import { COMMON_COPY } from '../../copy/common'
import { LIST_SEPARATOR, weekdayName } from '../../domain/format'
import { isPrayerTrack, type Track, type TrackMark } from '../../domain/trackMarks'
import { PRAYERS } from '../../domain/types'
import { TODAY_COPY } from './copy'

export const WEEK_TRACKS = [...PRAYERS, 'torah', 'tefillin', 'tallit'] as const satisfies readonly Track[]

export const TRACK_NAMES = { ...COMMON_COPY.tracks, ...COMMON_COPY.worn } satisfies Record<Track, string>

const SPOKEN_MARKS = ['done', 'alone', 'shema', 'missed'] as const satisfies readonly TrackMark[]

type SpokenMark = (typeof SPOKEN_MARKS)[number]

function markWord(mark: SpokenMark, track: Track): string {
  if (mark === 'missed') {
    return COMMON_COPY.unmarked
  }

  if (!isPrayerTrack(track)) {
    return TODAY_COPY.marked
  }

  return COMMON_COPY.attendance[mark === 'done' ? 'minyan' : mark]
}

export function marksSentence(marks: TrackMark[], dates: string[], track: Track): string {
  return SPOKEN_MARKS.map((spoken) => ({
    spoken,
    days: dates.filter((_, index) => marks[index] === spoken).map(weekdayName),
  }))
    .filter(({ days }) => days.length > 0)
    .map(({ spoken, days }) => TODAY_COPY.markGroup(markWord(spoken, track), days))
    .join(LIST_SEPARATOR)
}
