interface StoryIndex {
  entries: Record<string, { id: string, type: string, tags?: string[] }>
}

export function compareScreenshots(index: StoryIndex, files: string[]): { count: number, missing: string[], extra: string[] }
