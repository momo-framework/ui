import { gsapEngine } from '@momo-framework/motion/gsap'
import { follow, momoPreview } from '@momo-framework/themes/storybook/preview'
import { setup } from '@storybook/vue3-vite'
import icons from 'virtual:momo-story-icons'
import '../src/styles/all.css'
import '@momo-framework/qrcode/styles.css'
import '@momo-framework/themes/storybook/stories.css'
import '@momo-framework/themes/storybook/docs.css'
import { registerAll } from '../src/all.ts'
import { applyPreset, ConfirmDialog, install, registerIconCollection, ToastViewport } from '../src/index.ts'
import '../stories/stories.css'
import { loadFonts } from './fonts.ts'

registerIconCollection('lucide', icons)

const TEST_SPEED = 1000
const testing = import.meta.env.MODE === 'test'

setup((app) => {
  follow(app, install(app, { preset: false, motion: { speed: testing ? TEST_SPEED : 1, engine: gsapEngine() } }))
  registerAll(app)
})

const LONGEST_WAIT = 2000

const moving = (root: Document) => root.querySelector('.m-ripple > span') !== null
  || root.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity)

const quiet = async (root: Document) => {
  const until = performance.now() + LONGEST_WAIT
  while (moving(root) && performance.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 16))
  }
}

export default {
  ...momoPreview({
    paint: applyPreset,
    beside: { ToastViewport, ConfirmDialog },
    colours: testing ? 'preset' : 'neutral',
    before: ({ preset }, parameters) => loadFonts(preset, testing || parameters.fonts === 'all'),
  }),
  tags: ['autodocs'],
  afterEach: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    if (testing) {
      await quiet(canvasElement.ownerDocument)
    }
  },
}
