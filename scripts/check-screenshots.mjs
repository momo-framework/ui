import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const EXCLUDED = 'no-visual'
const SCHEMES = ['light', 'dark']
const NAME = /^(.+)-(light|dark)-[a-z]+-[a-z0-9]+\.png$/

export function compareScreenshots(index, files) {
  const stories = Object.values(index.entries).filter(({ type }) => type === 'story')
  const wanted = new Set(stories.filter(({ tags = [] }) => !tags.includes(EXCLUDED)).flatMap(({ id }) => SCHEMES.map(scheme => `${id.replaceAll('--', '-')}-${scheme}`)))
  const held = new Set(files.map((file) => {
    const [, id, scheme] = NAME.exec(file) ?? []
    return id ? `${id}-${scheme}` : file
  }))
  return {
    count: wanted.size,
    missing: [...wanted].filter(name => !held.has(name)).sort(),
    extra: [...held].filter(name => !wanted.has(name)).sort(),
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [index = 'storybook-static/index.json', folder = 'test/visual/__screenshots__/stories'] = process.argv.slice(2)
  const { count, missing, extra } = compareScreenshots(JSON.parse(readFileSync(index, 'utf8')), readdirSync(folder))
  for (const [title, names] of [['No screenshot for', missing], ['No story for', extra]]) {
    if (names.length > 0) {
      console.error(`${title}:\n  ${names.join('\n  ')}`)
    }
  }
  if (missing.length + extra.length > 0) {
    process.exit(1)
  }
  console.log(`${count} screenshots, one per story and scheme`)
}
