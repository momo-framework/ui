import { warn } from 'vue'

const said = new Set<string>()

export function warnOnce(key: string, message: string): void {
  if (!said.has(key)) {
    said.add(key)
    warn(message)
  }
}
