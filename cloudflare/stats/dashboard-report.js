// The report's calendar is Beijing time; UTC aggregates and collection stay unchanged.
const HOUR = 3600000;
const DAY = 24 * HOUR;
const EAST8 = 8 * HOUR;
const dayStart = ms => Math.floor((ms + EAST8) / DAY) * DAY - EAST8;
const localDate = ms => new Date(ms + EAST8).toISOString().slice(0, 10);

function dateBoundary(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) throw new Error('Invalid report date');
  const timestamp = Date.parse(value + 'T00:00:00+08:00');
  if (!Number.isFinite(timestamp) || localDate(timestamp) !== value) throw new Error('Invalid report date');
  return timestamp;
}

export function dashboardConfig(params, now = Date.now()) {
  const today = dayStart(now);
  const period = params.get('period') ?? '7d';
  const details = params.get('detail') === '1';
  const first = params.get('from');
  const last = params.get('through');
  let start, end, granularity, previous = null, ttl = 900;
  if (first !== null || last !== null) {
    start = dateBoundary(first);
    end = dateBoundary(last) + DAY;
    if (end <= start || end > today || start < 0) throw new Error('Invalid report date range');
    if (end - start > 366 * DAY) throw new Error('Report date range cannot exceed 366 days');
    granularity = end - start <= 2 * DAY ? 'hour' : end - start > 90 * DAY ? 'month' : 'day';
  } else if (period === 'today' && details) {
    start = today;
    end = Math.floor(now / HOUR) * HOUR;
    granularity = 'hour';
    ttl = 300;
    if (end > start) previous = { start: start - DAY, end: end - DAY };
  } else if (period === '24h') {
    // Exactly 24 completed hours, with aligned same-size comparison.
    end = Math.floor(now / HOUR) * HOUR;
    start = end - DAY;
    granularity = 'hour';
    ttl = 300;
    previous = { start: start - DAY, end: start };
  } else {
    const days = { '7d': 7, '30d': 30, '1y': 365 }[period];
    if (!Number.isInteger(days)) throw new Error('Unsupported stats period');
    end = today;
    start = end - days * DAY;
    granularity = days > 90 ? 'month' : 'day';
    if (period !== '1y') {
      const offset = (details ? Math.ceil(days / 7) * 7 : days) * DAY;
      previous = { start: start - offset, end: end - offset };
    }
  }
  const format = { hour: '%Y-%m-%d %H:00', day: '%Y-%m-%d', month: '%Y-%m' }[granularity];
  // Only today's authenticated detail view can request the existing raw city
  // dimension. Daily aggregates have no cities, so never extrapolate over them.
  const includeCities = details && first === null && period === 'today' && end > start
    && params.get('cities') === '1';
  const cacheKey = `stats:dashboard:${details ? "v2" : "v1"}:${period}:${start}:${end}`;
  return {
    dashboard: true, details, includeCities, period: first === null ? period : 'custom', granularity, timeFormat: format,
    current: { start, end }, previous: previous || { start, end: start }, includeComparison: Boolean(previous),
    useAggregated: end - start > 2 * DAY, ttl, cacheKey: includeCities ? `${cacheKey}:cities-v1` : cacheKey
  };
}

function makeBins(range, granularity, period) {
  const bins = [];
  for (let start = range.start; start < range.end;) {
    const date = new Date(start + EAST8);
    const boundary = granularity === 'month'
      ? Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - EAST8
      : start + (granularity === 'hour' ? HOUR : DAY);
    const end = Math.min(boundary, range.end);
    const iso = date.toISOString();
    const label = granularity === 'month' ? iso.slice(0, 7)
      : granularity === 'day' ? iso.slice(0, 10) : iso.slice(0, 16).replace('T', ' ');
    bins.push([period, label, start, end]);
    start = end;
  }
  return bins;
}

// Each bin sums UTC daily totals where the entire UTC day belongs to that bin.
// Scan raw timestamps only for the partial days and full days missing aggregates.
const TREND_SQL = `
WITH bins AS MATERIALIZED (
  SELECT value->>0 AS period, value->>1 AS label,
    value->>2 AS start_ms, value->>3 AS end_ms,
    (((value->>2) + 86399999) / 86400000) * 86400000 AS full_start,
    MAX((((value->>2) + 86399999) / 86400000) * 86400000, ((value->>3) / 86400000) * 86400000) AS full_stop
  FROM json_each(?)
), offsets(n) AS (
  VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)
), full_days AS MATERIALIZED (
  SELECT b.period, b.label, b.full_start + (a.n + 10*t.n)*86400000 AS day_ms
  FROM bins b CROSS JOIN offsets a CROSS JOIN offsets t
  WHERE b.full_start + (a.n + 10*t.n)*86400000 < b.full_stop
), full_totals AS MATERIALIZED (
  SELECT d.period, d.label, d.day_ms, s.count
  FROM full_days d LEFT JOIN daily_stats s
  ON s.date = date(d.day_ms / 1000,'unixepoch') AND s.type = 'total' AND s.name = 'total'
), coverage AS (
  SELECT period, label, count FROM full_totals WHERE count IS NOT NULL
  UNION ALL
  SELECT period, label, (SELECT COUNT(*) FROM views WHERE ts >= day_ms AND ts < day_ms + 86400000)
  FROM full_totals WHERE count IS NULL
  UNION ALL
  SELECT period, label, (SELECT COUNT(*) FROM views WHERE ts >= start_ms AND ts < MIN(end_ms, full_start))
  FROM bins
  UNION ALL
  SELECT period, label, (SELECT COUNT(*) FROM views WHERE ts >= MAX(start_ms, full_stop) AND ts < end_ms)
  FROM bins
)
SELECT period AS period_key, label, SUM(count) AS count FROM coverage GROUP BY period, label ORDER BY label
`;

export async function dashboardTrend(db, config) {
  const bins = [...makeBins(config.current, config.granularity, 'current')];
  if (config.includeComparison) bins.push(...makeBins(config.previous, config.granularity, 'previous'));
  const result = await db.prepare(TREND_SQL).bind(JSON.stringify(bins)).all();
  return result.results ?? [];
}

// Inputs contain only grouped referrer strings/counts. Return normalized host labels
// and a separate known-source sum so the caller can distinguish unknown from long tail.
export const dashboardSourceSQL = (input) => `
  , source_urls AS (
    SELECT ref, count FROM (${input})
    WHERE lower(ref) LIKE 'https://%' OR lower(ref) LIKE 'http://%'
  ), source_authorities AS (
    SELECT lower(substr(rest, 1, instr(rest || '/', '/') - 1)) AS authority, count
    FROM (SELECT substr(ref, instr(ref, '://') + 3) AS rest, count FROM source_urls)
  ), source_hosts AS (
    SELECT rtrim(CASE WHEN host LIKE 'www.%' THEN substr(host,5) ELSE host END, '.') AS host, count
    FROM (
      SELECT replace(substr(noquery,1,instr(noquery||':',':')-1),char(9),' ') AS host, count
      FROM (
        SELECT substr(nohash,1,instr(nohash||'?','?')-1) AS noquery, count
        FROM (SELECT substr(authority,1,instr(authority||'#','#')-1) AS nohash, count FROM source_authorities)
      )
      WHERE instr(noquery,'@') = 0
    )
  ), grouped_sources AS MATERIALIZED (
    SELECT CASE WHEN host IN ('ermao.net','api.ermao.net') THEN 'internal' ELSE host END AS name,
      SUM(count) AS count
    FROM source_hosts
    WHERE host LIKE '%.%' AND host NOT GLOB '*[^a-z0-9.-]*'
    GROUP BY 1
  )
`;

export const dashboardSourceColumns = `
  , (SELECT json_group_array(json_object('name',name,'count',count))
    FROM (
      SELECT name,count FROM grouped_sources
      WHERE name != 'internal' ORDER BY count DESC, name LIMIT 20
    )) AS dashboard_external_json
  , (SELECT COALESCE(SUM(count),0) FROM grouped_sources) AS dashboard_known
  , (SELECT COALESCE(SUM(count),0) FROM grouped_sources WHERE name = 'internal') AS dashboard_internal
`;


// Compare all article paths before ranking, not merely both top lists.
// Input is internal SQL built from the report's existing date-bounded CTEs.
export const dashboardMovementColumns = input => `
  , (WITH article_counts AS (
      SELECT path,
        SUM(CASE WHEN period_key = 'current' THEN count ELSE 0 END) AS current,
        SUM(CASE WHEN period_key = 'previous' THEN count ELSE 0 END) AS previous
      FROM (${input})
      WHERE (path GLOB '/article/*' OR path GLOB '/blog/*' OR path GLOB '/posts/*'
          OR path GLOB '/en/article/*' OR path GLOB '/en/blog/*' OR path GLOB '/en/posts/*')
        AND path NOT GLOB '*/page/*'
        AND path NOT GLOB '*/blog/tags/*'
        AND path NOT GLOB '*/blog/categories/*'
        AND path NOT GLOB '*/blog/archives/*'
        AND RTRIM(path, '/') NOT IN ('/article','/blog','/posts','/en/article','/en/blog','/en/posts')
      GROUP BY path
    ), changes AS (
      SELECT *, current - previous AS delta FROM article_counts
      WHERE ABS(current - previous) >= 5
    )
    SELECT json_object(
      'articles', json((SELECT json_group_array(json_object('path', path, 'current', current, 'previous', previous))
        FROM (SELECT * FROM article_counts ORDER BY current + previous DESC, path LIMIT 1000))),
      'pathCount', (SELECT COUNT(*) FROM article_counts),
      'rising', json((SELECT json_group_array(json_object('path', path, 'current', current, 'previous', previous))
        FROM (SELECT * FROM changes WHERE delta > 0 ORDER BY delta DESC, path LIMIT 6))),
      'falling', json((SELECT json_group_array(json_object('path', path, 'current', current, 'previous', previous))
        FROM (SELECT * FROM changes WHERE delta < 0 ORDER BY delta ASC, path LIMIT 6)))
    )
  ) AS dashboard_movement_json`;
