import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import { useConfig } from '../state/kit.ts'
import * as ICON from './glyphs.ts'
import type { IconSource } from './types.ts'

export const SYSTEM_ICONS = {
  close: ICON.x,
  expand: ICON.chevronDown,
  collapse: ICON.chevronUp,
  previous: ICON.chevronLeft,
  next: ICON.chevronRight,
  check: ICON.check,
  clear: ICON.x,
} satisfies Record<string, IconSource>

export type SystemIcon = keyof typeof SYSTEM_ICONS

export function useSystemIcons(): ComputedRef<Record<SystemIcon, IconSource>> {
  const config = useConfig()
  return computed(() => ({ ...SYSTEM_ICONS, ...config.icons.system }))
}
