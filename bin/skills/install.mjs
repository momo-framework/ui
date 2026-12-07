import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkSkill, frontmatterOf } from './format.mjs'

const SCOPE = '@momo-framework'

export function findSkills(project) {
  const scope = join(project, 'node_modules', SCOPE)
  if (!existsSync(scope)) {
    return []
  }
  return readdirSync(scope).flatMap((pkg) => {
    const built = join(scope, pkg, 'dist', 'skills')
    if (!existsSync(built)) {
      return []
    }
    return readdirSync(built)
      .filter(name => existsSync(join(built, name, 'SKILL.md')))
      .map((name) => {
        const folder = join(built, name)
        const { data } = frontmatterOf(readFileSync(join(folder, 'SKILL.md'), 'utf8'))
        return { name, folder, pkg: `${SCOPE}/${pkg}`, description: String(data.description ?? ''), problems: checkSkill(folder) }
      })
  })
}

export function installSkills(project, { agents = false, log = console.log } = {}) {
  const root = resolve(project)
  const skills = findSkills(root)
  if (skills.length === 0) {
    throw new Error(`momo-ui-skills: no skills in ${join(root, 'node_modules', SCOPE)}, install the packages first`)
  }
  const targets = [join(root, '.claude', 'skills'), ...(agents ? [join(root, '.agents', 'skills')] : [])]
  for (const skill of skills) {
    if (skill.problems.length) {
      throw new Error(`momo-ui-skills: ${skill.pkg} ships a broken skill ${skill.name}: ${skill.problems.join('; ')}`)
    }
    for (const target of targets) {
      const into = join(target, skill.name)
      rmSync(into, { recursive: true, force: true })
      cpSync(skill.folder, into, { recursive: true })
    }
    log(`momo-ui-skills: ${skill.name} from ${skill.pkg}`)
  }
  log(`momo-ui-skills: ${skills.length} skills in ${targets.join(' and ')}`)
  return skills
}
