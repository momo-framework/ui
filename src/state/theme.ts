import { ref } from 'vue'
import type { Ref } from 'vue'
import type { MomoUIConfig } from '../config.ts'
import { perApp } from './kit.ts'

export type ColorMode = 'light' | 'dark' | 'system'

export interface ColorModeSource {
  mode: Ref<ColorMode>
  set: (mode: ColorMode) => void
}

const STORAGE = 'momo-theme'
const DARK = '(prefers-color-scheme: dark)'
const systemChanges = ref(0)
let listening = false

function followSystem(): void {
  if (listening || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return
  }
  listening = true
  window.matchMedia(DARK).addEventListener?.('change', () => systemChanges.value++)
}

const stateOf = perApp((): { source: ColorModeSource | null, own: Ref<ColorMode> } => ({ source: null, own: ref('system') }))

export function bindColorMode(config: MomoUIConfig, source: ColorModeSource | null): void {
  stateOf(config).source = source
}

export function useColorMode() {
  const { source, own } = stateOf()
  const mode = source?.mode ?? own
  followSystem()

  const set = (value: ColorMode) => {
    if (source) {
      source.set(value)
      return
    }
    own.value = value
    if (typeof document === 'undefined') {
      return
    }
    if (value === 'system') {
      delete document.documentElement.dataset.theme
    }
    else {
      document.documentElement.dataset.theme = value
    }
    try {
      localStorage.setItem(STORAGE, value)
    }
    catch {
      return
    }
  }

  const restore = () => {
    if (source) {
      return
    }
    try {
      const saved = localStorage.getItem(STORAGE)
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        set(saved)
      }
    }
    catch {
      return
    }
  }

  const resolved = (): 'light' | 'dark' => {
    if (mode.value !== 'system') {
      return mode.value
    }
    void systemChanges.value
    return typeof window !== 'undefined' && window.matchMedia?.(DARK).matches ? 'dark' : 'light'
  }

  return { mode, set, restore, resolved }
}
