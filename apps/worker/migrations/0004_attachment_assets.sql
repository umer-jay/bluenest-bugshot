CREATE TABLE attachment_assets (
  id TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL,
  chirp_id TEXT NOT NULL,
  descriptor TEXT NOT NULL,
  digest TEXT NOT NULL,
  upload_id TEXT NOT NULL DEFAULT '',
  expires_at INTEGER NOT NULL DEFAULT 0,
  inflight_part INTEGER,
  complete INTEGER NOT NULL DEFAULT 0,
  uploaded_parts TEXT NOT NULL DEFAULT '[]',
  lease TEXT,
  lease_expires INTEGER
);
