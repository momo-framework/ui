import type { App } from 'vue'
import { createSSRApp } from 'vue'
import { material } from '@momo-framework/themes'
import MomoCharts from '@momo-framework/charts'
import MomoMaps from '@momo-framework/maps'
import MomoMarkdown from '@momo-framework/markdown'
import MomoMedia from '@momo-framework/media'
import MomoPhone from '@momo-framework/phone'
import MomoQrCode from '@momo-framework/qrcode'
import { MomoUI } from './kit.ts'
import Page from './Page.vue'

export function createPage(): App {
  return createSSRApp(Page)
    .use(MomoUI, { preset: material, defaults: { Button: { size: 'sm' } } })
    .use(MomoCharts)
    .use(MomoMaps)
    .use(MomoMarkdown)
    .use(MomoMedia)
    .use(MomoPhone)
    .use(MomoQrCode)
}
