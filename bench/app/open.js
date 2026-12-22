import { defineComponent, h, ref } from 'vue'
import { Button, Dialog } from '@momo-framework/ui'

export const scene = defineComponent({
  setup() {
    const open = ref(false)
    const smooth = async () => {
      const { startSmoothScroll } = await import('@momo-framework/motion/smooth')
      await startSmoothScroll()
      document.documentElement.dataset.smooth = ''
    }
    return () => h('main', { style: 'min-height: 300vh' }, [
      h(Button, { id: 'dialog', onClick: () => (open.value = true) }, () => 'Open'),
      h(Button, { id: 'smooth', onClick: smooth }, () => 'Smooth'),
      h(Dialog, { 'open': open.value, 'onUpdate:open': value => (open.value = value), 'title': 'Order' }, () => 'Text'),
    ])
  },
})
