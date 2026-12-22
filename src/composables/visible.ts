export function watchVisible(root: HTMLElement | undefined, selector: string, seen: (elements: HTMLElement[]) => void): () => void {
  if (!root || typeof IntersectionObserver === 'undefined') {
    return () => undefined
  }
  const visible = new Set<HTMLElement>()
  const watched = new Set<Element>()
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
        visible.add(entry.target as HTMLElement)
      }
      else {
        visible.delete(entry.target as HTMLElement)
      }
    }
    const order = [...root.querySelectorAll<HTMLElement>(selector)].filter(element => visible.has(element))
    if (order.length > 0) {
      seen(order)
    }
  }, { root, threshold: [0.6] })
  const sync = () => {
    const now = new Set(root.querySelectorAll(selector))
    now.forEach((element) => {
      if (!watched.has(element)) {
        watched.add(element)
        observer.observe(element)
      }
    })
    watched.forEach((element) => {
      if (!now.has(element)) {
        watched.delete(element)
        visible.delete(element as HTMLElement)
        observer.unobserve(element)
      }
    })
  }
  sync()
  const mutations = new MutationObserver(sync)
  mutations.observe(root, { childList: true, subtree: true })
  return () => {
    observer.disconnect()
    mutations.disconnect()
  }
}
