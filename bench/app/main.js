import '@momo-framework/ui/styles.css'
import { createApp } from 'vue'
import MomoUI from '@momo-framework/ui'
import { gsapEngine } from '@momo-framework/motion/gsap'

const SCENES = {
  open: () => import('./open.js'),
  input: () => import('./input.js'),
  scroll: () => import('./scroll.js'),
  leaks: () => import('./leaks.js'),
}

const words = new URLSearchParams(location.search)
const { scene } = await SCENES[words.get('scene') ?? 'open']()
const app = createApp(scene, { part: words.get('part') ?? '' })
app.use(MomoUI, { motion: { engine: gsapEngine() } })
app.mount('#app')
document.documentElement.dataset.ready = ''
