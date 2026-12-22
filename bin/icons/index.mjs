import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const fail = (message) => {
  throw new Error(`momo-ui-icons: ${message}`)
}

const KEY = /^[a-z][A-Za-z0-9]*$/

function find(set, name) {
  let known = name
  for (let steps = 0; steps < 5 && !set.icons[known]; steps++) {
    known = set.aliases?.[known]?.parent
  }
  return set.icons[known]
}

const stroke = body => [...new Set([...body.matchAll(/stroke-width="([^"]+)"/g)].map(([, width]) => width))].sort().join(', ')

export function iconsSource(list, set) {
  const drawn = Object.entries(list.icons).map(([key, name]) => {
    const icon = find(set, name)
    if (!KEY.test(key)) {
      fail(`${key} is not a name of an icon in code, write it as arrowLeft`)
    }
    if (!icon) {
      fail(`${list.set} has no icon ${name}`)
    }
    const { body, left = 0, top = 0, width = set.width ?? 16, height = set.height ?? 16 } = icon
    if (/['\\\n]/.test(body)) {
      fail(`${name} has a quote, a backslash or a line break in its body`)
    }
    return { key, name, body, viewBox: `${left} ${top} ${width} ${height}`, stroke: stroke(body) }
  })
  for (const field of ['viewBox', 'stroke']) {
    const values = [...new Set(drawn.map(icon => icon[field]))]
    if (values.length > 1) {
      fail(`the icons differ in ${field}: ${values.map(value => `${value || 'none'} (${drawn.find(icon => icon[field] === value).name})`).join(', ')}`)
    }
  }
  return [
    `import type { IconData } from '@momo-framework/ui'`,
    '',
    `export const ${list.export} = {`,
    ...drawn.flatMap(({ key, body, viewBox }) => [`  ${key}: {`, `    viewBox: '${viewBox}',`, `    body: '${body}',`, '  },']),
    '} satisfies Record<string, IconData>',
    '',
  ].join('\n')
}

export function buildIcons(dir, { check = false } = {}) {
  const listFile = join(dir, 'src', 'icons.json')
  const codeFile = join(dir, 'src', 'icons.ts')
  if (!existsSync(listFile)) {
    fail(`${listFile} is missing`)
  }
  const list = JSON.parse(readFileSync(listFile, 'utf8'))
  const set = JSON.parse(readFileSync(createRequire(resolve(dir, 'package.json')).resolve(`${list.set}/icons.json`), 'utf8'))
  const text = iconsSource(list, set)
  const count = Object.keys(list.icons).length
  if (!check) {
    writeFileSync(codeFile, text)
    return `${count} icons of ${list.set} in ${codeFile}`
  }
  if (!existsSync(codeFile) || readFileSync(codeFile, 'utf8') !== text) {
    fail(`${codeFile} is not what ${listFile} gives, run momo-ui-icons`)
  }
  return `${count} icons of ${list.set} are up to date`
}
