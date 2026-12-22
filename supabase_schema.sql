-- Run this in your Supabase SQL Editor (https://supabase.com)
-- Sets a FIXED server-side Family Passcode. Wrong passcodes are rejected.

-- 1. Clean reset
DROP FUNCTION IF EXISTS get_wedding_room(TEXT);
DROP FUNCTION IF EXISTS save_wedding_room(TEXT, JSONB);
DROP TABLE IF EXISTS budget_rooms CASCADE;
DROP TABLE IF EXISTS app_secrets CASCADE;

-- 2. Private table storing your fixed Family Passcode (never readable by frontend)
CREATE TABLE app_secrets (
  id INT PRIMARY KEY DEFAULT 1,
  passcode TEXT NOT NULL
);

-- CHANGE 'saumya-wedding-2026' BELOW TO YOUR SECRET PASSWORD:
INSERT INTO app_secrets (id, passcode)
VALUES (1, 'saumya-wedding-2026');

-- 3. Budget & Guest List table
CREATE TABLE budget_rooms (
  room_code TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Lock down direct access on both tables
ALTER TABLE app_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_rooms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE app_secrets FROM anon, authenticated;
REVOKE ALL ON TABLE budget_rooms FROM anon, authenticated;

-- 5. Secure read function (verifies fixed password first)
CREATE OR REPLACE FUNCTION get_wedding_room(p_room_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected TEXT;
  result JSONB;
BEGIN
  SELECT passcode INTO expected FROM app_secrets WHERE id = 1;

  IF p_room_code IS NULL OR trim(p_room_code) <> expected THEN
    RAISE EXCEPTION 'Incorrect family passcode';
  END IF;

  SELECT data INTO result
  FROM budget_rooms
  WHERE room_code = expected;

  RETURN result;
END;
$$;

-- 6. Secure save/update function (verifies fixed password first)
CREATE OR REPLACE FUNCTION save_wedding_room(p_room_code TEXT, p_data JSONB)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected TEXT;
  ts TIMESTAMPTZ := NOW();
BEGIN
  SELECT passcode INTO expected FROM app_secrets WHERE id = 1;

  IF p_room_code IS NULL OR trim(p_room_code) <> expected THEN
    RAISE EXCEPTION 'Incorrect family passcode';
  END IF;

  INSERT INTO budget_rooms (room_code, data, updated_at)
  VALUES (expected, p_data, ts)
  ON CONFLICT (room_code)
  DO UPDATE SET data = EXCLUDED.data, updated_at = ts;

  RETURN ts;
END;
$$;

GRANT EXECUTE ON FUNCTION get_wedding_room(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION save_wedding_room(TEXT, JSONB) TO anon, authenticated;
