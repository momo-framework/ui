import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const FIELDS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'])

export function skillNameOf(packageName) {
  const own = packageName.split('/').pop()
  return `momo-${own}`
}

function unquote(value) {
  const trimmed = value.trim()
  return /^(["']).*\1$/.test(trimmed) ? trimmed.slice(1, -1) : trimmed
}

export function frontmatterOf(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!block) {
    return { data: {}, found: false }
  }
  const data = {}
  let map
  for (const line of block[1].split('\n')) {
    const nested = line.match(/^ {2}([\w.-]+):\s*(.*)$/)
    if (nested && map) {
      map[nested[1]] = unquote(nested[2])
      continue
    }
    const field = line.match(/^([\w-]+):\s*(.*)$/)
    if (!field) {
      continue
    }
    map = undefined
    if (field[2] === '') {
      map = {}
      data[field[1]] = map
    }
    else {
      data[field[1]] = unquote(field[2])
    }
  }
  return { data, found: true }
}

export function checkSkill(folder) {
  const problems = []
  const { data, found } = frontmatterOf(readFileSync(join(folder, 'SKILL.md'), 'utf8'))
  if (!found) {
    return ['SKILL.md opens without YAML frontmatter']
  }
  const name = typeof data.name === 'string' ? data.name : ''
  if (!NAME.test(name) || name.length > 64) {
    problems.push(`name "${name}" must be 1 to 64 characters of a-z, 0-9 and single hyphens`)
  }
  if (name !== basename(folder)) {
    problems.push(`name "${name}" must equal the folder name "${basename(folder)}"`)
  }
  const description = typeof data.description === 'string' ? data.description : ''
  if (description.length === 0 || description.length > 1024) {
    problems.push(`description must be 1 to 1024 characters, it has ${description.length}`)
  }
  if (typeof data.compatibility === 'string' && data.compatibility.length > 500) {
    problems.push('compatibility must be at most 500 characters')
  }
  if (data.metadata !== undefined && typeof data.metadata !== 'object') {
    problems.push('metadata must be a map of strings')
  }
  const unknown = Object.keys(data).filter(field => !FIELDS.has(field))
  if (unknown.length) {
    problems.push(`unknown frontmatter fields: ${unknown.join(', ')}`)
  }
  return problems
}
