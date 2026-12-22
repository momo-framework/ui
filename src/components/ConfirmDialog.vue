<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import type { ConfirmOptions } from '../state/confirm.ts'
import { useT } from '../state/kit.ts'
import { useConfirmHost } from '../state/confirm.ts'
import Button from './Button.vue'
import Dialog from './Dialog.vue'

defineProps<{ unstyled?: boolean }>()

const t = useT()
const { pending, answer, enter } = useConfirmHost()
let leave: () => void
onMounted(() => {
  leave = enter()
})
onBeforeUnmount(() => leave())
const open = computed({
  get: () => pending.value !== null,
  set: () => answer(false),
})

const shown = shallowRef<ConfirmOptions | null>(null)
watch(pending, (value) => {
  if (value) {
    shown.value = value
  }
})
</script>

<template>
  <Dialog
    v-model:open="open"
    :title="shown?.title"
    :description="shown?.description"
    size="sm"
    role="alertdialog"
    :closable="false"
    :unstyled="unstyled"
  >
    <template #footer>
      <Button variant="outline" tone="neutral" :unstyled="unstyled" @click="answer(false)">
        {{ shown?.cancelLabel ?? t('cancel') }}
      </Button>
      <Button :tone="shown?.tone ?? 'primary'" :unstyled="unstyled" @click="answer(true)">
        {{ shown?.confirmLabel ?? t('confirm') }}
      </Button>
    </template>
  </Dialog>
</template>
