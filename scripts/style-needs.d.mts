export type Need = (string | Need[])[]
export function topLevel(text: string): string[]
export function needOf(selector: string, known: Set<string>): Need
