export interface BuildOptions {
  log?: (message: string) => void
}

export interface BuiltSkill {
  name: string
  target: string
  components: string[]
  functions: string[]
}

export function registeredComponents(root: string): string[]
export function readNote(file: string, label: string): { text: string, summary: string }
export function buildSkill(dir: string, options?: BuildOptions): BuiltSkill
