import { variable } from '@momo-framework/themes'
import type { TokenTree } from '@momo-framework/themes'

const REFERENCE = /\{([\w.-]+)\}/g

export function tokens(component: string, tree: TokenTree, prefix = 'm'): Record<string, string> {
  const out: Record<string, string> = {}
  const walk = (node: TokenTree, path: string[]) => {
    for (const [key, value] of Object.entries(node)) {
      if (value === undefined) {
        continue
      }
      if (typeof value === 'object') {
        walk(value, [...path, key])
      }
      else {
        out[variable([...path, key], prefix)] = String(value).replace(REFERENCE, (_, ref: string) => `var(${variable(ref.split('.'), prefix)})`)
      }
    }
  }
  walk(tree, [component])
  return out
}
