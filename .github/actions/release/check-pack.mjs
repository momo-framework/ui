import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ALWAYS = /^(package\.json|README[\w.]*\.md|CHANGELOG\.md|LICENSE)$/

export function reportOf(json) {
  const answer = JSON.parse(json)
  return Array.isArray(answer) ? answer[0] : 'files' in answer ? answer : Object.values(answer)[0]
}

const leavesOf = value => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(leavesOf) : [])

export function targetsOf(manifest) {
  const { exports, main, module, types, bin } = manifest
  return [...new Set([exports, main, module, types, bin].flatMap(leavesOf).map(path => path.replace(/^\.\//, '')))]
}

const matches = (target, path) => {
  const [start, end] = target.split('*')
  return end === undefined ? path === target : path.startsWith(start) && path.endsWith(end) && path.length > target.length - 1
}

export function problemsOf(report, manifest, limits) {
  const paths = report.files.map(({ path }) => path)
  const folders = manifest.files ?? []
  return [
    ...(report.size > limits.size ? [`the archive is ${report.size} B, ${report.size - limits.size} B over ${limits.size} B`] : []),
    ...(report.entryCount > limits.files ? [`the archive holds ${report.entryCount} files, ${report.entryCount - limits.files} over ${limits.files}`] : []),
    ...targetsOf(manifest).filter(target => !paths.some(path => matches(target, path))).map(target => `package.json points at ${target}, and the archive has no such file`),
    ...paths.filter(path => path.endsWith('.map')).map(path => `${path} is a source map: the sources stay in the repository under the tag of the release`),
    ...paths.filter(path => !ALWAYS.test(path) && !folders.some(folder => path === folder || path.startsWith(`${folder}/`))).map(path => `${path} is outside of "files" of package.json`),
  ]
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , file, size, files] = process.argv
  const report = reportOf(readFileSync(file, 'utf8'))
  const problems = problemsOf(report, JSON.parse(readFileSync('package.json', 'utf8')), { size: Number(size), files: Number(files) })
  console.log(`${report.size} B of ${size} B, ${report.entryCount} files of ${files}`)
  problems.forEach(problem => console.error(`::error::${problem}`))
  process.exit(problems.length ? 1 : 0)
}
