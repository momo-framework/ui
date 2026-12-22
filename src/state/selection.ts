import { computed, ref, toValue } from 'vue'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

export type SelectionRequest<Key> = { only: Key[] } | { except: Key[] }

export interface TableSelection<Key> {
  selection: Ref<Key[]>
  except: Ref<Key[] | null>
  count: ComputedRef<number>
  request: ComputedRef<SelectionRequest<Key>>
  chooseAll: () => void
  clear: () => void
}

export function useSelection<Key extends string | number>(total: MaybeRefOrGetter<number>): TableSelection<Key> {
  const selection = ref([]) as Ref<Key[]>
  const except = ref(null) as Ref<Key[] | null>
  return {
    selection,
    except,
    count: computed(() => (except.value ? Math.max(0, toValue(total) - except.value.length) : selection.value.length)),
    request: computed(() => (except.value ? { except: except.value } : { only: selection.value })),
    chooseAll: () => {
      selection.value = []
      except.value = []
    },
    clear: () => {
      selection.value = []
      except.value = null
    },
  }
}
