import { fireEvent, waitFor } from '@testing-library/react'

export const overlaysSettled = () => new Promise((resolve) => setTimeout(resolve, 50))

function last(selector: string) {
  const elements = document.querySelectorAll(selector)
  const element = elements.item(elements.length - 1)

  if (!element) {
    throw new Error(`no element ${selector}`)
  }

  return element
}

const buttonTexts = (overlay: string, button: string) =>
  Array.from(last(overlay).querySelectorAll(button), (element) => element.textContent?.trim())

function buttonIn(overlay: string, button: string, text: string) {
  const match = Array.from(last(overlay).querySelectorAll(button)).find(
    (element) => element.textContent?.trim() === text,
  )

  if (!match) {
    throw new Error(`no ${overlay} button ${text}`)
  }

  return match
}

export const sheetHeader = () => last('ion-action-sheet .action-sheet-title').textContent

export const sheetButtons = () => buttonTexts('ion-action-sheet', '.action-sheet-button')

export const sheetButton = (text: string) => buttonIn('ion-action-sheet', '.action-sheet-button', text)

export const clickSheetButton = (text: string) => fireEvent.click(sheetButton(text))

const overlayEvent = (
  name: 'ionActionSheetDidPresent' | 'ionActionSheetDidDismiss' | 'ionAlertDidPresent' | 'ionAlertDidDismiss',
) =>
  new Promise((resolve) => {
    document.addEventListener(name, resolve, { once: true })
  })

export const actionSheetPresented = () => overlayEvent('ionActionSheetDidPresent')

export const actionSheetDismissed = () => overlayEvent('ionActionSheetDidDismiss')

export const alertShown = () => overlayEvent('ionAlertDidPresent')

export const alertDismissed = () => overlayEvent('ionAlertDidDismiss')

export const alertHeader = () => last('ion-alert .alert-title').textContent

export const alertMessage = () => last('ion-alert .alert-message').textContent

export const alertButtons = () => buttonTexts('ion-alert', '.alert-button')

export const alertInput = () => last('ion-alert input')

export const typeInAlert = (value: string) => fireEvent.input(alertInput(), { target: { value } })

export const clickAlertButton = (text: string) => fireEvent.click(buttonIn('ion-alert', '.alert-button', text))

export const toasts = () => Array.from(document.querySelectorAll('ion-toast'), (toast) => toast.message)

export async function clickToastButton(text: string) {
  const button = await waitFor(() => {
    const buttons = last('ion-toast').shadowRoot?.querySelectorAll('.toast-button')
    const match = buttons && Array.from(buttons).find((element) => element.textContent?.trim() === text)

    if (!match) {
      throw new Error(`no toast button ${text}`)
    }

    return match
  })

  fireEvent.click(button)
}
