import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type { ShellReveal } from './shell.ts'

const LEAVE_DELAY = 280
const PEEK_TIME = 1200
const TOP_ZONE = 64
const NOTICEABLE_SCROLL = 6

export interface ShellVisibility {
  concealed: ComputedRef<boolean>
  show: () => void
  hide: () => void
  enter: () => void
  leave: () => void
  peek: () => void
  close: () => void
  onKey: (event: KeyboardEvent) => void
}

function useScrollDirection(active: () => boolean, moved: (hidden: boolean) => void): void {
  let lastY = 0
  let frame = 0

  const onScroll = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const y = window.scrollY
      if (Math.abs(y - lastY) < NOTICEABLE_SCROLL) {
        return
      }
      moved(y > lastY && y > TOP_ZONE)
      lastY = y
    })
  }

  watch(active, (on) => {
    if (typeof window === 'undefined') {
      return
    }
    window.removeEventListener('scroll', onScroll)
    if (on) {
      moved(false)
      lastY = window.scrollY
      window.addEventListener('scroll', onScroll, { passive: true })
    }
  }, { immediate: true, flush: 'post' })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', onScroll)
  })
}

export function useShellReveal({ reveal, open, drawer, hovering }: { reveal: Ref<ShellReveal>, open: Ref<boolean>, drawer: Ref<boolean>, hovering: Ref<boolean> }): ShellVisibility {
  const hidden = ref(reveal.value === 'hover')
  watch(reveal, (value) => {
    hidden.value = value === 'hover'
  })
  const concealed = computed(() => hidden.value && !open.value && (reveal.value === 'scroll' || hovering.value))
  let timer: ReturnType<typeof setTimeout> | undefined

  const show = () => {
    clearTimeout(timer)
    if (drawer.value) {
      open.value = true
    }
    else {
      hidden.value = false
    }
  }

  const hide = () => {
    clearTimeout(timer)
    if (drawer.value) {
      open.value = false
    }
    else if (reveal.value !== 'always') {
      hidden.value = true
    }
  }

  useScrollDirection(() => reveal.value === 'scroll', value => (hidden.value = value))
  onBeforeUnmount(() => clearTimeout(timer))

  return {
    concealed,
    show,
    hide,
    enter: () => clearTimeout(timer),
    leave: () => {
      if (hovering.value) {
        clearTimeout(timer)
        timer = setTimeout(hide, LEAVE_DELAY)
      }
    },
    peek: () => {
      show()
      timer = setTimeout(hide, PEEK_TIME)
    },
    close: () => {
      open.value = false
      if (hovering.value) {
        hide()
      }
    },
    onKey: (event) => {
      if (event.key !== 'Escape') {
        return
      }
      if (open.value) {
        event.stopPropagation()
        open.value = false
      }
      else if (hovering.value && !concealed.value) {
        hide()
      }
    },
  }
}
