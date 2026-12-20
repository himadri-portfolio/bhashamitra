-- User self-submitted password reset queue (verified & reset by admin via dashboard)
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  email TEXT NOT NULL,
  verification_hint TEXT NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_password_resets_status_id
  ON password_reset_requests(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_password_resets_email
  ON password_reset_requests(email);
