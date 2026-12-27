import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'postcss'
import type { AtRule } from 'postcss'
import { describe, expect, it } from 'vitest'
import { sheets } from './sheets.ts'

const componentsDir = join(process.cwd(), 'src/components')

const components = readdirSync(componentsDir, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.vue')).map(file => ({ file, source: readFileSync(join(componentsDir, file), 'utf8') }))

function declarations(css: string): { property: string, value: string, line: string }[] {
  const out: { property: string, value: string, line: string }[] = []
  for (const [line, property, value] of css.matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;{}]+);/g)) {
    out.push({ property: property!, value: value!.trim(), line: line! })
  }
  return out
}

function offenders(test: (declaration: { property: string, value: string }) => boolean, skip: string[] = []): string[] {
  return sheets
    .filter(sheet => !skip.includes(sheet.file))
    .flatMap(sheet => declarations(sheet.css).filter(test).map(d => `${sheet.file}: ${d.line}`))
}

const PHYSICAL = /^(margin|padding|border|inset)-(left|right|top|bottom)(-|$)|^(left|right|top|bottom)$/
const SPACING = /^(gap|row-gap|column-gap|padding(-[a-z]+)*|margin(-[a-z]+)*|inset(-[a-z]+)*|top|bottom|left|right|width|height|min-width|min-height|max-width|max-height|inline-size|block-size|min-inline-size|min-block-size|max-inline-size|max-block-size|flex-basis)$/
const HAIRLINE = /^-?[0-2](\.\d+)?px$/
const TIME = /(?<![\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/

describe('standards of the styles', () => {
  it('shows a hover only where the pointer can hover', () => {
    const stuck: string[] = []
    sheets.forEach(({ file, css }) => parse(css).walkRules(/:hover/, (rule) => {
      const parent = rule.parent
      if (!rule.selector.includes('::-webkit-scrollbar') && !(parent?.type === 'atrule' && (parent as AtRule).params === '(hover: hover)')) {
        stuck.push(`${file}: ${rule.selector}`)
      }
    }))
    expect(stuck).toEqual([])
  })

  it('keeps every rule inside a layer of the kit', () => {
    const loose = sheets.filter(sheet => !['index.css'].includes(sheet.file)).flatMap((sheet) => {
      const outside: string[] = []
      let depth = 0
      let inLayer = false
      for (const token of sheet.css.matchAll(/@layer [\w.,\s]+;|@layer [\w.]+\s*\{|[{}]/g)) {
        const text = token[0]
        if (text.endsWith(';')) {
          continue
        }
        if (text.startsWith('@layer')) {
          if (depth === 0) {
            inLayer = true
          }
          depth++
          continue
        }
        if (text === '{') {
          if (depth === 0 && !inLayer) {
            outside.push(sheet.file)
          }
          depth++
        }
        else {
          depth--
          if (depth === 0) {
            inLayer = false
          }
        }
      }
      return outside
    })

    expect([...new Set(loose)]).toEqual(['base.css'])
  })

  it('uses logical properties so that RTL needs no extra rule', () => {
    expect(offenders(d => PHYSICAL.test(d.property))).toEqual([])
  })

  it('takes lengths of spacing and size from tokens', () => {
    const literal = (value: string) => value.split(/[\s,()]+/).some(part => /^-?\d*\.?\d+(px|rem)$/.test(part) && !HAIRLINE.test(part))
    expect(offenders(d => SPACING.test(d.property) && literal(d.value), ['tokens.css'])).toEqual([])
  })

  it('reaches a deep part of a component that holds other components only through its own scope', () => {
    const containers = ['dialog', 'panel', 'alert', 'tabs', 'toast', 'card', 'timeline', 'collapsible', 'stat', 'selection-bar']
    const leaking = new RegExp(`\\.m-(${containers.join('|')})(?:\\[[^\\]]*\\])* \\[data-part=`, 'g')
    const leaks = sheets.flatMap(sheet => [...sheet.css.matchAll(leaking)].map(match => `${sheet.file}: ${match[0]}`))
    expect(leaks).toEqual([])
  })

  it('takes durations from the motion tokens', () => {
    const timed = /^(transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)$/
    expect(offenders(d => timed.test(d.property) && TIME.test(d.value) && !d.value.includes('!important'), ['tokens.css'])).toEqual([])
  })

  it('takes shadows from tokens', () => {
    expect(offenders(d => d.property === 'box-shadow' && !/^(none|var\(--[\w-]+\)(\s*,\s*var\(--[\w-]+\))*)$/.test(d.value))).toEqual([])
  })

  it('takes colours from tokens', () => {
    const colour = /^(color|background|background-color|border-color|outline-color|fill|stroke|caret-color|accent-color)$/
    const raw = /#[\da-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\(/i
    expect(offenders(d => colour.test(d.property) && raw.test(d.value))).toEqual([])
  })
})

describe('standards of the components', () => {
  it('styles nothing inside a component file', () => {
    expect(components.filter(c => /<style/.test(c.source)).map(c => c.file)).toEqual([])
  })

  it('types every control size against one scale', () => {
    const own = components.filter(c => /size\?: 'sm' \| 'md' \| 'lg'\n/.test(c.source)).map(c => c.file)
    expect(own).toEqual([])
  })

  it('reaches a part inside a component only through the scope of its owner', () => {
    const selectors = (css: string) => css.replace(/\{[^{}]*\}/g, '{}').replace(/\s+/g, ' ').replace(/:where\((?:\[data-scope=[^\]]+\](?:, )?)+\)/g, '[data-scope]').replace(/([>+~]) :(?:is|where)\([^()]*\)/g, '$1 *').replace(/(?<=[\w\])]):(?:is|where|not)\([^()]*\)/g, '')
    const reach = /\.m-[^{};,>+~]*?(?<![>+~]) [\w-]*(?::(?:is|where)\( ?)?\[data-part=[^\]]+\]/g
    const leaks = sheets
      .filter(sheet => sheet.file !== 'components/scroll-bars.css')
      .flatMap(sheet => [...selectors(sheet.css).matchAll(reach)].map(([part]) => `${sheet.file}: ${part}`))
    expect(leaks).toEqual([])
  })

  it('writes no comments', () => {
    expect(components.filter(c => /<!--|^\s*\/\/|\/\*/m.test(c.source)).map(c => c.file)).toEqual([])
  })
})

describe('locales', () => {
  type Messages = { [key: string]: string | Messages }
  const read = (name: string) => JSON.parse(readFileSync(join(process.cwd(), 'src/locales', `${name}.json`), 'utf8')) as Messages
  const flat = (messages: Messages, prefix = ''): [string, string][] => Object.entries(messages).flatMap(([key, value]) => (typeof value === 'string' ? [[`${prefix}${key}`, value] as [string, string]] : flat(value, `${prefix}${key}.`)))
  const english = new Map(flat(read('en')))
  const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()

  it.each(['ru', 'hy'])('%s says every message of English with the same placeholders', (name) => {
    const own = new Map(flat(read(name)))
    expect([...own.keys()].sort()).toEqual([...english.keys()].sort())
    for (const [key, text] of english) {
      expect(placeholders(own.get(key) ?? ''), key).toEqual(placeholders(text))
      expect(own.get(key), key).not.toBe('')
    }
  })
})

const NATIVE_SCROLL: Record<string, string> = {
  'components/textarea.css': 'a textarea holds no child for the bar: a thin one stands in the padding and moves no text',
  'components/tabs.css': 'the bar is hidden, the tabs scroll to the chosen one',
  'components/popover.css': 'only the sheet of a phone scrolls, and a phone draws its own bar over the content',
  'components/carousel.css': 'the bar is hidden, the buttons and dots move the slides',
}

const HOSTS: Record<string, string[]> = {
  'components/scroll-area.css': ['ScrollArea.vue'],
  'components/app-shell.css': ['AppShell.vue', 'Panel.vue'],
  'components/container.css': ['Panel.vue'],
  'components/dialog.css': ['Dialog.vue'],
  'components/select.css': ['Select.vue', 'Combobox.vue', 'Menu.vue'],
  'components/command-palette.css': ['CommandPalette.vue'],
  'components/table.css': ['DataTable/DataTable.vue'],
  'components/tree.css': ['Tree.vue'],
}

describe('scrolling places of the kit', () => {
  it('draw the bar over the content, or say why the native one stays', () => {
    const scrolling = sheets.filter(sheet => /overflow(-[a-z]+)?:[^;}]*\b(auto|scroll)\b/.test(sheet.css)).map(sheet => sheet.file).sort()
    expect(scrolling).toEqual([...Object.keys(NATIVE_SCROLL), ...Object.keys(HOSTS)].sort())
    const bare = Object.values(HOSTS).flat().filter(file => !components.find(component => component.file === file)!.source.includes('<ScrollBars '))
    expect(bare).toEqual([])
  })
})

const PRIMITIVES = ['AspectRatio', 'Container', 'Divider', 'Glyph', 'Grid', 'Heading', 'Icon', 'Kbd', 'Link', 'ScrollArea', 'ScrollBars', 'Skeleton', 'Spacer', 'Spinner', 'Split', 'Stack', 'Text', 'VisuallyHidden']

describe('levels of the kit', () => {
  it('a primitive is built of primitives only, never of a component above it', () => {
    const above = PRIMITIVES.flatMap((name) => {
      const { source } = components.find(component => component.file === `${name}.vue`)!
      return [...source.matchAll(/from '\.{1,2}\/(?:components\/)?([\w/]+)\.vue'/g)].map(found => found[1]!).filter(used => !PRIMITIVES.includes(used)).map(used => `${name} uses ${used}`)
    })
    expect(above).toEqual([])
  })
})
