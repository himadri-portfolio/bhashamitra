-- Payment / TrxID verification orders submitted from /buy
CREATE TABLE IF NOT EXISTS payment_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bkash', 'nagad')),
  sender_last4 TEXT NOT NULL,
  trx_id TEXT NOT NULL UNIQUE COLLATE NOCASE,
  amount INTEGER NOT NULL DEFAULT 499,
  customer_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  issued_license_id INTEGER REFERENCES license_keys(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON payment_orders(status, id DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_email ON payment_orders(email);
