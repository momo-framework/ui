export interface BuildOptions {
  log?: (message: string) => void
}

export interface BuiltSkill {
  name: string
  target: string
  components: string[]
  functions: string[]
}

export interface CatalogEntry {
  name: string
  entry: string
  public: boolean
}

export function catalogOf(root: string): CatalogEntry[]
export function publicComponents(root: string): { name: string, file: string }[]
export function entriesOf(root: string, pkg: { exports?: Record<string, string | { import?: string }> }): string[]
export function readNote(file: string, label: string): { text: string, summary: string }
export function buildSkill(dir: string, options?: BuildOptions): BuiltSkill
