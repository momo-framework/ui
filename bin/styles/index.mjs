import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const readBook = () => JSON.parse(readFileSync(fileURLToPath(new URL('../../dist/styles.json', import.meta.url)), 'utf8'))
const VIRTUAL = 'virtual:momo-ui/styles.css'

const met = (need, classes) => need.every(item => (typeof item === 'string' ? classes.has(item) : item.some(choice => met(choice, classes))))

export function stylesFor(names, { components, chunks } = readBook()) {
  const unknown = names.filter(name => !Object.hasOwn(components, name))
  if (unknown.length > 0) {
    throw new RangeError(`Momo UI has no component ${unknown.join(', ')}`)
  }
  const classes = new Set(names.flatMap(name => components[name]))
  const kept = chunks.flatMap(({ wrap, rule, body, css, keyframes }) => {
    if (!rule) {
      return [{ wrap, css, keyframes }]
    }
    const selectors = rule.filter(([, need]) => met(need, classes)).map(([selector]) => selector)
    return selectors.length > 0 ? [{ wrap, css: `${selectors.join(',')}{${body}}` }] : []
  })
  const rules = kept.filter(chunk => !chunk.keyframes).map(chunk => chunk.css).join('')
  let open = []
  let out = ''
  for (const { wrap, css, keyframes } of kept) {
    if (keyframes && !rules.includes(keyframes)) {
      continue
    }
    const same = wrap.findIndex((at, index) => at !== open[index])
    const shared = same === -1 ? wrap.length : same
    out += '}'.repeat(open.length - shared) + wrap.slice(shared).map(at => `${at}{`).join('') + css + (css.endsWith('}') ? '' : ';')
    open = wrap
  }
  return out + '}'.repeat(open.length)
}

export function momoStyles({ components }) {
  return {
    name: 'momo-ui-styles',
    resolveId: id => (id === VIRTUAL ? `\0${VIRTUAL}` : undefined),
    load: id => (id === `\0${VIRTUAL}` ? stylesFor(components) : undefined),
  }
}
