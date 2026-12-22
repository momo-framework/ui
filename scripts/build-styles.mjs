import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import postcss from 'postcss'
import { catalogOf } from '../bin/skills/build.mjs'
import { bundleStyles } from './bundle-styles.mjs'
import { needOf, topLevel } from './style-needs.mjs'

const whole = bundleStyles('src/styles/all.css')
writeFileSync('dist/styles.css', bundleStyles('src/styles/index.css'))
writeFileSync('dist/conversation.css', bundleStyles('src/styles/conversation.css'))

const imports = source => [...source.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)].map(match => match[1]).filter(path => /\.(?:vue|ts)$/.test(path))

function classesOf(entry) {
  const classes = new Set()
  const seen = new Set()
  const visit = (file) => {
    if (seen.has(file)) {
      return
    }
    seen.add(file)
    const source = readFileSync(file, 'utf8')
    for (const [, scope] of source.matchAll(/usePart\('([\w-]+)'/g)) {
      classes.add(`m-${scope}`)
    }
    for (const [name] of source.matchAll(/(?<![\w-])m-[a-z][\w-]*/g)) {
      classes.add(name)
    }
    imports(source).forEach(path => visit(resolve(dirname(file), path)))
  }
  visit(entry)
  return [...classes].sort()
}

const components = Object.fromEntries(catalogOf('.').filter(({ entry }) => entry.startsWith('.')).map(({ name, entry }) => [name, classesOf(resolve('src', `${entry}.vue`))]))
const known = new Set(Object.values(components).flat())

const chunks = []
const add = (node, wrap) => {
  if (node.type === 'rule') {
    const body = node.nodes.map(String).join(';')
    chunks.push({ wrap, rule: topLevel(node.selector).map(selector => [selector, needOf(selector, known)]), body })
  }
  else if (node.type === 'atrule' && node.nodes && ['layer', 'media', 'supports', 'container', 'scope'].includes(node.name) && wrap[0] !== '@layer momo.reset' && node.params !== 'momo.reset') {
    node.nodes.forEach(child => add(child, [...wrap, `@${node.name} ${node.params}`]))
  }
  else {
    chunks.push({ wrap, css: String(node), ...(node.name === 'keyframes' ? { keyframes: node.params } : {}) })
  }
}
postcss.parse(whole).nodes.forEach(node => add(node, []))

const used = new Set(Object.values(components).flat().filter(name => JSON.stringify(chunks).includes(`"${name}"`)))
const lists = Object.fromEntries(Object.entries(components).map(([name, classes]) => [name, classes.filter(item => used.has(item))]))
writeFileSync('dist/styles.json', JSON.stringify({ components: lists, chunks }))
console.log(`build-styles: ${chunks.length} rules for ${Object.keys(components).length} components`)

const { stylesFor } = await import('../bin/styles/index.mjs')
if (stylesFor(Object.keys(components)) !== whole) {
  console.error('build-styles: the rules of all components do not add up to src/styles/all.css')
  process.exit(1)
}
