import { createTheme, presets, toCss } from '@momo-framework/themes'
import { offCentreIcons, sizedHeights, smallCloses, SUBJECTS } from './story-geometry.ts'

const DENSITIES = ['compact', 'comfortable', 'spacious'] as const

interface Theme {
  title: string
  preset: string
  sheet: CSSStyleSheet
}

let themes: Theme[] | undefined

function everyTheme(): Theme[] {
  themes ??= Object.values(presets).flatMap(preset => DENSITIES.map((density) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(toCss(createTheme(preset, { density })))
    return { title: `${preset.name}/${density}`, preset: preset.name, sheet }
  }))
  return themes
}

export const themeCount = () => everyTheme().length

export function crookedIn(root: Document): string[] {
  if (!root.querySelector(SUBJECTS)) {
    return []
  }
  const found = new Set<string>()
  const page = root.documentElement
  const adopted = [...root.adoptedStyleSheets]
  const { preset: before } = page.dataset
  const tokens = root.getElementById('momo-tokens') as HTMLStyleElement
  tokens.disabled = true
  try {
    for (const { title, preset, sheet } of everyTheme()) {
      root.adoptedStyleSheets = [...adopted, sheet]
      page.dataset.preset = preset
      for (const fault of [...offCentreIcons(root, 0.3), ...sizedHeights(root), ...smallCloses(root)]) {
        found.add(`${title}: ${fault}`)
      }
    }
  }
  finally {
    root.adoptedStyleSheets = adopted
    tokens.disabled = false
    if (before === undefined) {
      delete page.dataset.preset
    }
    else {
      page.dataset.preset = before
    }
  }
  return [...found]
}
