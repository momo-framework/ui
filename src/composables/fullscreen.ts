import { onDispose } from './dispose.ts'
import { computed, onMounted, ref, toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'

export function useFullscreen(target?: MaybeRefOrGetter<HTMLElement | null | undefined>) {
  const supported = ref(false)
  const element = ref<Element | null>(null)
  const sync = () => {
    element.value = document.fullscreenElement
  }

  onMounted(() => {
    supported.value = Boolean(document.fullscreenEnabled)
    sync()
    document.addEventListener('fullscreenchange', sync)
  })
  onDispose(() => document.removeEventListener('fullscreenchange', sync))

  const node = () => toValue(target) ?? document.documentElement
  const active = computed(() => {
    const own = toValue(target)
    return element.value !== null && (own == null || element.value === own)
  })

  const enter = async (): Promise<boolean> => {
    if (!supported.value || active.value) {
      return false
    }
    try {
      await node().requestFullscreen()
      return true
    }
    catch {
      return false
    }
  }
  const exit = async (): Promise<boolean> => {
    if (!document.fullscreenElement) {
      return false
    }
    try {
      await document.exitFullscreen()
      return true
    }
    catch {
      return false
    }
  }
  const toggle = () => (active.value ? exit() : enter())

  return { supported, active, enter, exit, toggle }
}
