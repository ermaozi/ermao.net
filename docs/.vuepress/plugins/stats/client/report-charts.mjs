import { cities, countries } from './stats-atlas.mjs'

const validCount = n => Number.isSafeInteger(n) && n >= 0
const ranked = (rows, total) => {
  if (!Array.isArray(rows) || !validCount(total) || !total
    || rows.some(row => !validCount(row?.count))
    || rows.reduce((sum, row) => sum + row.count, 0) > total) return []
  return rows.filter(row => row.count > 0).sort((a, b) => b.count - a.count)
}

// Browser counts are disjoint, but the API can cap the number of groups.
// Always use the report total, including any part not covered by the top five.
export function browserDistribution(rows, total) {
  const all = ranked(rows, total)
  if (!all.length) return []
  const result = all.slice(0, 5).map(row => ({ label: row.ua_group, count: row.count }))
  const rest = total - result.reduce((sum, row) => sum + row.count, 0)
  if (rest) result.push({ remainder: true, count: rest })
  let cursor = 0
  return result.map(row => {
    const start = cursor
    cursor += row.count
    return { ...row, start: start / total, fraction: row.count / total }
  })
}

// Do not resolve a city from an IP address. Look up an existing aggregate
// by its country and name. An unresolved label remains in the ranking.
function cityPoint(country, label) {
  const normalized = label.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f\s'’.-]/gu, '')
  return cities[country + ':' + normalized]
}

export function regionData(report, cityMode = false) {
  const rows = ranked(cityMode ? report.cities : report.countries, report.total)
  return rows.flatMap(row => {
    const country = typeof row.country === 'string' ? row.country.toUpperCase() : ''
    if (cityMode && (row.count < 5 || !/^[A-Z]{2}$/.test(country) || typeof row.city !== 'string' || !row.city.trim())) return []
    const label = cityMode ? row.city.trim() : ''
    const point = cityMode ? cityPoint(country, label) : countries[country]
    return [{ country, city: label, point, count: row.count }]
  })
}

// A single projection is used for the coast, labels and marker positions.
// Fit nearby cities without stretching the map. Distant locations use the world extent.
export function mapFrame(rows, cityMode) {
  const world = { x: 0, y: 0, scale: 1 }
  if (!cityMode) return world
  const points = rows.slice(0, 50).flatMap(row => row.point ? [row.point] : [])
  if (!points.length) return world
  const xs = points.map(p => p[0])
  const ys = points.map(p => p[1])
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...ys), bottom = Math.max(...ys)
  const scale = Math.min(9, 558 / (right - left || 1), 192 / (bottom - top || 1))
  if (scale < 1.15) return world
  const x = Math.max(0, Math.min(720 - 720 / scale, (left + right) / 2 - 360 / scale))
  const y = Math.max(0, Math.min(296 - 296 / scale, (top + bottom) / 2 - 148 / scale))
  return { x, y, scale }
}

export function mapDots(rows, frame) {
  const peak = rows[0]?.count
  if (!peak) return []
  return rows.slice(0, 50).flatMap((row, index) => {
    if (!row.point) return []
    const x = (row.point[0] - frame.x) * frame.scale
    const y = (row.point[1] - frame.y) * frame.scale
    if (x < 0 || x > 720 || y < 0 || y > 296) return []
    return [{ index, x, y, radius: 18 * Math.sqrt(row.count / peak) }]
  }).reverse()
}

// Positions are in the map's viewBox. Reserve the active callout first,
// then try each other name on four sides. Never move a marker to fit text.
export function mapLabels(rows, dots, index) {
  const labels = []
  const first = Math.floor(index / 5) * 5
  const visible = dots.filter(d => d.index >= first && d.index < first + 5)
    .sort((a,b) => Number(b.index === index) - Number(a.index === index) || a.index-b.index)
  const overlaps = (a,b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4
    && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 4
  const marks = dots.map(d => ({ ...d, w: 2*d.radius, h: 2*d.radius }))
  for (const d of visible) {
    const selected = d.index === index
    const name = rows[d.index].label
    const text = selected ? name + '  ' + rows[d.index].number : name
    const w = [...text].reduce((a,ch) => a + (ch.codePointAt(0) > 255 ? 20 : 11.5), selected ? 24 : 5)
    const h = selected ? 41 : 28
    if (w > 320) continue
    const dx = w/2 + d.radius + (selected ? 10 : 5)
    const dy = h/2 + d.radius + (selected ? 10 : 5)
    const positions = selected
      ? [[0,-dy],[0,dy],[dx,0],[-dx,0]]
      : [[dx,0],[-dx,0],[0,-dy],[0,dy]]
    const options = positions.map(([x,y]) => ({
      text, selected, index: d.index, w, h,
      x: Math.max(w/2+2, Math.min(718-w/2,d.x+x)),
      y: Math.max(h/2+2, Math.min(294-h/2,d.y+y)),
    }))
    const chosen = options.find(rect => ![...marks,...labels].some(b => overlaps(rect,b)))
    if (chosen) labels.push(chosen)
  }
  return labels
}

// Chart.js clips the fill to the measured curve. Fade the fill on its own
// surface so the grid, strokes and forecast keep their original contrast.
const trendFills = new WeakMap()
export function actualTrendFill({ chart, dataset }) {
  const area = chart.chartArea
  const axis = chart.scales.x
  if (!area || !axis || !(area.bottom > area.top)) return 'transparent'
  const last = dataset.data.findLastIndex(Number.isFinite)
  if (last < 1) return 'transparent'
  const end = axis.getPixelForValue(last)
  if (!Number.isFinite(end) || end <= area.left) return 'transparent'
  const color = dataset.borderColor
  const fade = last === dataset.data.length - 1 ? 0
    : Math.min((end - area.left) * .48, (area.right - area.left) * .16, 110)
  const key = [color, area.top, area.bottom, end, fade].join('/')
  const cached = trendFills.get(chart)
  if (cached?.key === key) return cached.fill

  const vertical = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom)
  vertical.addColorStop(0, color + '38')
  vertical.addColorStop(.58, color + '14')
  vertical.addColorStop(1, color + '00')
  let fill = vertical
  if (fade > 0) {
    const layer = chart.canvas.ownerDocument.createElement('canvas')
    layer.width = Math.ceil(end)
    layer.height = Math.ceil(area.bottom)
    const ctx = layer.getContext('2d')
    ctx.fillStyle = vertical
    ctx.fillRect(0, 0, layer.width, layer.height)
    const tail = ctx.createLinearGradient(end - fade, 0, end, 0)
    tail.addColorStop(0, '#000')
    tail.addColorStop(.2, '#000e')
    tail.addColorStop(.8, '#0001')
    tail.addColorStop(1, '#0000')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = tail
    ctx.fillRect(0, 0, layer.width, layer.height)
    fill = chart.ctx.createPattern(layer, 'no-repeat') || 'transparent'
  }
  trendFills.set(chart, { key, fill })
  return fill
}
