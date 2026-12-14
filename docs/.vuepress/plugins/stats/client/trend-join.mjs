// Both lines meet at the last measured point. Only the two adjacent handles
// change, so the stroke styles, bins, tooltips and measured-only fill stay intact.
export function smoothTrendJoin(left, end, start, right) {
  const valid = point => point && !point.skip && Number.isFinite(point.x) && Number.isFinite(point.y)
  if (![left, end, start, right].every(valid)
    || end.x !== start.x || end.y !== start.y
    || !(left.x < end.cp1x && end.cp1x < end.x && start.x < start.cp2x && start.cp2x < right.x)) return false

  const incoming = (end.y - left.y) / (end.x - left.x)
  const outgoing = (right.y - start.y) / (right.x - start.x)
  // At a turning point the shared tangent is horizontal. Otherwise use the
  // gentler slope to keep both Bézier handles within the neighboring values.
  const slope = Math.sign(incoming) === Math.sign(outgoing)
    ? Math.sign(incoming) * Math.min(Math.abs(incoming), Math.abs(outgoing))
    : 0
  end.cp1y = end.y + (end.cp1x - end.x) * slope
  start.cp2y = start.y + (start.cp2x - start.x) * slope
  return true
}

export const trendJoinPlugins = [{
  id: 'statsTrendJoin',
  beforeDatasetsDraw(chart) {
    const index = key => chart.data.datasets.findIndex(set => set.seriesKey === key)
    const actualIndex = index('actual')
    const forecastIndex = index('forecast')
    if (actualIndex < 0 || forecastIndex < 0
      || !chart.isDatasetVisible(actualIndex) || !chart.isDatasetVisible(forecastIndex)) return
    const join = chart.data.datasets[forecastIndex].forecastStart - 1
    if (!Number.isInteger(join) || join < 1) return

    const actual = chart.getDatasetMeta(actualIndex)
    const forecast = chart.getDatasetMeta(forecastIndex)
    // Calculate once for this frame before the fill and either stroke draw.
    actual.dataset.updateControlPoints(chart.chartArea, actual.iScale.axis)
    forecast.dataset.updateControlPoints(chart.chartArea, forecast.iScale.axis)
    smoothTrendJoin(actual.data[join - 1], actual.data[join], forecast.data[join], forecast.data[join + 1])
  },
}]
