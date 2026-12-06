import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue'

function useTokenValue(name: () => string) {
  const value = ref('')
  const read = () => {
    value.value = getComputedStyle(document.documentElement).getPropertyValue(name()).trim()
  }
  let observer: MutationObserver | undefined
  onMounted(() => {
    requestAnimationFrame(read)
    observer = new MutationObserver(() => requestAnimationFrame(read))
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'style'] })
  })
  onBeforeUnmount(() => observer?.disconnect())
  return value
}

export const TokenValue = defineComponent({
  props: { name: { type: String, required: true } },
  setup(props) {
    const value = useTokenValue(() => props.name)
    return () => h('span', { class: 'sb-code' }, value.value)
  },
})

export const Swatch = defineComponent({
  props: { name: { type: String, required: true }, label: { type: String, default: '' } },
  setup(props) {
    return () => h('div', { class: 'sb-swatch' }, [
      h('span', { style: { background: `var(${props.name})` } }),
      h('strong', { style: { fontSize: 'var(--m-font-size-sm)', fontWeight: 'var(--m-font-weight-medium)' } }, props.label || props.name.replace('--m-', '')),
      h('span', { class: 'sb-code' }, props.name),
      h(TokenValue, { name: props.name }),
    ])
  },
})

export const Step = defineComponent({
  props: { name: { type: String, required: true }, label: { type: String, required: true } },
  setup(props) {
    const value = useTokenValue(() => props.name)
    return () => h('div', { class: 'sb-step', title: `${props.name}: ${value.value}` }, [
      h('span', { style: { background: `var(${props.name})` } }),
      h('span', { class: 'sb-code' }, props.label),
    ])
  },
})
