#!/usr/bin/env node
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../dist/skills/momo-ui', import.meta.url))
const args = process.argv.slice(2)
const into = args.find(arg => !arg.startsWith('--')) ?? '.'
const target = resolve(into, '.claude', 'skills', 'momo-ui')

if (!existsSync(join(source, 'SKILL.md'))) {
  console.error(`momo-ui-skills: ${source} has no SKILL.md, the package was built without skills`)
  process.exit(1)
}

if (args.includes('--list')) {
  const description = readFileSync(join(source, 'SKILL.md'), 'utf8').match(/^description: (.+)$/m)?.[1] ?? ''
  console.log(`momo-ui\n  ${description}\n`)
  console.log(readdirSync(join(source, 'components')).map(file => `  M${file.replace(/\.md$/, '')}`).join('\n'))
  process.exit(0)
}

rmSync(target, { recursive: true, force: true })
cpSync(source, target, { recursive: true })
console.log(`momo-ui-skills: the skill momo-ui is in ${target}`)
