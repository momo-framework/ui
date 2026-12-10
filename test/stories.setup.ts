import { afterEach, beforeEach } from 'vitest'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset } from '../src/index.ts'
import { offCentreIcons, sizedHeights, smallCloses } from './story-geometry.ts'

const DENSITIES = ['compact', 'comfortable', 'spacious'] as const

function crooked() {
  const found = new Set<string>()
  try {
    for (const preset of Object.values(presets)) {
      for (const density of DENSITIES) {
        applyPreset(createTheme(preset, { density }))
        for (const fault of [...offCentreIcons(document, 0.3), ...sizedHeights(document), ...smallCloses(document)]) {
          found.add(`${preset.name}/${density}: ${fault}`)
        }
      }
    }
  }
  finally {
    applyPreset(createTheme(presets.material, {}))
  }
  return [...found]
}

const heard: string[] = []
const original = console.warn

beforeEach(() => {
  heard.length = 0
  console.warn = (...args: unknown[]) => {
    const text = args.map(String).join(' ')
    if (text.includes('[Vue warn]')) {
      heard.push(text.split('\n')[0] as string)
    }
    original(...args)
  }
})

afterEach(() => {
  const faults = crooked()
  if (faults.length > 0) {
    throw new Error(`The story is crooked in some theme:\n${faults.join('\n')}`)
  }
  console.warn = original
  if (heard.length > 0) {
    throw new Error(`The story made Vue warn: ${heard.join('; ')}`)
  }
})
