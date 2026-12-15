-- Gen3 EV Tracker · Initial Multi-Game Schema (FRLG + RSE ready)
-- Designed for seamless migration from localStorage guest mode to Supabase Cloud Sync.

CREATE TYPE game_version_group AS ENUM ('FRLG', 'RSE');
CREATE TYPE game_edition AS ENUM ('FR', 'LG', 'R', 'S', 'E');
CREATE TYPE stat_key AS ENUM ('hp', 'atk', 'def', 'spa', 'spd', 'spe');
CREATE TYPE encounter_method AS ENUM ('walk', 'cave', 'surf', 'old_rod', 'good_rod', 'super_rod', 'vs_seeker');

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  default_game_version game_version_group NOT NULL DEFAULT 'FRLG',
  default_edition game_edition NOT NULL DEFAULT 'FR',
  default_lock_252 BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE natures (
  id TEXT PRIMARY KEY,
  name_es TEXT NOT NULL,
  name_en TEXT NOT NULL,
  increased_stat stat_key,
  decreased_stat stat_key
);

CREATE TABLE pokemon_species (
  dex_number SMALLINT PRIMARY KEY CHECK (dex_number BETWEEN 1 AND 386),
  slug TEXT UNIQUE NOT NULL,
  name_es TEXT NOT NULL,
  name_en TEXT NOT NULL,
  types TEXT[] NOT NULL,
  yield_hp  SMALLINT NOT NULL DEFAULT 0 CHECK (yield_hp  BETWEEN 0 AND 3),
  yield_atk SMALLINT NOT NULL DEFAULT 0 CHECK (yield_atk BETWEEN 0 AND 3),
  yield_def SMALLINT NOT NULL DEFAULT 0 CHECK (yield_def BETWEEN 0 AND 3),
  yield_spa SMALLINT NOT NULL DEFAULT 0 CHECK (yield_spa BETWEEN 0 AND 3),
  yield_spd SMALLINT NOT NULL DEFAULT 0 CHECK (yield_spd BETWEEN 0 AND 3),
  yield_spe SMALLINT NOT NULL DEFAULT 0 CHECK (yield_spe BETWEEN 0 AND 3)
);

CREATE TABLE training_spots (
  id TEXT PRIMARY KEY,
  game_version game_version_group NOT NULL DEFAULT 'FRLG',
  editions game_edition[] NOT NULL,
  dex_number SMALLINT NOT NULL REFERENCES pokemon_species(dex_number),
  location_es TEXT NOT NULL,
  location_en TEXT NOT NULL,
  method encounter_method NOT NULL,
  encounter_rate_pct SMALLINT NOT NULL CHECK (encounter_rate_pct BETWEEN 1 AND 100),
  level_min SMALLINT NOT NULL,
  level_max SMALLINT NOT NULL,
  primary_stat stat_key NOT NULL,
  is_pure_spot BOOLEAN NOT NULL DEFAULT FALSE,
  is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  notes_es TEXT
);

CREATE INDEX idx_spots_game_stat ON training_spots (game_version, primary_stat, is_recommended DESC);

CREATE TABLE training_pokemon (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_version game_version_group NOT NULL DEFAULT 'FRLG',
  edition game_edition,
  dex_number SMALLINT NOT NULL REFERENCES pokemon_species(dex_number),
  nickname TEXT CHECK (char_length(nickname) <= 24),
  nature_id TEXT NOT NULL REFERENCES natures(id),

  has_pokerus BOOLEAN NOT NULL DEFAULT FALSE,
  has_macho_brace BOOLEAN NOT NULL DEFAULT FALSE,
  lock_at_252 BOOLEAN NOT NULL DEFAULT TRUE,

  ev_hp  SMALLINT NOT NULL DEFAULT 0 CHECK (ev_hp  BETWEEN 0 AND 255),
  ev_atk SMALLINT NOT NULL DEFAULT 0 CHECK (ev_atk BETWEEN 0 AND 255),
  ev_def SMALLINT NOT NULL DEFAULT 0 CHECK (ev_def BETWEEN 0 AND 255),
  ev_spa SMALLINT NOT NULL DEFAULT 0 CHECK (ev_spa BETWEEN 0 AND 255),
  ev_spd SMALLINT NOT NULL DEFAULT 0 CHECK (ev_spd BETWEEN 0 AND 255),
  ev_spe SMALLINT NOT NULL DEFAULT 0 CHECK (ev_spe BETWEEN 0 AND 255),

  target_hp  SMALLINT NOT NULL DEFAULT 0 CHECK (target_hp  BETWEEN 0 AND 255),
  target_atk SMALLINT NOT NULL DEFAULT 0 CHECK (target_atk BETWEEN 0 AND 255),
  target_def SMALLINT NOT NULL DEFAULT 0 CHECK (target_def BETWEEN 0 AND 255),
  target_spa SMALLINT NOT NULL DEFAULT 0 CHECK (target_spa BETWEEN 0 AND 255),
  target_spd SMALLINT NOT NULL DEFAULT 0 CHECK (target_spd BETWEEN 0 AND 255),
  target_spe SMALLINT NOT NULL DEFAULT 0 CHECK (target_spe BETWEEN 0 AND 255),

  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,

  CONSTRAINT chk_total_evs_max_510
    CHECK (ev_hp + ev_atk + ev_def + ev_spa + ev_spd + ev_spe <= 510),
  CONSTRAINT chk_target_evs_max_510
    CHECK (target_hp + target_atk + target_def + target_spa + target_spd + target_spe <= 510)
);

CREATE INDEX idx_training_pokemon_user ON training_pokemon (user_id, deleted_at, updated_at DESC);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own profile"
  ON profiles
  FOR ALL
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

ALTER TABLE training_pokemon ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own training pokemon"
  ON training_pokemon
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
