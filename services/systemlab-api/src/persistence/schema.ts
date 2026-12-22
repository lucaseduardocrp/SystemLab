/**
 * The relational part of the database. Everything a learner owns hangs off `systemlab_users` with
 * ON DELETE CASCADE, so removing a user removes their records, journey and sessions together.
 * Each statement runs on its own (the embedded engine runs one per call) and is safe to repeat.
 */
export const SCHEMA: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS systemlab_records (
    kind text NOT NULL,
    id text NOT NULL,
    payload jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (kind, id)
  )`,
  'CREATE INDEX IF NOT EXISTS systemlab_records_updated_idx ON systemlab_records (kind, updated_at DESC)',

  `CREATE TABLE IF NOT EXISTS systemlab_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    github_id bigint NOT NULL UNIQUE,
    login text NOT NULL,
    name text,
    avatar_url text,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS systemlab_sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS systemlab_sessions_user_idx ON systemlab_sessions (user_id)',

  // The documents of every module (design sessions, evaluations, practice progress, labs, settings), one set per user.
  `CREATE TABLE IF NOT EXISTS systemlab_user_records (
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    kind text NOT NULL,
    id text NOT NULL,
    payload jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, kind, id)
  )`,
  'CREATE INDEX IF NOT EXISTS systemlab_user_records_updated_idx ON systemlab_user_records (user_id, kind, updated_at DESC)',

  // The study journey.
  `CREATE TABLE IF NOT EXISTS journey_profiles (
    user_id uuid PRIMARY KEY REFERENCES systemlab_users (id) ON DELETE CASCADE,
    onboarded boolean NOT NULL DEFAULT false,
    daily_goal_minutes integer NOT NULL DEFAULT 30 CHECK (daily_goal_minutes BETWEEN 5 AND 600),
    time_zone text NOT NULL DEFAULT 'UTC',
    last_heartbeat_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS journey_goals (
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    goal_id text NOT NULL,
    position integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, goal_id)
  )`,
  `CREATE TABLE IF NOT EXISTS journey_daily_activity (
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    local_date text NOT NULL CHECK (local_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
    study_seconds integer NOT NULL DEFAULT 0 CHECK (study_seconds >= 0),
    goal_seconds integer NOT NULL CHECK (goal_seconds > 0),
    PRIMARY KEY (user_id, local_date)
  )`,
  // One row per payment: content finished ('node'), study time of a day ('time', updated as the day grows) and the goal bonus ('goal').
  `CREATE TABLE IF NOT EXISTS journey_xp_events (
    id bigserial PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    source text NOT NULL CHECK (source IN ('node', 'time', 'goal')),
    source_id text NOT NULL,
    xp integer NOT NULL CHECK (xp >= 0),
    local_date text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, source, source_id)
  )`,
  'CREATE INDEX IF NOT EXISTS journey_xp_events_user_date_idx ON journey_xp_events (user_id, local_date)',
  `CREATE TABLE IF NOT EXISTS journey_badges (
    user_id uuid NOT NULL REFERENCES systemlab_users (id) ON DELETE CASCADE,
    code text NOT NULL,
    unlocked_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, code)
  )`,
];
