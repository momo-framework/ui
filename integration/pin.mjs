import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('./repos.json', import.meta.url))
const pins = JSON.parse(readFileSync(file, 'utf8'))
const [source = '..'] = process.argv.slice(2)

const others = pins.current.filter(({ sha }) => sha)

for (const pin of others) {
  const answer = execFileSync('git', ['-C', `${source}/${pin.folder}`, 'rev-parse', 'HEAD'], { encoding: 'utf8' })
  pin.sha = answer.trim()
}
writeFileSync(file, `${JSON.stringify(pins, null, 2)}\n`)
console.log(others.map(({ name, sha }) => `${name} ${sha}`).join('\n'))
