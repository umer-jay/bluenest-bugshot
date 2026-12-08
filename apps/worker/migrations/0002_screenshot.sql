CREATE TABLE screenshot_assets (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL REFERENCES connections(id),
  chirp_id TEXT NOT NULL,
  digest TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  object_key TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE chirp_sends (
  data_source_id TEXT NOT NULL,
  chirp_id TEXT NOT NULL,
  connection_id TEXT NOT NULL REFERENCES connections(id),
  request_hash TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('prepared','creating','uncertain','done')),
  lease TEXT,
  lease_expires INTEGER,
  page_url TEXT,
  PRIMARY KEY(data_source_id,chirp_id)
);
CREATE TABLE notion_queue (
  integration_id TEXT PRIMARY KEY,
  next_at INTEGER NOT NULL
);
