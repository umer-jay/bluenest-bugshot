CREATE TABLE site_mappings (
 workspace_id TEXT NOT NULL,
 domain TEXT NOT NULL,
 path_prefix TEXT NOT NULL,
 data_source_id TEXT NOT NULL,
 project TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 deleted INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(workspace_id, domain, path_prefix)
);
