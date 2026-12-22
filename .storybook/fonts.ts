import { presets } from '@momo-framework/themes'
import type { PresetName } from '@momo-framework/themes'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/noto-sans-armenian/400.css'
import '@fontsource/noto-sans-armenian/500.css'

const FILES: Record<string, () => Promise<unknown>> = {
  '@fontsource/inter/400.css': () => import('@fontsource/inter/400.css'),
  '@fontsource/inter/500.css': () => import('@fontsource/inter/500.css'),
  '@fontsource/geist-sans/400.css': () => import('@fontsource/geist-sans/400.css'),
  '@fontsource/geist-sans/500.css': () => import('@fontsource/geist-sans/500.css'),
  '@fontsource/geist-sans/600.css': () => import('@fontsource/geist-sans/600.css'),
  '@fontsource/geist-mono/400.css': () => import('@fontsource/geist-mono/400.css'),
  '@fontsource/ibm-plex-sans/400.css': () => import('@fontsource/ibm-plex-sans/400.css'),
  '@fontsource/ibm-plex-sans/600.css': () => import('@fontsource/ibm-plex-sans/600.css'),
  '@fontsource/source-sans-3/400.css': () => import('@fontsource/source-sans-3/400.css'),
  '@fontsource/source-sans-3/600.css': () => import('@fontsource/source-sans-3/600.css'),
  '@fontsource/noto-sans/400.css': () => import('@fontsource/noto-sans/400.css'),
  '@fontsource/noto-sans/600.css': () => import('@fontsource/noto-sans/600.css'),
}

export function loadFonts(preset: string, every: boolean): Promise<unknown> {
  const wanted = every ? Object.keys(FILES) : presets[preset as PresetName].options.fonts
  return Promise.all(wanted.map(file => FILES[file]?.()))
}
