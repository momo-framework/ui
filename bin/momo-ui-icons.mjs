#!/usr/bin/env node
import { buildIcons } from './icons/index.mjs'

const USAGE = `momo-ui-icons [dir]           draw the icons named in src/icons.json into src/icons.ts
momo-ui-icons --check [dir]   fail when src/icons.ts differs from what src/icons.json gives`

const args = process.argv.slice(2)

try {
  console.log(args.includes('--help') ? USAGE : buildIcons(args.find(arg => !arg.startsWith('--')) ?? '.', { check: args.includes('--check') }))
}
catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
}
