import type { ComponentName } from '../../dist/index.js'

export function stylesFor(names: readonly ComponentName[]): string
export function momoStyles(options: { components: readonly ComponentName[] }): {
  name: string
  resolveId: (id: string) => string | undefined
  load: (id: string) => string | undefined
}
