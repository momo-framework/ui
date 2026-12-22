export function filesIn(dir: string): string[]
export function specifiersOf(code: string): { text: string, start: number, end: number }[]
export function publishedTypes(code: string, readJson: (path: string) => unknown): string
export function brokenImports(files: string[], extension: string, targets: (path: string) => string[]): string[]
export function typesFor(path: string): string[]
export function lostEntries(root: string, exports: Record<string, string | Record<string, string>>): string[]
export function writeEntry(folder: string, name: string, module: string): void
