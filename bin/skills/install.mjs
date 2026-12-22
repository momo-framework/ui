import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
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

const MANIFEST = '.momo-skill.json'

function hashesOf(folder) {
  return Object.fromEntries(readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .filter(path => relative(folder, path) !== MANIFEST)
    .sort()
    .map(path => [relative(folder, path).split(sep).join('/'), createHash('sha256').update(readFileSync(path)).digest('hex')]))
}

function manifestOf(folder) {
  try {
    return JSON.parse(readFileSync(join(folder, MANIFEST), 'utf8')).files
  }
  catch {
    return undefined
  }
}

function differences(before, now) {
  return [...new Set([...Object.keys(before), ...Object.keys(now)])].filter(file => before[file] !== now[file]).sort()
}

function planOf(skill, root, target) {
  const into = join(target, skill.name)
  if (!existsSync(into)) {
    return { skill, into, edited: [] }
  }
  const now = hashesOf(into)
  const known = manifestOf(into)
  return {
    skill,
    into,
    edited: known ? differences(known, now) : [],
    backup: differences(known ?? hashesOf(skill.folder), now).length > 0 ? join(root, '.momo-ui-skills', relative(root, into)) : undefined,
  }
}

function checkFound(skills) {
  const owners = new Map()
  for (const { name, pkg, problems } of skills) {
    if (problems.length > 0) {
      throw new Error(`momo-ui-skills: ${pkg} ships a broken skill ${name}: ${problems.join('; ')}`)
    }
    if (owners.has(name)) {
      throw new Error(`momo-ui-skills: ${owners.get(name)} and ${pkg} both ship a skill ${name}`)
    }
    owners.set(name, pkg)
  }
}

function freeName(path) {
  let free = path
  for (let at = 2; existsSync(free); at++) {
    free = `${path}-${at}`
  }
  return free
}

function swap(plans) {
  const stage = plan => join(dirname(plan.into), `.${plan.skill.name}.${process.pid}`)
  const undo = []
  try {
    for (const plan of plans) {
      const next = `${stage(plan)}.next`
      undo.push(() => rmSync(next, { recursive: true, force: true }))
      cpSync(plan.skill.folder, next, { recursive: true })
      writeFileSync(join(next, MANIFEST), `${JSON.stringify({ package: plan.skill.pkg, files: hashesOf(next) }, null, 2)}\n`)
    }
    for (const plan of plans) {
      const previous = `${stage(plan)}.previous`
      if (existsSync(plan.into)) {
        renameSync(plan.into, previous)
        undo.push(() => renameSync(previous, plan.into))
      }
      renameSync(`${stage(plan)}.next`, plan.into)
      undo.push(() => rmSync(plan.into, { recursive: true, force: true }))
    }
    for (const plan of plans.filter(({ backup }) => backup)) {
      plan.saved = freeName(plan.backup)
      mkdirSync(dirname(plan.saved), { recursive: true })
      undo.push(() => rmSync(plan.saved, { recursive: true, force: true }))
      cpSync(`${stage(plan)}.previous`, plan.saved, { recursive: true })
    }
  }
  catch (error) {
    undo.reverse().forEach(step => step())
    throw error
  }
  plans.forEach(plan => rmSync(`${stage(plan)}.previous`, { recursive: true, force: true }))
}

export function installSkills(project, { agents = false, force = false, log = console.log } = {}) {
  const root = resolve(project)
  const skills = findSkills(root)
  if (skills.length === 0) {
    throw new Error(`momo-ui-skills: no skills in ${join(root, 'node_modules', SCOPE)}, install the packages first`)
  }
  checkFound(skills)
  const targets = [join(root, '.claude', 'skills'), ...(agents ? [join(root, '.agents', 'skills')] : [])]
  const plans = targets.flatMap(target => skills.map(skill => planOf(skill, root, target)))
  const edited = plans.flatMap(({ into, edited: files }) => files.map(file => relative(root, join(into, file))))
  if (edited.length > 0 && !force) {
    throw new Error(`momo-ui-skills: nothing was copied, these files were changed after the last install: ${edited.join(', ')}. Pass --force to replace them, a copy is kept in .momo-ui-skills`)
  }
  targets.forEach(target => mkdirSync(target, { recursive: true }))
  swap(plans)
  for (const skill of skills) {
    log(`momo-ui-skills: ${skill.name} from ${skill.pkg}`)
  }
  for (const { into, saved } of plans.filter(plan => plan.saved)) {
    log(`momo-ui-skills: the previous ${relative(root, into)} is kept in ${relative(root, saved)}`)
  }
  log(`momo-ui-skills: ${skills.length} skills in ${targets.join(' and ')}`)
  return skills
}
