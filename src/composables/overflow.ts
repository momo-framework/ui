import { onBeforeUnmount, onMounted } from 'vue'

export function useOverflow(scroller: () => HTMLElement, changed: () => void): void {
  let sizes: ResizeObserver | undefined
  let contents: MutationObserver | undefined

  onMounted(() => {
    const element = scroller()
    changed()
    if (typeof ResizeObserver !== 'undefined') {
      sizes = new ResizeObserver(changed)
    }
    const follow = () => {
      sizes?.disconnect()
      ;[element, ...element.children].forEach(part => sizes?.observe(part))
    }
    follow()
    contents = new MutationObserver((records) => {
      if (records.some(record => record.target === element && record.type === 'childList')) {
        follow()
      }
      changed()
    })
    contents.observe(element, { childList: true, subtree: true, characterData: true })
  })

  onBeforeUnmount(() => {
    sizes?.disconnect()
    contents?.disconnect()
  })
}
