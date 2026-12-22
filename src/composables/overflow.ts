import { onBeforeUnmount, onMounted } from 'vue'

export function useOverflow(scroller: () => HTMLElement, changed: () => void): void {
  let sizes: ResizeObserver | undefined
  let contents: MutationObserver | undefined
  let frame = 0

  const signal = () => {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0
        changed()
      })
    }
  }

  const now = () => {
    cancelAnimationFrame(frame)
    frame = 0
    changed()
  }

  onMounted(() => {
    const element = scroller()
    changed()
    if (typeof ResizeObserver !== 'undefined') {
      sizes = new ResizeObserver(now)
      ;[element, ...element.children].forEach(part => sizes?.observe(part))
    }
    contents = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.target === element && record.type === 'childList') {
          record.removedNodes.forEach(node => node instanceof Element && sizes?.unobserve(node))
          record.addedNodes.forEach(node => node instanceof Element && sizes?.observe(node))
        }
      })
      signal()
    })
    contents.observe(element, { childList: true, subtree: true, characterData: true })
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    sizes?.disconnect()
    contents?.disconnect()
  })
}
