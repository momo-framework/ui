import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'
import { sheet, sheets } from './sheets.ts'

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const components = [...new Set(readdirSync(join(process.cwd(), 'src/components')).filter(file => file.endsWith('.vue')).map(file => kebab(file.slice(0, -4))))]
  .sort((a, b) => b.length - a.length)
const SHARED = new Set(['reset.css', 'tokens.css', 'base.css', 'utilities.css', 'index.css'])
const UTILITIES = /^\.m-(?:scrollbar|visually-hidden)/
const utility = (selector: string) => [...selector.matchAll(/\.m-[a-z0-9-]+/g)].every(([block]) => UTILITIES.test(block))

function owner(selector: string): string | undefined {
  const block = /\.m-([a-z0-9-]+)/.exec(selector)?.[1]
  return block && (components.find(name => block === name || block.startsWith(`${name}-`)) ?? block)
}

function selectors(css: string): string[] {
  const found: string[] = []
  postcss.parse(css).walkRules((rule) => {
    if (rule.parent?.type !== 'atrule' || (rule.parent as postcss.AtRule).name !== 'keyframes') {
      found.push(rule.selector)
    }
  })
  return found
}

describe('stylesheets of the kit', () => {
  it('keep every rule of a component in the file of that component', () => {
    const stray = sheets
      .filter(s => s.file.startsWith('components/'))
      .flatMap(s => selectors(s.css).filter(selector => `components/${owner(selector)}.css` !== s.file).map(selector => `${s.file}: ${selector}`))

    expect(stray).toEqual([])
  })

  it('keep no rule of a component in the shared sheets', () => {
    const stray = sheets
      .filter(s => SHARED.has(s.file))
      .flatMap(s => selectors(s.css).filter(selector => owner(selector) && !(s.file === 'utilities.css' && utility(selector))).map(selector => `${s.file}: ${selector}`))

    expect(stray).toEqual([])
  })

  it('import every sheet once, the reset first', () => {
    const books = ['all.css', 'index.css', 'conversation.css']
    const imported = books.slice(1).flatMap(book => [...sheet(book).matchAll(/@import '\.\/([\w/-]+\.css)';/g)].map(match => match[1]))

    expect(imported[0]).toBe('reset.css')
    expect([...imported].sort()).toEqual(sheets.map(s => s.file).filter(file => !books.includes(file)).sort())
  })

  it('put every rule of a component inside the layer of components', () => {
    const loose = sheets
      .filter(s => s.file.startsWith('components/'))
      .flatMap(s => postcss.parse(s.css).nodes.filter(node => !(node.type === 'atrule' && node.name === 'layer' && node.params === 'momo.components')).map(() => s.file))

    expect(loose).toEqual([])
  })
})
