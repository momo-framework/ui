import { colors, createTheme, presets, surfaces } from '@momo-framework/themes'
import type { PresetName, ThemeOptions } from '@momo-framework/themes'
import type { ArgTypesEnhancer, Preview, VueRenderer } from '@storybook/vue3-vite'
import { setup } from '@storybook/vue3-vite'
import { icons as lucide } from '@iconify-json/lucide'
import { applyPreset, ConfirmDialog, install, registerIconCollection, ToastViewport } from '../src/index.ts'
import { gsapEngine } from '@momo-framework/motion/gsap'
import { registerAll } from '../src/all.ts'
import type { MomoUIConfig } from '../src/index.ts'
import '../src/styles/all.css'
import '@momo-framework/qrcode/styles.css'
import '../stories/stories.css'
import './docs.css'
import { storedScheme } from './brand.ts'
import { storedLanguage } from './language.ts'
import { MomoDocsContainer, MomoDocsPage } from './docs.ts'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/geist-sans/400.css'
import '@fontsource/geist-sans/500.css'
import '@fontsource/geist-sans/600.css'
import '@fontsource/geist-mono/400.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/600.css'
import '@fontsource/noto-sans-armenian/400.css'
import '@fontsource/noto-sans-armenian/500.css'

registerIconCollection('lucide', lucide)

applyPreset(createTheme(presets.material, {}))

const configs = new Set<MomoUIConfig>()
const TEST_SPEED = 1000

setup((app) => {
  configs.add(install(app, { preset: false, motion: { speed: import.meta.env.MODE === 'test' ? TEST_SPEED : 1, engine: gsapEngine() } }))
  registerAll(app)
})

const item = (value: string, title = value) => ({ value, title })

const quietControls: ArgTypesEnhancer<VueRenderer> = context => Object.fromEntries(
  Object.entries(context.argTypes).map(([name, argType]) => {
    const category = argType.table?.category
    const silent = name === 'pt' || name === 'as' || category === 'slots' || category === 'events' || category === 'expose'
    return [name, silent ? { ...argType, control: false as const } : argType]
  }),
)

const LONGEST_WAIT = 2000

const moving = (root: Document) => root.querySelector('.m-ripple > span') !== null
  || root.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity)

const quiet = async (root: Document) => {
  const until = performance.now() + LONGEST_WAIT
  while (moving(root) && performance.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 16))
  }
}

const preview: Preview = {
  afterEach: async ({ canvasElement }) => {
    if (import.meta.env.MODE === 'test') {
      await quiet(canvasElement.ownerDocument)
    }
  },
  globalTypes: {
    preset: { description: 'Preset: the design language', toolbar: { title: 'Preset', icon: 'paintbrush', items: Object.keys(presets).map(n => item(n)), dynamicTitle: true } },
    primary: { description: 'Primary colour', toolbar: { title: 'Primary', icon: 'circle', items: [item('default'), item('noir'), ...Object.keys(colors).map(n => item(n))], dynamicTitle: true } },
    surface: { description: 'Greys of surfaces and text', toolbar: { title: 'Surface', icon: 'contrast', items: [item('default'), ...Object.keys(surfaces).map(n => item(n))], dynamicTitle: true } },
    density: { description: 'Height of controls and rows', toolbar: { title: 'Density', icon: 'grow', items: [item('default'), item('compact'), item('comfortable'), item('spacious')], dynamicTitle: true } },
    ripple: { description: 'Wave from the pointer', toolbar: { title: 'Ripple', icon: 'lightning', items: [item('default'), item('on'), item('off')], dynamicTitle: true } },
    inputVariant: { description: 'Fields', toolbar: { title: 'Fields', icon: 'form', items: [item('outlined'), item('filled')], dynamicTitle: true } },
    scheme: { description: 'Colour scheme', toolbar: { title: 'Scheme', icon: 'mirror', items: [item('light'), item('dark')], dynamicTitle: true } },
    dir: { description: 'Direction of the text', toolbar: { title: 'Direction', icon: 'transfer', items: [item('ltr', 'LTR'), item('rtl', 'RTL')], dynamicTitle: true } },
    locale: { description: 'Words the components say', toolbar: { title: 'Language', icon: 'globe', items: [item('en', 'English'), item('ru', 'Русский'), item('hy', 'Հայերեն')], dynamicTitle: true } },
  },
  initialGlobals: { preset: 'material', primary: 'default', surface: 'default', density: 'default', ripple: 'default', inputVariant: 'outlined', scheme: storedScheme(), dir: 'ltr', locale: storedLanguage() },
  argTypesEnhancers: [quietControls],
  decorators: [
    (story, context) => {
      const g = context.globals
      const options: ThemeOptions = { inputVariant: g.inputVariant }
      if (g.primary !== 'default') options.primary = g.primary
      if (g.surface !== 'default') options.surface = g.surface
      if (g.density !== 'default') options.density = g.density
      if (g.ripple !== 'default') options.ripple = g.ripple === 'on'
      applyPreset(createTheme(presets[g.preset as PresetName] ?? presets.material, options))
      for (const config of configs) {
        void config.i18n.setLocale(g.locale as string)
      }
      document.documentElement.dataset.theme = g.scheme
      document.documentElement.lang = g.locale
      document.documentElement.dir = g.dir

      const bleed = Boolean(context.parameters.bleed)
      const docs = context.viewMode === 'docs'
      const classes = ['sb-momo', bleed ? 'sb-momo--bleed' : '', docs ? 'sb-momo--docs' : ''].filter(Boolean).join(' ')
      return {
        components: { story, ToastViewport, ConfirmDialog },
        template: `<div class="${classes}" dir="${g.dir}"><story /><ToastViewport /><ConfirmDialog /></div>`,
      }
    },
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'none' },
    a11y: { test: 'error' },
    docs: { container: MomoDocsContainer, page: MomoDocsPage, toc: { headingSelector: 'h2, h3', title: 'On this page' }, canvas: { sourceState: 'hidden', withToolbar: false } },
  },
  tags: ['autodocs'],
}

export default preview
