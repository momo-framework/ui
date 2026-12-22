<script setup lang="ts">
const phone = ref<string | null>(null)
</script>

<template>
  <MCard>
    <MButton>Save</MButton>
    <MField label="Name"><MInput model-value="Ani" /></MField>
    <MDataTable :columns="[{ key: 'name', label: 'Name' }]" :rows="[{ id: 1, name: 'Ani' }]" />
    <MBarChart :categories="['Mon', 'Tue']" :series="[{ name: 'Visits', data: [1, 2] }]" label="Visits" />
    <MMap :point="{ latitude: 40.18, longitude: 44.51 }" label="Yerevan" />
    <MMarkdown value="**bold**" />
    <MImageField label="Photo" />
    <MPhoneInput v-model="phone" aria-label="Phone" />
    <MQrCode value="https://momo.example" label="Link" />
  </MCard>
</template>
