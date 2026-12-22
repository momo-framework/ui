export const camel: (name: string) => string
export function camelIndex(names: string[]): { byCamel: Map<string, string>, clashes: string[] }
export function usesOf(file: string, text: string): { used: Set<string>, dynamic: string[] }
