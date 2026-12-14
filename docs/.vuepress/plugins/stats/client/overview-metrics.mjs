const HOUR = 3600000
const DAY = HOUR * 24
const valid = n => Number.isSafeInteger(n) && n >= 0
const add = rows => rows.reduce((sum, row) => sum + row.count, 0)

export function articlePath(path) {
  return typeof path === 'string' && /^\/(?:en\/)?(?:article|posts|blog)\/[^/]+\/?$/u.test(path)
    && !/[\\\u0000-\u001f?#]/u.test(path) && !/\/(?:\.{1,2}|(?:%2e){1,2})\/?$/iu.test(path)
    && !/^\/(?:en\/)?blog\/(?:tags|categories|archives|page)\/?$/u.test(path)
}

function hourlyCoverage(rows, range, total) {
  if (!Array.isArray(rows) || !range || !valid(total) || !Number.isFinite(range.start) || !Number.isFinite(range.end)) return false
  if (!Number.isInteger((range.end - range.start) / HOUR) || range.end <= range.start || range.end - range.start > DAY) return false
  if (rows.length !== (range.end - range.start) / HOUR || !rows.every(row => valid(row?.count))) return false
  return rows.every((row, i) => row.label === new Date(range.start + (i + 8) * HOUR).toISOString().slice(0, 16).replace('T', ' ')) && add(rows) === total
}

// Existing API returns completed hours only. Missing comparison is not a zero.
export function matchedChange(report, period) {
  const { range, total, previousPeriod: prior, timeSeries } = report
  if (!['today', '7d', '30d'].includes(period) || !prior || !valid(total) || !valid(prior.total)) return null
  if (!range || !prior.range || ![range.start, range.end, prior.range.start, prior.range.end].every(Number.isFinite)
    || range.end <= range.start || prior.range.start >= range.start
    || range.end - range.start !== prior.range.end - prior.range.start) return null
  if (period === 'today') {
    if ((range.start + 8 * HOUR) % DAY !== 0 || range.start - prior.range.start !== DAY
      || !hourlyCoverage(timeSeries, range, total)
      || !hourlyCoverage(prior.timeSeries, prior.range, prior.total)) return null
  } else {
    if (range.end - range.start !== Number.parseInt(period, 10) * DAY || range.start - prior.range.start !== (period === '7d' ? 7 : 35) * DAY) return null
    for (const [series, expected] of [[timeSeries, total], [prior.timeSeries, prior.total]]) {
      if (!Array.isArray(series) || series.length !== (range.end - range.start) / DAY || !series.every(row => valid(row?.count)) || add(series) !== expected) return null
    }
  }
  return { current: total, previous: prior.total, delta: total - prior.total, end: range.end,
    percentage: prior.total > 0 ? (total - prior.total) * 100 / prior.total : null }
}

// Only named referrers can be inspected. The report does not expose searches
// or a per-article source breakdown, and the long tail has no domain labels.
export function referringDomains(sources, total) {
  if (!sources || !valid(total) || !Array.isArray(sources.external)
    || ![sources.internal, sources.unknown, sources.otherExternal].every(valid)) return []
  const rows = sources.external
  if (!rows.every(row => valid(row?.count) && typeof row.name === 'string'
    && /^[a-z0-9.-]+\.[a-z0-9-]+$/u.test(row.name))) return []
  if (add(rows) + sources.internal + sources.unknown + sources.otherExternal !== total) return []
  return rows.filter(row => row.count > 0).sort((a, b) => b.count - a.count)
}

export function largestPageChange(movement, comparable) {
  if (!comparable || !movement) return null
  // The site's net change can have the opposite sign to the largest move.
  let best = null
  for (const list of [movement.rising, movement.falling]) {
    if (!Array.isArray(list)) continue
    for (const row of list) {
      if (!articlePath(row?.path) || !valid(row.current) || !valid(row.previous)
        || row.current > comparable.current || row.previous > comparable.previous) continue
      const delta = row.current - row.previous
      if (Math.abs(delta) > Math.abs(best?.delta ?? 0)) {
        best = { path: row.path, current: row.current, previous: row.previous, delta }
      }
    }
  }
  return best
}
