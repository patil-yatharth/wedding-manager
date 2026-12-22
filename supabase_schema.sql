-- Run this in your Supabase SQL Editor (https://supabase.com) for a FRESH setup.
-- For an existing live database, run supabase_migration_versioning.sql instead.
-- Sets a FIXED server-side Family Passcode. Wrong passcodes are rejected.

-- 1. Clean reset
DROP FUNCTION IF EXISTS get_wedding_room_meta(TEXT);
DROP FUNCTION IF EXISTS get_wedding_room(TEXT);
DROP FUNCTION IF EXISTS save_wedding_room(TEXT, JSONB);
DROP FUNCTION IF EXISTS save_wedding_room(TEXT, JSONB, INT);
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

-- 3. Budget & Guest List table (with optimistic concurrency version)
CREATE TABLE budget_rooms (
  room_code TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  version INT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Lock down direct access on both tables
ALTER TABLE app_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_rooms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE app_secrets FROM anon, authenticated;
REVOKE ALL ON TABLE budget_rooms FROM anon, authenticated;

-- 5. Lightweight version check (used by 5s polling to avoid re-downloading full JSON)
CREATE OR REPLACE FUNCTION get_wedding_room_meta(p_room_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected TEXT;
  v_version INT;
  v_updated_at TIMESTAMPTZ;
BEGIN
  SELECT passcode INTO expected FROM app_secrets WHERE id = 1;

  IF p_room_code IS NULL OR trim(p_room_code) <> expected THEN
    RAISE EXCEPTION 'Incorrect family passcode';
  END IF;

  SELECT version, updated_at
  INTO v_version, v_updated_at
  FROM budget_rooms
  WHERE room_code = expected;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'version', v_version,
    'updated_at', v_updated_at
  );
END;
$$;

-- 6. Secure read function (returns data + version + updated_at)
CREATE OR REPLACE FUNCTION get_wedding_room(p_room_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected TEXT;
  result JSONB;
  v_version INT;
  v_updated_at TIMESTAMPTZ;
BEGIN
  SELECT passcode INTO expected FROM app_secrets WHERE id = 1;

  IF p_room_code IS NULL OR trim(p_room_code) <> expected THEN
    RAISE EXCEPTION 'Incorrect family passcode';
  END IF;

  SELECT data, version, updated_at
  INTO result, v_version, v_updated_at
  FROM budget_rooms
  WHERE room_code = expected;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'data', result,
    'version', v_version,
    'updated_at', v_updated_at
  );
END;
$$;

-- 7. Secure save/update function (enforces optimistic concurrency version check)
CREATE OR REPLACE FUNCTION save_wedding_room(
  p_room_code TEXT,
  p_data JSONB,
  p_expected_version INT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  expected TEXT;
  v_version INT;
  ts TIMESTAMPTZ := NOW();
BEGIN
  SELECT passcode INTO expected FROM app_secrets WHERE id = 1;

  IF p_room_code IS NULL OR trim(p_room_code) <> expected THEN
    RAISE EXCEPTION 'Incorrect family passcode';
  END IF;

  -- First save when no row exists yet
  INSERT INTO budget_rooms (room_code, data, version, updated_at)
  VALUES (expected, p_data, 1, ts)
  ON CONFLICT (room_code) DO NOTHING;

  IF FOUND THEN
    RETURN jsonb_build_object('version', 1, 'updated_at', ts);
  END IF;

  -- Row already exists: lock it and verify version if caller provided one
  SELECT version INTO v_version
  FROM budget_rooms
  WHERE room_code = expected
  FOR UPDATE;

  IF p_expected_version IS NOT NULL AND v_version <> p_expected_version THEN
    RAISE EXCEPTION 'VERSION_CONFLICT: expected %, current %', p_expected_version, v_version;
  END IF;

  v_version := v_version + 1;

  UPDATE budget_rooms
  SET data = p_data,
      version = v_version,
      updated_at = ts
  WHERE room_code = expected;

  RETURN jsonb_build_object('version', v_version, 'updated_at', ts);
END;
$$;

GRANT EXECUTE ON FUNCTION get_wedding_room_meta(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_wedding_room(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION save_wedding_room(TEXT, JSONB, INT) TO anon, authenticated;
