import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { cpus, platform } from 'node:os'
import { join, resolve } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()

export function machine(root = '.') {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  return {
    ...(root === '.' ? { sha: `${git('rev-parse', '--short=12', 'HEAD')}${git('status', '--porcelain', '--', 'src') ? ' with changes' : ''}` } : {}),
    version,
    node: process.version,
    vue: createRequire(resolve('package.json'))('vue/package.json').version,
    cpu: cpus()[0]?.model ?? 'unknown',
    system: platform(),
  }
}

export function save(name, report) {
  mkdirSync('.bench', { recursive: true })
  const file = join('.bench', `${name}.json`)
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`\n${file}`)
}
