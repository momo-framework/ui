import { onMounted, readonly, ref } from 'vue'
import type { Ref } from 'vue'

export function useMounted(): Readonly<Ref<boolean>> {
  const mounted = ref(false)
  onMounted(() => {
    mounted.value = true
  })
  return readonly(mounted)
}
