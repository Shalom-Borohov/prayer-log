import type { LearningEntry } from '../../../domain/types'

export const REPEAT_TAP_MS = 500

export interface OneTapLog {
  entry: LearningEntry
  savedAt: number
}

export const savedNow = (entry: LearningEntry): OneTapLog => ({ entry, savedAt: performance.now() })

export const isRepeatTap = ({ savedAt }: OneTapLog) => performance.now() - savedAt < REPEAT_TAP_MS
