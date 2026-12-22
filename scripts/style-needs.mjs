export function topLevel(text) {
  const parts = ['']
  let depth = 0
  let quote = ''
  for (const char of text) {
    if (quote) {
      quote = char === quote ? '' : quote
    }
    else if (char === '"' || char === '\'') {
      quote = char
    }
    else {
      depth += '(['.includes(char) ? 1 : ')]'.includes(char) ? -1 : 0
    }
    if (char === ',' && depth === 0 && !quote) {
      parts.push('')
    }
    else {
      parts[parts.length - 1] += char
    }
  }
  return parts.map(part => part.trim())
}

function closing(text, from) {
  let depth = 0
  for (let at = from; at < text.length; at++) {
    depth += text[at] === '(' ? 1 : text[at] === ')' ? -1 : 0
    if (depth === 0) {
      return at
    }
  }
  return text.length
}

export function needOf(selector, known) {
  const need = []
  let rest = selector
  for (let match = /:(is|where|has|not)\(/.exec(rest); match; match = /:(is|where|has|not)\(/.exec(rest)) {
    const open = match.index + match[0].length - 1
    const end = closing(rest, open)
    if (match[1] !== 'not') {
      const choices = topLevel(rest.slice(open + 1, end)).map(choice => needOf(choice, known))
      if (choices.every(choice => choice.length > 0)) {
        need.push(choices)
      }
    }
    rest = `${rest.slice(0, match.index)}${rest.slice(end + 1)}`
  }
  need.push(...[...rest.matchAll(/\.(m-[\w-]+)/g)].map(match => match[1]).filter(name => known.has(name)))
  return need
}
