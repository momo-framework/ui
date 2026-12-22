import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import ts from 'typescript'

export const filesIn = dir => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name))

export function specifiersOf(code) {
  const source = ts.createSourceFile('module.d.ts', code, ts.ScriptTarget.Latest, true)
  const found = []
  const add = (node) => {
    if (node && ts.isStringLiteralLike(node)) {
      found.push({ text: node.text, start: node.getStart(source) + 1, end: node.getEnd() - 1 })
    }
  }
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      add(node.moduleSpecifier)
    }
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      add(node.argument.literal)
    }
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      add(node.arguments[0])
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

const published = text => (/\.vue$/.test(text) ? `${text}.js` : text.replace(/\.ts$/, '.js'))

const shapeOf = value => (value && typeof value === 'object' && !Array.isArray(value)
  ? `{ ${Object.entries(value).map(([key, inner]) => `${JSON.stringify(key)}: ${shapeOf(inner)}`).join('; ')} }`
  : typeof value)

function inlineJson(code, readJson) {
  const source = ts.createSourceFile('module.d.ts', code, ts.ScriptTarget.Latest, true)
  return source.statements
    .filter(node => ts.isImportDeclaration(node) && node.moduleSpecifier.text.endsWith('.json') && node.importClause?.name)
    .reverse()
    .reduce((out, node) => `${out.slice(0, node.getStart(source))}declare const ${node.importClause.name.text}: ${shapeOf(readJson(node.moduleSpecifier.text))};${out.slice(node.getEnd())}`, code)
}

export function publishedTypes(code, readJson) {
  const inlined = inlineJson(code, readJson)
  return specifiersOf(inlined)
    .filter(({ text }) => /^\.{1,2}\//.test(text))
    .reverse()
    .reduce((out, { text, start, end }) => out.slice(0, start) + published(text) + out.slice(end), inlined)
}

export function brokenImports(files, extension, targets) {
  return files.filter(file => file.endsWith(extension)).flatMap(file => specifiersOf(readFileSync(file, 'utf8'))
    .filter(({ text }) => /^\.{1,2}\//.test(text))
    .filter(({ text }) => !targets(resolve(dirname(file), text)).some(existsSync))
    .map(({ text }) => `${file} → ${text}`))
}

export const typesFor = path => [path.replace(/\.js$/, '.d.ts')].filter(target => target.endsWith('.d.ts'))

export function lostEntries(root, exports) {
  return Object.entries(exports).flatMap(([name, target]) => Object.values(typeof target === 'string' ? { import: target } : target)
    .filter(path => !path.includes('*') && !existsSync(join(root, path)))
    .map(path => `${name} → ${path}`))
}

export function writeEntry(folder, name, module) {
  writeFileSync(join(folder, `${name}.js`), `export { default } from '../${module}.js'\n`)
  writeFileSync(join(folder, `${name}.d.ts`), `export * from '../${module}.vue.js'\nexport { default } from '../${module}.vue.js'\n`)
}
