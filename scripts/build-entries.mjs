import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { catalogOf } from '../bin/skills/build.mjs'
import { brokenImports, filesIn, lostEntries, publishedTypes, typesFor, writeEntry } from './entries.mjs'

for (const file of filesIn('dist').filter(path => path.endsWith('.d.ts'))) {
  const code = readFileSync(file, 'utf8')
  const fixed = publishedTypes(code, path => JSON.parse(readFileSync(resolve('src', relative('dist', dirname(file)), path), 'utf8')))
  if (fixed !== code) {
    writeFileSync(file, fixed)
  }
}

mkdirSync('dist/entries', { recursive: true })
const own = catalogOf('.').filter(({ entry }) => entry.startsWith('.'))
for (const { name, entry } of own.filter(item => item.public)) {
  writeEntry('dist/entries', name, entry.slice(2))
}

const files = filesIn('dist')
const parts = files.filter(file => file.endsWith('_vue_type_part.js'))
const problems = [
  ...lostEntries('.', JSON.parse(readFileSync('package.json', 'utf8')).exports),
  ...brokenImports(files, '.js', path => [path]),
  ...brokenImports(files, '.d.ts', typesFor),
  ...own.filter(({ name }) => !parts.some(file => file.endsWith(`/${name}.vue_vue_type_part.js`))).map(({ name }) => `${name}: no script part`),
  ...(parts.length === own.length ? [] : [`${parts.length} script parts for ${own.length} components`]),
]
if (problems.length > 0) {
  console.error(`build-entries: ${problems.join('\n')}`)
  process.exit(1)
}
console.log(`build-entries: ${own.filter(item => item.public).length} public components, ${files.length} files`)
