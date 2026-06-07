-- Migration: Add users table for authentication
-- Run this after the existing schema push

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'operator',  -- admin | operator | viewer
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- Seed default admin user (password: Admin@1234)
-- Change immediately after first login!
INSERT INTO users (username, password_hash, full_name, role)
VALUES (
  'admin',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/HS.iK.e', -- Admin@1234
  'HYDRAA Administrator',
  'admin'
)
ON CONFLICT (username) DO NOTHING;

-- Example operator account (password: Operator@123)
INSERT INTO users (username, password_hash, full_name, role)
VALUES (
  'operator',
  '$2a$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', -- Operator@123
  'Inventory Operator',
  'operator'
)
ON CONFLICT (username) DO NOTHING;
