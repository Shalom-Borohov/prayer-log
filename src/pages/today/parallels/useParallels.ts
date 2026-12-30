import { useCallback, useEffect, useState } from 'react'
import { loadParallels, type LoadedParallels } from '../../../data/parallels/loadParallels'
import type { GemaraEntry } from '../../../domain/parallels'

type Progress = 'opening' | 'retrying' | 'settled'

export function useParallels(entry: GemaraEntry) {
  const [opened, setOpened] = useState<LoadedParallels | null>(null)
  const [progress, setProgress] = useState<Progress>('opening')

  const load = useCallback(
    () =>
      loadParallels(entry)
        .catch(() => null)
        .then((loaded) => {
          setOpened((current) => loaded ?? current)
          setProgress('settled')

          return loaded !== null && !loaded.isPartial
        }),
    [entry],
  )

  useEffect(() => {
    void load()
  }, [load])

  function retry() {
    setProgress('retrying')

    return load()
  }

  return { opened, progress, retry }
}
