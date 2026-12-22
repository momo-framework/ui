import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { sheets } from './sheets.ts'

const componentsDir = join(process.cwd(), 'src/components')

const components = readdirSync(componentsDir).filter(file => file.endsWith('.vue')).map(file => ({ file, source: readFileSync(join(componentsDir, file), 'utf8') }))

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

const PART_LEAKS: Record<string, string> = {
  'components/button.css': 'nav list links are styled through any descendant, TASKS.MD part-leaks',
  'components/calendar.css': 'cells and title are styled through any descendant, TASKS.MD part-leaks',
  'components/carousel.css': 'track and dots through any descendant, TASKS.MD part-leaks',
  'components/clock.css': 'the separator is styled through any descendant, TASKS.MD part-leaks',
  'components/combobox.css': 'the spinner is styled through any descendant, TASKS.MD part-leaks',
  'components/command-palette.css': 'input, icon, label and description through any descendant, TASKS.MD part-leaks',
  'components/date-picker.css': 'inputs, trigger and clear of the pickers through any descendant, TASKS.MD part-leaks',
  'components/date-range-picker.css': 'the inputs are styled through any descendant, TASKS.MD part-leaks',
  'components/field.css': 'the field part is reached through any descendant, TASKS.MD part-leaks',
  'components/file-upload.css': 'icon, label and input through any descendant, TASKS.MD part-leaks',
  'components/menu.css': 'menu items are styled through any descendant, TASKS.MD part-leaks',
  'components/rating.css': 'the icon is styled through any descendant, TASKS.MD part-leaks',
  'components/select.css': 'icon, items and description through any descendant, TASKS.MD part-leaks',
  'components/stepper.css': 'the part is reached through any descendant, TASKS.MD part-leaks',
  'components/table.css': 'the row toggle is styled through any descendant, TASKS.MD part-leaks',
  'components/time-range-picker.css': 'the inputs are styled through any descendant, TASKS.MD part-leaks',
  'components/time-range-popup.css': 'tabs are styled through any descendant, TASKS.MD part-leaks',
}

const PHYSICAL = /^(margin|padding|border|inset)-(left|right|top|bottom)(-|$)|^(left|right|top|bottom)$/
const SPACING = /^(gap|row-gap|column-gap|padding(-[a-z]+)*|margin(-[a-z]+)*|inset(-[a-z]+)*|top|bottom|left|right|width|height|min-width|min-height|max-width|max-height|inline-size|block-size|min-inline-size|min-block-size|max-inline-size|max-block-size|flex-basis)$/
const HAIRLINE = /^-?[0-2](\.\d+)?px$/
const TIME = /(?<![\w.-])(?!0m?s\b)\d*\.?\d+m?s\b/

describe('standards of the styles', () => {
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

  it('reaches a shared part only through its own component, not any descendant', () => {
    const owners = new Map<string, Set<string>>()
    for (const { file, source } of components) {
      for (const [, name] of source.matchAll(/part\('([a-z-]+)'/g)) {
        owners.set(name!, (owners.get(name!) ?? new Set()).add(file))
      }
    }
    const shared = [...owners].filter(([, files]) => files.size > 1).map(([name]) => name)
    const reach = new RegExp(`\\.m-[\\w-]+[^{},;]*?(?<![>+~])\\s\\[data-part='(${shared.join('|')})'\\]`, 'g')
    const leaks = sheets
      .filter(sheet => !(sheet.file in PART_LEAKS))
      .flatMap(sheet => [...sheet.css.matchAll(reach)].filter(([selector]) => !selector.includes('data-scope')).map(([selector]) => `${sheet.file}: ${selector.trim()}`))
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
  'components/textarea.css': 'a textarea holds no child for the bar',
  'components/tabs.css': 'the bar is hidden, the tabs scroll to the chosen one',
  'components/carousel.css': 'the bar is hidden, the buttons and dots move the slides',
  'components/app-shell.css': 'the body of a panel given to the aside slot, the shell does not draw it',
}

const HOSTS: Record<string, string[]> = {
  'components/scroll-area.css': ['ScrollArea.vue'],
  'components/dialog.css': ['Dialog.vue'],
  'components/select.css': ['Select.vue', 'Combobox.vue', 'Menu.vue'],
  'components/command-palette.css': ['CommandPalette.vue'],
  'components/table.css': ['DataTable.vue'],
  'components/tree.css': ['Tree.vue'],
}

describe('scrolling places of the kit', () => {
  it('draw the bar over the content, or say why the native one stays', () => {
    const scrolling = sheets.filter(sheet => /overflow(-[a-z]+)?:\s*(auto|scroll)/.test(sheet.css)).map(sheet => sheet.file).sort()
    expect(scrolling).toEqual([...Object.keys(NATIVE_SCROLL), ...Object.keys(HOSTS)].sort())
    const bare = Object.values(HOSTS).flat().filter(file => !components.find(component => component.file === file)!.source.includes('<ScrollBars '))
    expect(bare).toEqual([])
  })
})
