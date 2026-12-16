import { useIonToast } from '@ionic/react'
import { useCallback, useRef } from 'react'
import { COMMON_COPY } from '../copy/common'

export const TOAST_DURATION_MS = 2500

export const UNDO_TOAST_DURATION_MS = 10_000

const TOPMOST_BOTTOM_BAR = 'ion-tabs [slot="bottom"]'

export type OfferUndo = (message: string, undo: () => void) => void

export function useToast() {
  const [presentToast] = useIonToast()

  const toast = (message: string) => presentToast({ message, duration: TOAST_DURATION_MS, position: 'top' })

  return { toast }
}

export function useUndoToast() {
  const [presentToast, dismissToast] = useIonToast()
  const pending = useRef(Promise.resolve())
  const shownToastGone = useRef(Promise.resolve())

  const inTurn = useCallback((step: () => Promise<void>) => {
    pending.current = pending.current.then(step).catch(() => undefined)
  }, [])

  const dismissShown = useCallback(async () => {
    await dismissToast()
    await shownToastGone.current
  }, [dismissToast])

  const dismiss = useCallback(() => inTurn(dismissShown), [inTurn, dismissShown])

  const offerUndo: OfferUndo = (message, undo) =>
    inTurn(async () => {
      await dismissShown()

      const anchor = document.querySelector<HTMLElement>(TOPMOST_BOTTOM_BAR)

      await new Promise<void>((presented) => {
        shownToastGone.current = new Promise<void>((gone) => {
          presentToast({
            message,
            duration: UNDO_TOAST_DURATION_MS,
            position: 'bottom',
            ...(anchor && { positionAnchor: anchor }),
            buttons: [{ text: COMMON_COPY.restore, handler: undo }],
            onDidPresent: () => presented(),
            onDidDismiss: () => gone(),
          }).catch(() => {
            presented()
            gone()
          })
        })
      })
    })

  return { offerUndo, dismiss }
}
