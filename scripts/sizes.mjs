const signed = value => `${value > 0 ? '+' : ''}${value} B`

export function growth(before = {}, now = {}, count = 5) {
  return [...new Set([...Object.keys(before), ...Object.keys(now)])]
    .map(path => [path, (now[path] ?? 0) - (before[path] ?? 0)])
    .filter(([, change]) => change !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, count)
}

export function compare(before, now, limits) {
  return Object.entries(now).flatMap(([name, { gzip, modules }]) => {
    const known = before[name]
    const change = known ? signed(gzip - known.gzip) : 'new'
    return [
      `${name}: ${gzip} B gzip of ${limits[name]} B (${change})`,
      ...growth(known?.modules ?? modules, modules).map(([path, by]) => `  ${path} ${signed(by)} before minification`),
    ]
  })
}

const excess = (name, size, limit) => `${name}: ${size} B gzip, ${size - limit} B over ${limit} B`

export const overLimit = (now, limits) => Object.entries(now).filter(([name, { gzip }]) => gzip > limits[name]).map(([name, { gzip }]) => excess(name, gzip, limits[name]))

export const heavyParts = (parts, limit) => parts.filter(([, size]) => size > limit).map(([name, size]) => excess(name, size, limit))
