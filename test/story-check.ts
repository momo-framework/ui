export interface StoryWatch {
  end: (faults: () => string[]) => void
}

export function watchStory(): StoryWatch {
  const heard: string[] = []
  const original = console.warn
  console.warn = (...args: unknown[]) => {
    const text = args.map(String).join(' ')
    if (text.includes('[Vue warn]')) {
      heard.push(text.split('\n')[0] as string)
    }
    original(...args)
  }
  return {
    end: (faults) => {
      try {
        const crooked = faults()
        if (crooked.length > 0) {
          throw new Error(`The story is crooked in some theme:\n${crooked.join('\n')}`)
        }
        if (heard.length > 0) {
          throw new Error(`The story made Vue warn: ${heard.join('; ')}`)
        }
      }
      finally {
        console.warn = original
      }
    },
  }
}
