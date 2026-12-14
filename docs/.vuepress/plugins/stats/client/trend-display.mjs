// Beijing has no daylight-saving transitions. Keep the clock fixed while
// preserving the difference between a completed zero and an unfinished hour.
export function todayDisplayBuckets(rangeStart, points) {
  if (!Number.isFinite(rangeStart)) return []
  const beijingDate = new Date(rangeStart + 8 * 3600000).toISOString().slice(0, 10)
  const counts = new Map(points.map(({ label, count }) => [label, count]))
  return Array.from({ length: 24 }, (_, hour) => {
    const displayLabel = `${beijingDate} ${String(hour).padStart(2, '0')}:00`
    const count = counts.get(displayLabel)
    return { displayLabel, value: Number.isSafeInteger(count) && count >= 0 ? count : null }
  })
}

// This is a baseline estimate, not a separate measurement: yesterday's
// remaining hourly counts are scaled by the observed same-hours ratio.
export function todayTrend(rangeStart, current, yesterday) {
  const HOUR = 3600000
  const hours = todayDisplayBuckets(rangeStart, current)
  const prior = todayDisplayBuckets(rangeStart - 24 * HOUR, yesterday)
  const stop = hours.findIndex(p => p.value === null)
  const elapsed = stop < 0 ? hours.length : stop
  const completePrior = prior.length === 24 && prior.every(p => p.value !== null)
  const baseline = prior.slice(0, elapsed).reduce((sum, p) => sum + (p.value ?? 0), 0)
  const observed = hours.slice(0, elapsed).reduce((sum, p) => sum + p.value, 0)
  const gapped = hours.slice(elapsed).some(p => p.value !== null)
  const estimate = completePrior && !gapped && elapsed >= 4 && elapsed < 24 && baseline >= 20 && observed > 0
  const bins = []
  for (let hour = 0; hour < hours.length; hour += 2) {
    const sum = arr => arr.length === 2 && arr.every(p => p?.value != null)
      ? arr[0].value + arr[1].value : null
    const actual = sum(hours.slice(hour, hour + 2))
    const previous = sum(prior.slice(hour, hour + 2))
    const forecast = estimate && hour + 2 > elapsed
      ? Math.round([hour, hour + 1].reduce((total, i) =>
        total + (i < elapsed ? hours[i].value : prior[i].value * observed / baseline), 0))
      : null
    bins.push({ displayLabel: hours[hour].displayLabel, previousLabel: prior[hour].displayLabel, value: actual, previous, forecast, ...(elapsed === hour + 1 ? { partial: true } : {}) })
  }
  return { bins, completePrior }
}
