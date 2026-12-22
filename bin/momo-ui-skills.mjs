#!/usr/bin/env node
import { buildSkill } from './skills/build.mjs'
import { findSkills, installSkills } from './skills/install.mjs'

const USAGE = `momo-ui-skills [dir] [--agents]   copy the skills of every installed @momo-framework package into .claude/skills, with --agents also into .agents/skills
momo-ui-skills --force [dir]        replace skills whose files were changed by hand, a copy goes to .momo-ui-skills
momo-ui-skills --list [dir]         print the skills that would be copied
momo-ui-skills build [dir]          build skills/<skill> of a package into dist/skills/<skill>`

const args = process.argv.slice(2)
const flags = new Set(args.filter(arg => arg.startsWith('--')))
const words = args.filter(arg => !arg.startsWith('--'))
const building = words[0] === 'build'
const dir = (building ? words[1] : words[0]) ?? '.'

try {
  if (flags.has('--help')) {
    console.log(USAGE)
  }
  else if (building) {
    buildSkill(dir)
  }
  else if (flags.has('--list')) {
    for (const skill of findSkills(dir)) {
      console.log(`${skill.name} (${skill.pkg})\n  ${skill.description}`)
    }
  }
  else {
    installSkills(dir, { agents: flags.has('--agents'), force: flags.has('--force') })
  }
}
catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
