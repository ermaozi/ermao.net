export function summarizeTags(pages, tagsByPath) {
  const byTag = new Map()
  const seen = new Set()
  for (const row of pages) {
    if (typeof row?.path !== 'string' || seen.has(row.path)) continue
    if (![row.current, row.previous].every(n => Number.isSafeInteger(n) && n >= 0)) continue
    seen.add(row.path)
    const base = row.path.replace(/(?:\.html|\/)$/, '')
    let normalized = base
    try { normalized = decodeURI(base) } catch {}
    const mapped = [row.path, base, base + '/', base + '.html', normalized + '/', normalized + '.html']
      .find(path => Object.hasOwn(tagsByPath, path))
    const uniqueTags = new Set()
    for (const title of (mapped ? tagsByPath[mapped] : [])) {
      const key = title.normalize('NFKC').toLowerCase()
      if (uniqueTags.has(key)) continue
      uniqueTags.add(key)
      if (!byTag.has(key)) byTag.set(key, { title, current:0, previous:0, supportingArticles:0, grossGain:0, largestGain:0 })
      const item = byTag.get(key)
      item.current += row.current
      item.previous += row.previous
      const gain = row.current - row.previous
      if (gain > 0) {
        item.supportingArticles++
        item.grossGain += gain
        item.largestGain = Math.max(item.largestGain, gain)
      }
    }
  }
  return [...byTag.values()].map(tag => ({ ...tag, delta:tag.current-tag.previous }))
    .sort((a,b) => b.current-a.current || a.title.localeCompare(b.title))
}

// A single viral article can carry many tags. Keep it in the article summary,
// not in a claim that a topic broadly rose.
export function findRisingTag(tags) {
  return tags.filter(tag => tag.delta >= 5 && tag.supportingArticles >= 2
    && tag.largestGain * 5 < tag.grossGain * 4)
    .sort((a,b) => b.delta-a.delta || b.current-a.current || a.title.localeCompare(b.title))[0] || null
}
