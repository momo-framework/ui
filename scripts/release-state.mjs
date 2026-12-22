import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function known({ status, stdout, stderr }, missing) {
  if (status === 0) {
    return stdout.trim() !== ''
  }
  if (missing.test(stderr)) {
    return false
  }
  throw new Error(stderr.trim() || `the command ended with ${status}`)
}

const run = (command, ...args) => {
  const { status, stdout, stderr, error } = spawnSync(command, args, { encoding: 'utf8', timeout: 60_000 })
  return { status, stdout: stdout ?? '', stderr: error ? error.message : stderr }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'))
  try {
    const published = known(run('npm', 'view', `${name}@${version}`, 'version'), /\bE404\b/)
    const released = known(run('gh', 'release', 'view', `v${version}`, '--json', 'tagName'), /release not found/i)
    const lines = `version=${version}\npublished=${published}\nreleased=${released}\n`
    console.log(lines)
    if (process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, lines)
    }
  }
  catch (error) {
    console.error(`::error::The registry did not answer whether ${name}@${version} is out: ${error.message}`)
    process.exit(1)
  }
}
