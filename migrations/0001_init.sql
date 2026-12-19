-- Cloudflare D1 (SQLite) schema for BhashaMitra
-- Matches the existing php-backend MySQL tables (`users` and `license_keys`).

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  session_token TEXT,
  token_expires_at TEXT,
  pro_activated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_session_token ON users(session_token);

CREATE TABLE IF NOT EXISTS license_keys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key_hash TEXT NOT NULL UNIQUE,
  key_ciphertext TEXT,
  key_iv TEXT,
  key_tag TEXT,
  key_last4 TEXT,
  issued_to TEXT,
  issued_at TEXT,
  notes TEXT,
  redeemed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  redeemed_at TEXT,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_license_keys_redeemed_by ON license_keys(redeemed_by_user_id);
CREATE INDEX IF NOT EXISTS idx_license_keys_issued_to ON license_keys(issued_to);
