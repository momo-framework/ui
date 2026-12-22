const RTL_LANGUAGES = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])
const RTL_SCRIPTS = new Set(['adlm', 'arab', 'aran', 'hebr', 'mand', 'nkoo', 'rohg', 'samr', 'syrc', 'thaa'])

export function languageOf(code: string): string {
  return code.toLowerCase().replace(/[-_].*/, '')
}

export function directionOf(code: string): 'ltr' | 'rtl' {
  const script = /^[a-z]{2,3}[-_]([a-z]{4})(?:[-_]|$)/.exec(code.toLowerCase())?.[1]
  return (script ? RTL_SCRIPTS.has(script) : RTL_LANGUAGES.has(languageOf(code))) ? 'rtl' : 'ltr'
}
