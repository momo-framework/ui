import { computed, inject, provide } from 'vue'
import type { ComputedRef, InjectionKey } from 'vue'

export type PanelRoom = 'fill' | 'aside' | null

const ROOM: InjectionKey<ComputedRef<PanelRoom>> = Symbol('momo-panel-room')

export function usePanelRoom(): ComputedRef<PanelRoom> {
  return inject(ROOM, () => computed(() => null), true)
}

export function providePanelRoom(room: () => PanelRoom): void {
  provide(ROOM, computed(room))
}
