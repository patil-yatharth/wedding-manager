-- Safe, non-destructive upgrade for an existing Supabase database.
-- Adds optimistic concurrency versioning + lightweight metadata polling.
-- Run this in your Supabase SQL Editor WITHOUT dropping budget_rooms.

-- 1. Add version column (keeps all existing data intact)
ALTER TABLE budget_rooms
  ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

-- 2. Lightweight version check (used by 5s polling to avoid re-downloading full JSON)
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

-- 3. Update get_wedding_room to return data + version + updated_at
DROP FUNCTION IF EXISTS get_wedding_room(TEXT);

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

-- 4. Update save_wedding_room to enforce optimistic concurrency version check
DROP FUNCTION IF EXISTS save_wedding_room(TEXT, JSONB);
DROP FUNCTION IF EXISTS save_wedding_room(TEXT, JSONB, INT);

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
