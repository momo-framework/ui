<script setup lang="ts">
import { ref } from 'vue'
import { Accordion, Combobox, DataTable, DateRangePicker, defineColumns, defineDefaults, Field, Form, Input, NumberInput, Select } from '../../src/index.ts'
import type { GlobalPassThrough, PickerRange } from '../../src/index.ts'

interface Patient { id: number, name: string, born: Date | null }

const countries: { code: 'AM' | 'GE', name: string }[] = [{ code: 'AM', name: 'Armenia' }, { code: 'GE', name: 'Georgia' }]
const options = [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]
const sections = [{ value: 'a', title: 'A' }]
const one = ref<number | null>(null)
const many = ref<number[]>([])
const either = ref<number | number[] | null>(null)
const several = ref(false)
const code = ref<'AM' | 'GE' | null>(null)
const codes = ref<('AM' | 'GE')[]>([])
const open = ref<string | null>(null)
const opened = ref<string[]>([])
const range = ref<PickerRange<`${number}-${number}-${number}` | string> | null>(null)
const visit = ref({ email: '', age: 1 as number | null })
const patients: Patient[] = []

const columns = defineColumns<Patient>([
  { key: 'name', label: 'Name' },
  { key: 'born', label: 'Born', format: (row, value) => value?.getFullYear() ?? row.name },
  { key: 'age', label: 'Age', computed: true, format: row => row.name.length },
])
// @ts-expect-error a misspelt field
defineColumns<Patient>([{ key: 'nme', label: 'Name' }])
// @ts-expect-error a computed column without a format
defineColumns<Patient>([{ key: 'age', label: 'Age', computed: true }])

defineDefaults({ Button: { size: 'sm', variant: 'soft' }, Grid: { columns: 2 } })
// @ts-expect-error no such size
defineDefaults({ Button: { size: 'small' } })
// @ts-expect-error no such component
defineDefaults({ Buton: { size: 'sm' } })

const parts: GlobalPassThrough[] = [
  { table: { cell: 'x', row: { class: 'y' } }, probe: { icon: 'z' } },
  // @ts-expect-error a cell belongs to a table
  { button: { cell: 'x' } },
]
</script>

<template>
  <div :data-parts="parts.length">
    <Select v-model="one" :options="options" />
    <Select v-model="many" :options="options" multiple />
    <Select v-model="either" :options="options" :multiple="several" />
    <Select v-model="code" :options="countries" value-key="code" label-key="name"><template #option="{ option }">{{ option.name.length }}</template></Select>
    <Select v-model="codes" :options="countries" value-key="code" label-key="name" multiple />
    <Combobox v-model="code" :options="countries" value-key="code" label-key="name" @select="option => option.name.length" />
    <Accordion v-model="open" :items="sections" />
    <Accordion v-model="opened" :items="sections" multiple />
    <DateRangePicker v-model:range="range" />
    <DataTable :rows="patients" :columns="columns" row-key="id"><template #cell-name="{ row }">{{ row.name.length }}</template></DataTable>
    <Form v-slot="{ field }" v-model:values="visit">
      <Field v-slot="{ control }" v-bind="field('email')"><Input v-bind="control" /></Field>
      <Field v-slot="{ control }" v-bind="field('age')"><NumberInput v-bind="control" /></Field>
      <!-- @vue-expect-error no such field -->
      <Field v-bind="field('phone')" />
      <Field v-slot="{ control }" v-bind="field('email')">
        <!-- @vue-expect-error a text in a field of numbers -->
        <NumberInput v-bind="control" />
      </Field>
    </Form>
    <!-- @vue-expect-error one value for several -->
    <Select v-model="one" :options="options" multiple />
    <!-- @vue-expect-error several values for one -->
    <Select v-model="many" :options="options" />
    <!-- @vue-expect-error a number for a code -->
    <Select v-model="one" :options="countries" value-key="code" label-key="name" />
    <!-- @vue-expect-error no such key -->
    <Select v-model="code" :options="countries" value-key="cod" label-key="name" />
    <!-- @vue-expect-error one value for several -->
    <Accordion v-model="open" :items="sections" multiple />
  </div>
</template>
