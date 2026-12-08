CREATE TABLE oauth_attempts (
  state_hash TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','claimed','ready','denied','failed')),
  expected_workspace TEXT,
  expected_user TEXT
);
CREATE TABLE handoffs (
  code_hash TEXT PRIMARY KEY,
  state_hash TEXT NOT NULL UNIQUE REFERENCES oauth_attempts(state_hash),
  challenge TEXT NOT NULL,
  connection_id TEXT NOT NULL,
  generation TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  notion_user_id TEXT NOT NULL,
  workspace_name TEXT NOT NULL,
  person_name TEXT NOT NULL,
  token_pair TEXT,
  expires_at INTEGER NOT NULL,
  consumed_by TEXT
);
CREATE TABLE connections (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  notion_user_id TEXT NOT NULL,
  workspace_name TEXT NOT NULL,
  person_name TEXT NOT NULL,
  generation TEXT NOT NULL,
  token_pair TEXT,
  status TEXT NOT NULL CHECK(status IN ('active','reconnect')),
  refresh_lease TEXT,
  refresh_started INTEGER,
  UNIQUE(workspace_id, notion_user_id)
);
CREATE TABLE sessions (
  credential_hash TEXT PRIMARY KEY,
  connection_id TEXT NOT NULL REFERENCES connections(id),
  generation TEXT NOT NULL,
  last_used_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX sessions_connection ON sessions(connection_id, generation);
CREATE TABLE login_limits (
  bucket TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
