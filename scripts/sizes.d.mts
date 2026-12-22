export interface Point { gzip: number, modules: Record<string, number> }
export function growth(before?: Record<string, number>, now?: Record<string, number>, count?: number): [string, number][]
export function compare(before: Record<string, Point>, now: Record<string, Point>, limits: Record<string, number>): string[]
export function overLimit(now: Record<string, Point>, limits: Record<string, number>): string[]
export function heavyParts(parts: [string, number][], limit: number): string[]
