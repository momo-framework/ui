const LIMIT = 64

export function remembered<T>(compute: (key: string) => T): (key: string) => T {
  const cache = new Map<string, T>()
  return (key) => {
    if (cache.has(key)) {
      return cache.get(key) as T
    }
    const value = compute(key)
    if (cache.size >= LIMIT) {
      cache.delete(cache.keys().next().value as string)
    }
    cache.set(key, value)
    return value
  }
}
