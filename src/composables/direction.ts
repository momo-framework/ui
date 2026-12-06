export function isRtl(element: Element | null | undefined): boolean {
  return element instanceof Element && getComputedStyle(element).direction === 'rtl'
}

export function inlineStep(event: KeyboardEvent, element: Element | null | undefined): -1 | 0 | 1 {
  const forward = isRtl(element) ? 'ArrowLeft' : 'ArrowRight'
  const backward = isRtl(element) ? 'ArrowRight' : 'ArrowLeft'
  return event.key === forward ? 1 : event.key === backward ? -1 : 0
}
