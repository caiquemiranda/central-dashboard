CREATE TABLE IF NOT EXISTS youtube_cache (
  channel TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL,
  resolved INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  items TEXT NOT NULL
);
