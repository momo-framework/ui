export const camel = name => name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase())

export function camelIndex(names) {
  const byCamel = new Map()
  const clashes = []
  for (const name of names) {
    const key = camel(name)
    const known = byCamel.get(key)
    if (known !== undefined && known !== name) {
      clashes.push(`${known} and ${name} are both ${key}`)
    }
    byCamel.set(key, known ?? name)
  }
  return { byCamel, clashes }
}

const lineOf = (text, at) => text.slice(0, at).split('\n').length

export function usesOf(file, text) {
  const used = new Set()
  const dynamic = []
  for (const match of text.matchAll(/\bICON\.([a-zA-Z_$][\w$]*)/g)) {
    used.add(match[1])
  }
  for (const match of text.matchAll(/\bICON\s*\[\s*(['"`])([^'"`]+)\1\s*\]/g)) {
    used.add(match[2])
  }
  for (const match of text.matchAll(/\bICON\s*\[(?!\s*['"`][^'"`]+['"`]\s*\])/g)) {
    dynamic.push(`${file}:${lineOf(text, match.index)}`)
  }
  for (const match of text.matchAll(/\{([^{}]*)\}\s*=\s*ICON\b/g)) {
    for (const part of match[1].split(',')) {
      const key = part.split(':')[0].trim()
      if (/^[a-zA-Z_$][\w$]*$/.test(key)) {
        used.add(key)
      }
      else if (key) {
        dynamic.push(`${file}:${lineOf(text, match.index)}`)
      }
    }
  }
  return { used, dynamic }
}
