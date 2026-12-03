-- Apply separately only when starting the shadow rollout. This is additive.
-- The trigger captures late events even when the event's hour has closed.
CREATE TABLE IF NOT EXISTS popular_hourly (
  hour INTEGER NOT NULL,
  path TEXT NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (hour, path)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS popular_hourly_coverage (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  complete_from INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS popular_hourly_on_insert
AFTER INSERT ON views
BEGIN
  INSERT INTO popular_hourly (hour, path, count)
  VALUES (CAST(NEW.ts / 3600000 AS INTEGER) * 3600000, NEW.path, 1)
  ON CONFLICT (hour, path) DO UPDATE SET count = count + 1;
END;

-- Allow the existing five-minute clock tolerance before declaring an hour
-- complete. INSERT OR IGNORE retains the original coverage on redeploy.
INSERT OR IGNORE INTO popular_hourly_coverage (id, complete_from)
VALUES (1, ((CAST(strftime('%s','now') AS INTEGER) * 1000 + 300000) / 3600000 + 1) * 3600000);
