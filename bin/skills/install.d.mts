export interface FoundSkill {
  name: string
  folder: string
  pkg: string
  description: string
  problems: string[]
}

export interface InstallOptions {
  agents?: boolean
  force?: boolean
  log?: (message: string) => void
}

export function findSkills(project: string): FoundSkill[]
export function installSkills(project: string, options?: InstallOptions): FoundSkill[]
