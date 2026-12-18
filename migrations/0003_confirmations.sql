ALTER TABLE leads ADD COLUMN acknowledgement TEXT NOT NULL DEFAULT 'Off';
ALTER TABLE leads ADD COLUMN retries INTEGER NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN retry_at INTEGER NOT NULL DEFAULT 0;
CREATE INDEX pending_receipts ON leads(acknowledgement, retry_at);
CREATE INDEX pending_notices ON leads(delivery, due);
