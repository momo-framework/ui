export type Rule<T = unknown> = (value: T) => string | true | null | undefined

export function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0)
}

export function firstProblem(value: unknown, rules: readonly Rule[], required: boolean, emptyText: string): string | null {
  if (isEmpty(value)) {
    return required ? emptyText : null
  }
  for (const rule of rules) {
    const answer = rule(value)
    if (typeof answer === 'string' && answer !== '') {
      return answer
    }
  }
  return null
}

const lengthOf = (value: unknown) => (typeof value === 'string' || Array.isArray(value) ? value.length : String(value).length)

export const rules = {
  pattern: (re: RegExp, message: string): Rule => {
    const own = new RegExp(re.source, re.flags.replace(/[gy]/g, ''))
    return value => own.test(String(value)) || message
  },
  email: (message: string): Rule => rules.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, message),
  minLength: (length: number, message: string): Rule => value => lengthOf(value) >= length || message,
  maxLength: (length: number, message: string): Rule => value => lengthOf(value) <= length || message,
  min: (least: number, message: string): Rule => value => Number(value) >= least || message,
  max: (most: number, message: string): Rule => value => Number(value) <= most || message,
}
