import { onScopeDispose } from 'vue'

export function onDispose(cleanup: () => void): void {
  onScopeDispose(() => {
    if (typeof document !== 'undefined') {
      cleanup()
    }
  }, true)
}
