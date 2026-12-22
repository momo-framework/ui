const UNITS = [['terabyte', 1e12], ['gigabyte', 1e9], ['megabyte', 1e6], ['kilobyte', 1e3], ['byte', 1]] as const

export function formatBytes(bytes: number, locale: string): string {
  const [unit, size] = UNITS.find(([, from]) => bytes >= from) ?? UNITS[4]
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: unit === 'byte' ? 'long' : 'short', maximumFractionDigits: 1 }).format(bytes / size)
}
