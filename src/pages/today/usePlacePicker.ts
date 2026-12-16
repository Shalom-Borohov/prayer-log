import { useIonActionSheet, useIonAlert } from '@ionic/react'
import { COMMON_COPY } from '../../copy/common'
import { renamePlace, setPlace } from '../../data/repo'
import type { Prayer } from '../../domain/types'
import { useSave } from '../../hooks/useSave'
import { TODAY_COPY } from './copy'

const PLACE_INPUT = 'place'

const PLACE_ENTER_KEY_HINT = 'done'

const RETURN_KEY = 'Enter'

const IME_PROCESSING_KEY_CODE = 229

const NO_AUTOFILL = 'off'

const isPlaceInput = (values: unknown): values is { [PLACE_INPUT]: string } =>
  typeof values === 'object' && values !== null && PLACE_INPUT in values && typeof values[PLACE_INPUT] === 'string'

interface NameAlert {
  header: string
  message?: string
  startingName?: string
  onSave: (name: string) => void
}

export function usePlacePicker(date: string, prayer: Prayer, knownPlaces: string[]) {
  const [presentSheet] = useIonActionSheet()
  const [presentAlert, dismissAlert] = useIonAlert()
  const [presentMergeAlert] = useIonAlert()

  const save = useSave()

  const choose = (place: string | null) => void save(setPlace(date, prayer, place))

  function askName({ header, message, startingName, onSave }: NameAlert) {
    const saveName = (typed: string): boolean => {
      const name = typed.trim()

      if (!name) {
        return false
      }

      onSave(name)

      return true
    }

    const saveOnReturn = (event: KeyboardEvent) => {
      const savedOnReturn =
        event.key === RETURN_KEY &&
        !event.isComposing &&
        event.keyCode !== IME_PROCESSING_KEY_CODE &&
        event.target instanceof HTMLInputElement &&
        saveName(event.target.value)

      if (savedOnReturn) {
        void dismissAlert()
      }
    }

    void presentAlert({
      header,
      message,
      inputs: [
        {
          name: PLACE_INPUT,
          type: 'text',
          placeholder: TODAY_COPY.placeName,
          value: startingName,
          attributes: {
            'aria-label': TODAY_COPY.placeName,
            enterkeyhint: PLACE_ENTER_KEY_HINT,
            autocomplete: NO_AUTOFILL,
            onKeyDown: saveOnReturn,
          },
        },
      ],
      buttons: [
        { text: COMMON_COPY.cancel, role: 'cancel' },
        {
          text: TODAY_COPY.save,
          handler: (values) => {
            if (isPlaceInput(values)) {
              saveName(values[PLACE_INPUT])
            }
          },
        },
      ],
    })
  }

  const askNewPlace = () => askName({ header: TODAY_COPY.newPlaceHeader, onSave: choose })

  const rename = (from: string, to: string) => void save(renamePlace(from, to))

  function renameOrAskToMerge(from: string, to: string) {
    if (to === from) {
      return
    }

    if (!knownPlaces.includes(to)) {
      rename(from, to)

      return
    }

    void presentMergeAlert({
      header: TODAY_COPY.mergePlaces(from, to),
      buttons: [
        { text: COMMON_COPY.cancel, role: 'cancel' },
        { text: TODAY_COPY.mergePlacesConfirm, role: 'destructive', handler: () => rename(from, to) },
      ],
    })
  }

  const askRename = (current: string) =>
    askName({
      header: TODAY_COPY.renamePlaceHeader,
      message: TODAY_COPY.renamePlaceNote,
      startingName: current,
      onSave: (name) => renameOrAskToMerge(current, name),
    })

  return (current?: string) =>
    void presentSheet({
      header: TODAY_COPY.placeSheet(COMMON_COPY.prayers[prayer]),
      buttons: [
        ...knownPlaces.map((place) => ({
          text: place,
          ...(place === current && { role: 'selected' }),
          handler: () => choose(place),
        })),
        { text: TODAY_COPY.newPlace, handler: askNewPlace },
        ...(current
          ? [
              { text: TODAY_COPY.renamePlace, handler: () => askRename(current) },
              { text: TODAY_COPY.noPlace, role: 'destructive', handler: () => choose(null) },
            ]
          : []),
        { text: COMMON_COPY.cancel, role: 'cancel' },
      ],
    })
}
