-- Live announcements broadcast from /dashboard to MS Word Add-in & website
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'update', 'warning')),
  target_plan TEXT NOT NULL DEFAULT 'all' CHECK (target_plan IN ('all', 'free', 'pro')),
  cta_label TEXT,
  cta_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_announcements_active ON announcements(is_active, id DESC);

-- User feedback, bug reports & wrong/missing word reports from MS Word Add-in or /support
CREATE TABLE IF NOT EXISTS user_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  email TEXT COLLATE NOCASE,
  category TEXT NOT NULL DEFAULT 'wrong_word' CHECK (category IN ('wrong_word', 'bug', 'feature', 'support')),
  app_version TEXT,
  original_word TEXT,
  suggested_word TEXT,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_user_feedback_status ON user_feedback(status, id DESC);
