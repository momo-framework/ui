import { watch } from 'vue'

export function useTopLayer(element: () => HTMLElement | null | undefined, active: () => unknown): void {
  watch([element, active], ([el, on]) => {
    if (!el || !on || typeof el.showPopover !== 'function') {
      return
    }
    el.setAttribute('popover', 'manual')
    el.hidePopover()
    el.showPopover()
  }, { flush: 'post', immediate: true })
}
