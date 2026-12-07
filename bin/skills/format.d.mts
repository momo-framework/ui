export interface Frontmatter {
  data: Record<string, string | Record<string, string>>
  found: boolean
}

export function skillNameOf(packageName: string): string
export function frontmatterOf(text: string): Frontmatter
export function checkSkill(folder: string): string[]
