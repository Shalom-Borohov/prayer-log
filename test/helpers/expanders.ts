export function expanderOf(element: Element) {
  const expander = element.closest('.expander')

  if (!expander) {
    throw new Error('not inside an expander')
  }

  return expander
}

export const animatedIn = (element: Element) => expanderOf(element).hasAttribute('data-animate')
