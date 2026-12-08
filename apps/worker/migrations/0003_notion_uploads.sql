-- Media bytes now pass through the Worker directly to Notion. Retain immutable ownership/hash
-- metadata only. Legacy R2 object keys are not UUIDs and must be re-uploaded from the local draft.
ALTER TABLE screenshot_assets RENAME COLUMN object_key TO notion_upload_id;
