<script setup lang="ts">
import { ref } from 'vue'
import { parseDate, rules } from './kit.ts'

const phone = ref<string | null>(null)
const day = parseDate('2026-12-22', 'en-GB')
const problem = rules.email('Not an email')('ani')
</script>

<template>
  <MCard>
    <MButton>Save</MButton>
    <MField label="Name"><MInput model-value="Ani" /></MField>
    <MDataTable :columns="[{ key: 'name', label: 'Name' }]" :rows="[{ id: 1, name: 'Ani' }]" />
    <p>{{ day }} {{ problem }}</p>
    <MBarChart :categories="['Mon', 'Tue']" :series="[{ name: 'Visits', data: [1, 2] }]" label="Visits" />
    <MMap :point="{ latitude: 40.18, longitude: 44.51 }" label="Yerevan" />
    <MMarkdown value="**bold**" />
    <MImageField label="Photo" />
    <MPhoneInput v-model="phone" aria-label="Phone" />
    <MQrCode value="https://momo.example" label="Link" />
  </MCard>
</template>
