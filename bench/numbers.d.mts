export interface Summary {
  runs: number
  p50: number
  p95: number
  max: number
}

export function percentile(values: readonly number[], share: number): number
export function summaryOf(values: readonly number[]): Summary
export function changeOf(before: Record<string, Summary>, after: Record<string, Summary>): string[]
