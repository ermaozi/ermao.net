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
