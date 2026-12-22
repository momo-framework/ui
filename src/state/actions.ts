import type { InjectionKey } from 'vue'

export const ACTIONS_HOST: InjectionKey<() => void> = Symbol('momo-actions')
