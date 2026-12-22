import { defineComponent, h } from 'vue'
import { DataTable, Select, Tree } from '@momo-framework/ui'

const COUNT = 100_000
const textOf = at => `Record ${at}${at % 7 === 0 ? ', a longer note that takes a second line in a narrow column of the table' : ''}`

const PARTS = {
  table: () => {
    const rows = Array.from({ length: COUNT }, (_, id) => ({ id, name: textOf(id), sum: id % 977 }))
    const columns = [{ key: 'id', label: 'ID', width: '8rem' }, { key: 'name', label: 'Name' }, { key: 'sum', label: 'Sum', numeric: true }]
    return () => h(DataTable, { columns, rows, virtual: true, style: 'height: 600px' })
  },
  tree: () => {
    const nodes = Array.from({ length: COUNT }, (_, id) => ({ id: String(id), label: textOf(id) }))
    return () => h(Tree, { nodes, 'virtual': true, 'aria-label': 'Records', 'style': 'height: 600px; overflow: auto' })
  },
  select: () => {
    const options = Array.from({ length: COUNT }, (_, at) => ({ value: at, label: textOf(at) }))
    return () => h(Select, { options, 'virtual': true, 'aria-label': 'Record', 'modelValue': 0 })
  },
}

export const scene = defineComponent({
  props: { part: { type: String, required: true } },
  setup(props) {
    const draw = PARTS[props.part]()
    return () => h('main', { style: 'width: 480px' }, [draw()])
  },
})
