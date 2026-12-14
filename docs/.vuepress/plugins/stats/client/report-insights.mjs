import { articlePath } from './overview-metrics.mjs'

const HOUR = 3600000
const DAY = 24 * HOUR
const valid = n => Number.isSafeInteger(n) && n >= 0
const clock = h => String(h).padStart(2, '0') + ':00'
const dateLabel = (start, daily) => new Date(start + 8 * HOUR).toISOString().slice(0, daily ? 10 : 16).replace('T', ' ')
const sum = (items, key) => items.reduce((n, item) => n + item[key], 0)

// Guard against combining two snapshots whose already elapsed hours differ.
function aligned(series, start, daily) {
  if (!Array.isArray(series) || !Number.isFinite(start) || Math.abs(start) > 8.63e15) return false
  return series.every((row, i) => valid(row?.count)
    && row.label === dateLabel(start + i * (daily ? DAY : HOUR), daily))
}

export function referenceDay(report, yesterday) {
  const start = report.range?.start - DAY
  const prior = report.previousPeriod
  const matched = prior?.range?.start === start && prior.range.end === report.range.end - DAY
    && aligned(prior.timeSeries, start, false) && prior.timeSeries.length === report.timeSeries?.length
    && sum(prior.timeSeries, 'count') === prior.total ? prior.timeSeries : []
  if (yesterday?.length !== 24 || !aligned(yesterday, start, false)
    || matched.some((item, i) => item.count !== yesterday[i].count)) return matched
  return yesterday
}

export function alignedReport(report, period) {
  const daily = period === '7d' || period === '30d'
  if (!daily && period !== 'today') return false
  const { range, timeSeries, total } = report
  if (!range || (range.start + 8 * HOUR) % DAY !== 0 || !aligned(timeSeries, range.start, daily) || !timeSeries.length
    || sum(timeSeries, 'count') !== total) return false
  return range.end - range.start === timeSeries.length * (daily ? DAY : HOUR)
    && (daily ? timeSeries.length === parseInt(period, 10) : timeSeries.length <= 24)
}

export function alignedPrior(report, period) {
  const previous = report.previousPeriod
  const shift = (period === 'today' ? 1 : period === '7d' ? 7 : 35) * DAY
  return !!previous && alignedReport(report, period) && alignedReport(previous, period)
    && previous.range.start === report.range.start - shift
    && previous.timeSeries.length === report.timeSeries.length
}

// The difference view uses only matched, completed buckets. Neither yesterday's
// unelapsed hours nor the projection can enter the positive / negative totals.
export function changeTimeline(report, period, comparison) {
  if (!comparison || !alignedPrior(report, period)) return null
  const prior = report.previousPeriod
  if (report.total !== comparison.current || prior.total !== comparison.previous) return null
  const rows = report.timeSeries.map(({ count, label }, i) => {
    const previous = prior.timeSeries[i]
    return { index: i, current: count, previous: previous.count, delta: count - previous.count,
      label: period === 'today' ? clock(i) + '–' + clock(i + 1) : label,
      priorLabel: previous.label }
  })
  if (sum(rows, 'delta') !== comparison.delta) return null
  let highest = null, lowest = null, gain = 0, loss = 0
  for (const row of rows) {
    if (row.delta > (highest?.delta ?? 0)) highest = row
    if (row.delta < (lowest?.delta ?? 0)) lowest = row
    if (row.delta > 0) gain += row.delta
    else loss += row.delta
  }
  return { rows, gain, loss, highest, lowest,
    focus: (highest?.delta ?? 0) >= Math.abs(lowest?.delta ?? 0) ? highest?.index ?? 0 : lowest.index }
}

// Cumulative hourly endpoints are observations, including the last odd hour.
// For future hours keep the exact rounded total of each two-hour forecast.
// Within a complete future pair, the first estimate uses the same pace ratio.
export function cumulativeTimeline(report, period, reference, bins, comparison) {
  if (!alignedReport(report, period)) return []
  const hourly = period === 'today'
  const items = report.timeSeries
  const prior = hourly ? reference : comparison && alignedPrior(report, period) ? report.previousPeriod.timeSeries : null
  const elapsed = items.length
  const rows = []
  let current = 0, previous = 0
  if (hourly) rows.push({ displayLabel: clock(0), value: 0, previous: prior?.length ? 0 : null, forecast: null })
  for (let i = 0; i < (hourly ? 24 : elapsed); i++) {
    if (i < elapsed) current += items[i].count
    if (valid(prior?.[i]?.count)) previous += prior[i].count
    rows.push({ displayLabel: hourly ? clock(i + 1) : items[i].label, value: i < elapsed ? current : null,
      previous: valid(prior?.[i]?.count) ? previous : null, forecast: null })
  }
  if (!hourly || !comparison || prior?.length !== 24 || !comparison.previous || !bins?.length) return rows
  let projected = current
  for (let i = elapsed; i < 24;) {
    const pair = bins[Math.floor(i / 2)]
    if (!valid(pair?.forecast)) break
    if (i % 2) {
      // The estimate for the open pair already includes its first real hour.
      const missing = pair.forecast - items[i - 1].count
      if (!valid(missing)) break
      projected += missing
      rows[++i].forecast = projected
    } else {
      const first = Math.min(pair.forecast, Math.round(prior[i].count * current / comparison.previous))
      rows[i + 1].forecast = projected + first
      projected += pair.forecast
      rows[i + 2].forecast = projected
      i += 2
    }
  }
  return rows
}

// Report the last observed switch between leading and trailing. A tie does
// not reverse direction. Never infer an intersection from the smoothed curve.
export function cumulativeMilestones(rows) {
  let high = null, low = null, turn = null, direction = 0
  for (const [index, row] of rows.entries()) {
    if (!valid(row.value) || !valid(row.previous)) break
    const delta = row.value - row.previous
    if (!delta) continue
    const point = { index, label: row.displayLabel, delta }
    if (delta > (high?.delta ?? 0)) high = point
    if (delta < (low?.delta ?? 0)) low = point
    if (direction && Math.sign(delta) !== direction) turn = point
    direction = Math.sign(delta)
  }
  // After a reversal, show the previous extreme and the last crossing.
  // With no crossover there can only be one non-zero extreme.
  const extreme = turn ? (turn.delta > 0 ? low : high) : high || low
  return { extreme, turn }
}

// The detail response contains a bounded article list plus the largest positive
// and negative movements. Deduplicate before filtering or attributing changes.
export function articleRows(report) {
  const pages = report.articleTagsInput?.pages
  const list = Array.isArray(pages) && pages.length ? pages
    : (report.pages || []).map(row => ({ path: row.path, current: row.count }))
  const seen = new Map()
  for (const items of [list, report.articleMovement?.rising, report.articleMovement?.falling]) {
    if (!Array.isArray(items)) continue
    for (const row of items) {
      if (!articlePath(row?.path) || !valid(row.current) || row.current > report.total) continue
      const previous = valid(row.previous) && row.previous <= report.previousPeriod?.total ? row.previous : null
      const earlier = seen.get(row.path)
      if (earlier && (earlier.current !== row.current || earlier.previous !== null)) continue
      seen.set(row.path, { path: row.path, current: row.current, previous,
        delta: previous === null ? null : row.current - previous })
    }
  }
  return [...seen.values()]
}

export function rankArticles(rows, mode, comparable) {
  if (mode !== 'popular' && !comparable) return []
  return rows.filter(row => mode === 'popular' ? row.current > 0
    : valid(row.previous) && (mode === 'rising' ? row.delta >= 5 : row.delta <= -5))
    .sort((a, b) => (mode === 'popular' ? b.current - a.current
      : mode === 'rising' ? b.delta - a.delta : a.delta - b.delta) || a.path.localeCompare(b.path))
}

// A horizontal waterfall starts at zero net change. "All other pages" is the
// residual of BOTH site totals, so it includes non-articles and omitted paths.
export function movementBreakdown(rows, comparison, pin = null) {
  if (!comparison || !valid(comparison.current) || !valid(comparison.previous)
    || comparison.current - comparison.previous !== comparison.delta) return null
  const candidates = rows.filter(row => valid(row.current) && valid(row.previous) && articlePath(row.path)
    && row.current - row.previous === row.delta)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || a.path.localeCompare(b.path))
  const focus = candidates.find(row => row.path === pin)
  const chosen = candidates.filter(row => Math.abs(row.delta) >= 5).slice(0, 5)
  if (focus && !chosen.includes(focus)) chosen.splice(4, 1, focus)
  if (!chosen.length || new Set(chosen.map(r => r.path)).size !== chosen.length) return null
  const current = comparison.current - sum(chosen, 'current')
  const previous = comparison.previous - sum(chosen, 'previous')
  if (!valid(current) || !valid(previous)) return null
  const rest = { path: '', current, previous, delta: current - previous }
  let position = 0
  const steps = [...chosen, rest].map(row => {
    const start = position
    position += row.delta
    return { ...row, start, end: position }
  })
  if (position !== comparison.delta) return null
  const min = Math.min(0, ...steps.map(step => step.end))
  const max = Math.max(0, ...steps.map(step => step.end))
  const percent = n => 100 * (n - min) / (max - min || 1)
  const place = row => ({ ...row, left: percent(Math.min(row.start, row.end)),
    width: Math.abs(percent(row.start) - percent(row.end)), edge: percent(row.end) })
  return { steps: steps.map(place), zero: percent(0),
    net: place({ start: 0, end: position, delta: position }) }
}
