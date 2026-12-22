export function removedFrom(before, after) {
  const now = new Set(after.split('\n'))
  return before.split('\n').filter(line => line && !now.has(line))
}

export function sortedUnions(type) {
  return type.replace(/"[^"]*"(?: \| "[^"]*")+/g, union => union.split(' | ').sort().join(' | '))
}
