-- Run this in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS ledger_entries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('CASH_IN', 'CASH_OUT', 'CAPITAL_ADD', 'TRANSFER', 'EXPENSE', 'DRAW', 'OPENING_PROFIT')),
  category TEXT NOT NULL DEFAULT 'TRANSACTION',
  reference_no TEXT DEFAULT '',
  customer_name TEXT DEFAULT '',
  mobile_number TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  amount DOUBLE PRECISION NOT NULL CHECK (amount >= 0),
  fee DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (fee >= 0),
  fee_channel TEXT DEFAULT 'CASH',
  target_account TEXT DEFAULT NULL,
  gcash_delta DOUBLE PRECISION NOT NULL DEFAULT 0,
  cash_delta DOUBLE PRECISION NOT NULL DEFAULT 0,
  gcash_balance_after DOUBLE PRECISION NOT NULL DEFAULT 0,
  cash_balance_after DOUBLE PRECISION NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_created_at ON ledger_entries (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_type ON ledger_entries (entry_type);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES
  ('business_name', 'GCash Operations & Treasury'),
  ('low_gcash_threshold', '2000'),
  ('low_cash_threshold', '2000'),
  ('fee_tiers', '[{"min":1,"max":500,"fee":10},{"min":501,"max":1000,"fee":20},{"min":1001,"max":1500,"fee":30},{"min":1501,"max":2000,"fee":40},{"min":2001,"max":2500,"fee":50},{"min":2501,"max":3000,"fee":60},{"min":3001,"max":3500,"fee":70},{"min":3501,"max":4000,"fee":80},{"min":4001,"max":4500,"fee":90},{"min":4501,"max":5000,"fee":100},{"min":5001,"max":6000,"fee":120},{"min":6001,"max":7000,"fee":140},{"min":7001,"max":8000,"fee":160},{"min":8001,"max":9000,"fee":180},{"min":9001,"max":10000,"fee":200}]')
ON CONFLICT (key) DO NOTHING;

-- Allow backend server access when using anon/publishable key
ALTER TABLE ledger_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE settings DISABLE ROW LEVEL SECURITY;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS app_users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT 'Administrator',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ADMIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE app_users DISABLE ROW LEVEL SECURITY;
