export function watchVisible(root: HTMLElement | undefined, selector: string, seen: (elements: HTMLElement[]) => void): () => void {
  if (!root || typeof IntersectionObserver === 'undefined') {
    return () => undefined
  }
  const observer = new IntersectionObserver((entries) => {
    const visible = entries.filter(entry => entry.isIntersecting && entry.intersectionRatio > 0.6).map(entry => entry.target as HTMLElement)
    if (visible.length > 0) {
      seen(visible)
    }
  }, { root, threshold: [0.6] })
  root.querySelectorAll(selector).forEach(element => observer.observe(element))
  return () => observer.disconnect()
}
