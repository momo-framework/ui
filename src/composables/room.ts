import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'

export function fitting(widths: number[], room: number, gap: number, more: number): number {
  const total = widths.reduce((sum, width) => sum + width + gap, -gap)
  if (total <= room) {
    return widths.length
  }
  let used = more
  let count = 0
  for (const width of widths) {
    used += width + gap
    if (used > room) {
      break
    }
    count++
  }
  return count
}

export function useFitting(options: { count: () => number, look: () => unknown, host: () => HTMLElement | null | undefined, own: string }): Ref<number> {
  const shown = ref(options.count())
  const widths = new Map<number, number>()
  let observer: ResizeObserver | undefined

  function fit(): void {
    const host = options.host()
    if (!host) {
      return
    }
    const style = getComputedStyle(host)
    const count = options.count()
    if (style.flexDirection.startsWith('column')) {
      shown.value = count
      return
    }
    const own = [...host.querySelectorAll<HTMLElement>(`:scope > ${options.own}`)]
    own.forEach(element => element.dataset.action !== 'more' && widths.set(Number(element.dataset.action), element.offsetWidth))
    const others = [...host.children].filter((child): child is HTMLElement => child instanceof HTMLElement && !child.matches(options.own))
    const gap = parseFloat(style.columnGap) || 0
    const sides = (parseFloat(style.paddingInlineStart) || 0) + (parseFloat(style.paddingInlineEnd) || 0)
    const taken = others.reduce((sum, element) => sum + element.offsetWidth + gap, 0)
    const more = own.find(element => element.dataset.action === 'more')?.offsetWidth ?? own[0]?.offsetHeight ?? 0
    shown.value = fitting(Array.from({ length: count }, (_, index) => widths.get(index) as number), host.clientWidth - sides - taken, gap, more)
  }

  watch(options.look, async () => {
    widths.clear()
    shown.value = options.count()
    await nextTick()
    fit()
  })

  watch(shown, fit, { flush: 'post' })

  onMounted(() => {
    fit()
    const host = options.host()
    if (host && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(fit)
      observer.observe(host)
    }
  })

  onBeforeUnmount(() => observer?.disconnect())

  return shown
}
