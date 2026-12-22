import { defineComponent, h, ref } from 'vue'
import { Button, DataTable, Dialog, Select } from '@momo-framework/ui'

const options = Array.from({ length: 2000 }, (_, at) => ({ value: at, label: `Street ${at % 97}, house ${at}` }))
const rows = Array.from({ length: 1000 }, (_, id) => ({ id, name: `Client ${(id * 7919) % 1000}`, sum: (id * 31) % 977 }))
const columns = [{ key: 'name', label: 'Name', sortable: true }, { key: 'sum', label: 'Sum', sortable: true, numeric: true }]

export const scene = defineComponent({
  props: { part: { type: String, required: true } },
  setup(props) {
    const open = ref(false)
    const chosen = ref(null)
    const sort = ref(null)
    const parts = {
      select: () => h(Select, { 'aria-label': 'Address', 'searchable': true, options, 'modelValue': chosen.value, 'onUpdate:modelValue': value => (chosen.value = value) }),
      dialog: () => [
        h(Button, { id: 'dialog', onClick: () => (open.value = true) }, () => 'Open'),
        h(Dialog, { 'open': open.value, 'onUpdate:open': value => (open.value = value), 'title': 'Order' }, () => h(DataTable, { columns, rows: rows.slice(0, 20) })),
      ],
      table: () => h(DataTable, { columns, rows, 'sort': sort.value, 'onUpdate:sort': value => (sort.value = value) }),
    }
    return () => h('main', parts[props.part]())
  },
})
