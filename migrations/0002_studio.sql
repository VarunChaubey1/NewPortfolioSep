ALTER TABLE leads ADD COLUMN followup TEXT NOT NULL DEFAULT '';
CREATE TABLE content (field TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE documents (name TEXT PRIMARY KEY, data BLOB NOT NULL);
CREATE TABLE activity (
  day TEXT NOT NULL, visitor TEXT NOT NULL, action TEXT NOT NULL,
  source TEXT NOT NULL, country TEXT NOT NULL, device TEXT NOT NULL, seconds INTEGER NOT NULL
);
CREATE INDEX activity_day ON activity(day);
CREATE INDEX session_ttl ON sessions(expires);
CREATE INDEX visit_ttl ON visits(expires);
