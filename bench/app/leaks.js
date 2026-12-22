import { defineComponent, getCurrentInstance, h, nextTick, shallowRef } from 'vue'
import { Dialog } from '@momo-framework/ui'

const picture = () => new Promise((done) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 400, height: 300 })
  canvas.getContext('2d').fillRect(0, 0, 200, 150)
  canvas.toBlob(blob => done(new File([blob], 'photo.png', { type: 'image/png' })))
})

const PARTS = {
  dialog: async () => () => h(Dialog, { open: true, title: 'Order' }, () => 'Text'),
  chart: async () => {
    const { BarChart } = await import('@momo-framework/charts')
    return () => h(BarChart, { categories: ['Mon', 'Tue'], series: [{ name: 'Visits', data: [1, 2] }], label: 'Visits' })
  },
  map: async (app) => {
    const [{ Map, MAPS }, { default: worker }] = await Promise.all([import('@momo-framework/maps'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?url')])
    app.provide(MAPS, { tiles: '/quiet.pmtiles', worker })
    return () => h(Map, { point: { latitude: 40.18, longitude: 44.51 }, label: 'Yerevan' })
  },
  image: async () => {
    const [{ ImageEditor }, file] = await Promise.all([import('@momo-framework/media'), picture()])
    return () => h(ImageEditor, { file, label: 'Photo' })
  },
}

const READY = { dialog: '[role="dialog"]', chart: '.m-chart svg path', map: 'canvas.maplibregl-canvas', image: '.m-image-editor img' }
const wait = time => new Promise(done => setTimeout(done, time))

export const scene = defineComponent({
  props: { part: { type: String, required: true } },
  setup(props) {
    const shown = shallowRef(null)
    const { app } = getCurrentInstance().appContext
    window.cycle = async () => {
      window.draw ??= await PARTS[props.part](app)
      shown.value = window.draw
      for (let attempt = 0; attempt < 400 && !document.querySelector(READY[props.part]); attempt++) {
        await wait(10)
      }
      if (!document.querySelector(READY[props.part])) {
        throw new Error(`${props.part} did not appear`)
      }
      await wait(30)
      shown.value = null
      await nextTick()
      for (let attempt = 0; attempt < 200 && document.querySelector(READY[props.part]); attempt++) {
        await wait(10)
      }
    }
    return () => h('main', { style: 'width: 480px' }, shown.value ? [h(shown.value)] : [])
  },
})
