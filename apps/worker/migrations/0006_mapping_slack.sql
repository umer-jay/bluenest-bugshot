ALTER TABLE site_mappings ADD COLUMN slack_config TEXT
 CHECK (slack_config IS NULL OR json_valid(slack_config));
-- Old Worker versions clear metadata on deletion too; revive cannot resurrect a channel.
CREATE TRIGGER clear_deleted_mapping_slack AFTER UPDATE OF deleted ON site_mappings
 WHEN NEW.deleted=1
 BEGIN
  UPDATE site_mappings SET slack_config=NULL
   WHERE workspace_id=NEW.workspace_id AND domain=NEW.domain AND path_prefix=NEW.path_prefix;
 END;
