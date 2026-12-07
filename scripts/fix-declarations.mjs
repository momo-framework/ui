import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const walk = dir => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? walk(path) : [path]
})

for (const file of walk('dist').filter(path => path.endsWith('.d.ts'))) {
  const source = readFileSync(file, 'utf8')
  const fixed = source.replace(/(from\s+|import\()(['"])(\.{1,2}\/[^'"]+)\.ts\2/g, '$1$2$3.js$2')
  if (fixed !== source) {
    writeFileSync(file, fixed)
  }
}

const components = join('dist', 'components')
const modules = readdirSync(components).filter(name => name.endsWith('.js') && !name.includes('_vue_type_')).map(name => name.slice(0, -3)).filter(name => !name.includes('.'))
const bare = modules.filter(name => !readdirSync(components).includes(`${name}.vue.d.ts`))
if (bare.length) {
  console.error(`Component modules without declarations: ${bare.join(', ')}`)
  process.exit(1)
}
for (const name of modules) {
  writeFileSync(join(components, `${name}.d.ts`), `export * from './${name}.vue.js'\nexport { default } from './${name}.vue.js'\n`)
}
