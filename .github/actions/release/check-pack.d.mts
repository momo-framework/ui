export interface PackReport {
  size: number
  entryCount: number
  files: { path: string }[]
}

export function reportOf(json: string): PackReport
export function targetsOf(manifest: Record<string, unknown>): string[]
export function problemsOf(report: PackReport, manifest: Record<string, unknown>, limits: { size: number, files: number }): string[]
