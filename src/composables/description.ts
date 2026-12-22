import { onBeforeUnmount, onMounted, onUpdated, watch } from 'vue'
import type { Ref } from 'vue'

const ATTRIBUTE = 'aria-describedby'

function describe(element: Element, id: string, own: boolean): void {
  const before = element.getAttribute(ATTRIBUTE)
  const others = (before ?? '').split(/\s+/).filter(part => part && part !== id)
  const after = [...others, ...(own ? [id] : [])].join(' ')
  if (after === '') {
    element.removeAttribute(ATTRIBUTE)
  }
  else if (after !== before) {
    element.setAttribute(ATTRIBUTE, after)
  }
}

export function useDescription(anchor: Ref<HTMLElement | undefined>, id: string, open: Ref<boolean>, active: () => boolean): void {
  let described: Element | null = null

  const release = () => {
    if (described) {
      describe(described, id, false)
      described = null
    }
  }

  const sync = () => {
    const trigger = active() ? anchor.value?.firstElementChild ?? null : null
    if (described !== trigger) {
      release()
    }
    if (trigger) {
      describe(trigger, id, true)
      described = trigger
    }
  }

  onMounted(sync)
  onUpdated(sync)
  watch([open, active], sync, { flush: 'post' })
  onBeforeUnmount(release)
}
