const rounded = value => Math.round(value * 100) / 100

export function percentile(values, share) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil(sorted.length * share) - 1)] ?? 0
}

export function summaryOf(values) {
  return { runs: values.length, p50: rounded(percentile(values, 0.5)), p95: rounded(percentile(values, 0.95)), max: rounded(Math.max(...values)) }
}

export function changeOf(before, after) {
  return Object.entries(after).map(([name, now]) => {
    const was = before[name]
    if (!was) {
      return `${name}: ${now.p50} / ${now.p95} ms, new`
    }
    const share = Math.round((now.p50 / was.p50 - 1) * 100)
    return `${name}: ${was.p50} / ${was.p95} → ${now.p50} / ${now.p95} ms, p50 ${share > 0 ? '+' : ''}${share}%`
  })
}
