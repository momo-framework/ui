import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { withViewTransition } from '../composables/view-transition.ts'
import type { ShellLayout, ShellNavigation, ShellReveal } from './shell.ts'

const NAVIGATIONS: ShellNavigation[] = ['start', 'end', 'top', 'bottom']
const REVEALS: ShellReveal[] = ['always', 'hover', 'scroll']

export interface ShellChoice {
  navigation: ComputedRef<ShellNavigation>
  reveal: ComputedRef<ShellReveal>
  layout: ComputedRef<ShellLayout>
  set: (change: Partial<ShellLayout>) => void
}

function readLayout(key: string): Partial<ShellLayout> {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') ?? {}) as Partial<ShellLayout>
  }
  catch {
    return {}
  }
}

function writeLayout(key: string, layout: ShellLayout): void {
  try {
    localStorage.setItem(key, JSON.stringify(layout))
  }
  catch {
    return
  }
}

export function useShellLayout(
  props: { navigation: ShellNavigation, reveal: ShellReveal, persist: string | false },
  collapsed: Ref<boolean>,
  tell: { navigation: (value: ShellNavigation) => void, reveal: (value: ShellReveal) => void },
): ShellChoice {
  const chosenNavigation = ref<ShellNavigation | null>(null)
  const chosenReveal = ref<ShellReveal | null>(null)
  watch(() => props.navigation, () => (chosenNavigation.value = null))
  watch(() => props.reveal, () => (chosenReveal.value = null))
  const navigation = computed(() => chosenNavigation.value ?? props.navigation)
  const reveal = computed(() => chosenReveal.value ?? props.reveal)
  const layout = computed<ShellLayout>(() => ({ navigation: navigation.value, reveal: reveal.value, collapsed: collapsed.value }))

  watch(layout, (value) => {
    if (props.persist) {
      writeLayout(props.persist, value)
    }
  })

  onMounted(() => {
    if (!props.persist) {
      return
    }
    const saved = readLayout(props.persist)
    chosenNavigation.value = NAVIGATIONS.find(item => item === saved.navigation) ?? chosenNavigation.value
    chosenReveal.value = REVEALS.find(item => item === saved.reveal) ?? chosenReveal.value
    if (typeof saved.collapsed === 'boolean') {
      collapsed.value = saved.collapsed
    }
  })

  async function apply(change: Partial<ShellLayout>): Promise<void> {
    if (change.navigation && change.navigation !== navigation.value) {
      chosenNavigation.value = change.navigation
      tell.navigation(change.navigation)
    }
    if (change.reveal && change.reveal !== reveal.value) {
      chosenReveal.value = change.reveal
      tell.reveal(change.reveal)
    }
    if (change.collapsed !== undefined) {
      collapsed.value = change.collapsed
    }
    await nextTick()
  }

  return {
    navigation,
    reveal,
    layout,
    set: (change) => {
      if (change.navigation && change.navigation !== navigation.value) {
        void withViewTransition(() => apply(change), 'morph')
      }
      else {
        void apply(change)
      }
    },
  }
}

export function useCompact(breakpoint: () => number, widened: () => void): Ref<boolean> {
  const compact = ref(false)
  let stop: (() => void) | undefined

  onMounted(() => {
    const query = window.matchMedia(`(max-width: ${breakpoint() - 0.02}px)`)
    const sync = () => {
      compact.value = query.matches
      if (!compact.value) {
        widened()
      }
    }
    sync()
    query.addEventListener('change', sync)
    stop = () => query.removeEventListener('change', sync)
  })
  onBeforeUnmount(() => stop?.())

  return compact
}
