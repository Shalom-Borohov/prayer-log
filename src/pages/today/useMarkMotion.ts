import { useEffect, useState } from 'react'

export const MARK_MOTION_MS = 1200

export function useMarkMotion<Mark>() {
  const [motion, setMotion] = useState<{ mark: Mark } | null>(null)

  useEffect(() => {
    if (!motion) {
      return
    }

    const timer = setTimeout(() => setMotion(null), MARK_MOTION_MS)

    return () => clearTimeout(timer)
  }, [motion])

  return {
    played: motion?.mark,
    play: (mark: Mark) => setMotion({ mark }),
    stop: () => setMotion(null),
  }
}
