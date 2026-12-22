CREATE TABLE IF NOT EXISTS dashboard (
  id INTEGER PRIMARY KEY CHECK (id=1),
  revision INTEGER NOT NULL,
  data TEXT
);
INSERT OR IGNORE INTO dashboard (id, revision) VALUES (1, 0);
