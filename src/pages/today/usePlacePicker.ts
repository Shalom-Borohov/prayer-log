import { useIonActionSheet, useIonAlert } from '@ionic/react'
import { COMMON_COPY } from '../../copy/common'
import { setPlace } from '../../data/repo'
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

export function usePlacePicker(date: string, prayer: Prayer, knownPlaces: string[]) {
  const [presentSheet] = useIonActionSheet()
  const [presentAlert, dismissAlert] = useIonAlert()

  const save = useSave()

  const choose = (place: string | null) => void save(setPlace(date, prayer, place))

  const saveNewPlace = (typed: string): boolean => {
    const name = typed.trim()

    if (!name) {
      return false
    }

    choose(name)

    return true
  }

  const saveOnReturn = (event: KeyboardEvent) => {
    const savedOnReturn =
      event.key === RETURN_KEY &&
      !event.isComposing &&
      event.keyCode !== IME_PROCESSING_KEY_CODE &&
      event.target instanceof HTMLInputElement &&
      saveNewPlace(event.target.value)

    if (savedOnReturn) {
      void dismissAlert()
    }
  }

  const askNewPlace = () =>
    void presentAlert({
      header: TODAY_COPY.newPlaceHeader,
      inputs: [
        {
          name: PLACE_INPUT,
          type: 'text',
          placeholder: TODAY_COPY.placeName,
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
              saveNewPlace(values[PLACE_INPUT])
            }
          },
        },
      ],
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
        ...(current ? [{ text: TODAY_COPY.noPlace, role: 'destructive', handler: () => choose(null) }] : []),
        { text: COMMON_COPY.cancel, role: 'cancel' },
      ],
    })
}
