-- ============================================
-- Synthetic Arena — Extended Schema (Migration 002)
-- Multi-Agent UX Simulator — Missing Components
-- ============================================
-- Run this AFTER 001_initial_schema.sql
-- Supabase Dashboard → SQL Editor → New Query → Paste & Run
-- ============================================

-- ============================================
-- 1. Users — Basic user accounts for ownership
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email      TEXT UNIQUE,
  name       TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

COMMENT ON TABLE users IS 'Basic user accounts for session ownership and quotas';

-- Add user_id to sessions (nullable to maintain backwards compatibility)
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);

-- ============================================
-- 2. Simulations — Tracks each run with config
-- ============================================
CREATE TABLE IF NOT EXISTS simulations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  mode       TEXT NOT NULL DEFAULT 'solo'
               CHECK (mode IN ('solo', 'group', 'scenario')),
  status     TEXT NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'completed', 'failed')),
  config     JSONB NOT NULL DEFAULT '{}',               -- { agentCount, temperature, maxTurns, model }
  started_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  ended_at   TIMESTAMPTZ                                -- NULL until completed/failed
);

CREATE INDEX IF NOT EXISTS idx_simulations_session_id ON simulations (session_id);
CREATE INDEX IF NOT EXISTS idx_simulations_status ON simulations (status);

COMMENT ON TABLE simulations IS 'Each simulation run within a session — tracks mode, config, and lifecycle';

-- ============================================
-- 3. Insights — Persistent generated outputs
-- ============================================
CREATE TABLE IF NOT EXISTS insights (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  simulation_id   UUID REFERENCES simulations(id) ON DELETE SET NULL,
  summary         TEXT,                                  -- Human-readable summary
  pain_points     JSONB NOT NULL DEFAULT '[]',           -- InsightItem[]
  feature_requests JSONB NOT NULL DEFAULT '[]',          -- InsightItem[]
  sentiment       JSONB NOT NULL DEFAULT '{}',           -- { positive, neutral, negative, highlights }
  key_objections  JSONB NOT NULL DEFAULT '[]',           -- InsightItem[]
  confidence      JSONB NOT NULL DEFAULT '{}',           -- { overall: 0.72 }
  created_at      TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_insights_session_id ON insights (session_id);
CREATE INDEX IF NOT EXISTS idx_insights_simulation_id ON insights (simulation_id);

COMMENT ON TABLE insights IS 'Persistent UX insights generated from simulation conversations';

-- ============================================
-- 4. Agent Interactions — Inter-persona dynamics
-- ============================================
CREATE TABLE IF NOT EXISTS agent_interactions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id       UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  simulation_id    UUID REFERENCES simulations(id) ON DELETE SET NULL,
  from_persona_id  UUID REFERENCES personas(id) ON DELETE CASCADE NOT NULL,
  to_persona_id    UUID REFERENCES personas(id) ON DELETE CASCADE NOT NULL,
  interaction_type TEXT NOT NULL
                     CHECK (interaction_type IN ('agree', 'disagree', 'influence', 'challenge', 'support')),
  weight           FLOAT NOT NULL DEFAULT 1.0,           -- Strength of interaction (0-2)
  context          TEXT,                                  -- Optional: what triggered the interaction
  created_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_interactions_simulation ON agent_interactions (simulation_id);
CREATE INDEX IF NOT EXISTS idx_interactions_from ON agent_interactions (from_persona_id);
CREATE INDEX IF NOT EXISTS idx_interactions_to ON agent_interactions (to_persona_id);

COMMENT ON TABLE agent_interactions IS 'Captured influence/disagreement dynamics between personas';

-- ============================================
-- 5. Prompt Versions — Track prompt changes
-- ============================================
CREATE TABLE IF NOT EXISTS prompt_versions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type       TEXT NOT NULL
               CHECK (type IN ('persona_generation', 'chat', 'focus_group', 'insight', 'memory_extractor')),
  content    TEXT NOT NULL,                              -- Full prompt template text
  version    INTEGER NOT NULL DEFAULT 1,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  metadata   JSONB DEFAULT '{}',                         -- { author, changeNotes }
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Ensure only one active prompt per type
CREATE UNIQUE INDEX IF NOT EXISTS idx_prompt_versions_active
  ON prompt_versions (type) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_prompt_versions_type ON prompt_versions (type, version DESC);

COMMENT ON TABLE prompt_versions IS 'Versioned prompt templates for reproducibility and debugging';

-- ============================================
-- 6. Logs — Observability and debugging
-- ============================================
CREATE TABLE IF NOT EXISTS logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID REFERENCES sessions(id) ON DELETE SET NULL,
  simulation_id   UUID REFERENCES simulations(id) ON DELETE SET NULL,
  event           TEXT NOT NULL
                    CHECK (event IN ('llm_request', 'llm_response', 'error', 'moderation_flag',
                                     'memory_extraction', 'insight_generation', 'evaluation')),
  payload         JSONB NOT NULL DEFAULT '{}',           -- Event-specific data
  latency_ms      INTEGER,                               -- Time taken in milliseconds
  prompt_version_id UUID REFERENCES prompt_versions(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_logs_session ON logs (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_logs_event ON logs (event, created_at DESC);

COMMENT ON TABLE logs IS 'System logs for debugging, latency tracking, and audit';

-- ============================================
-- 7. Usage — Token and cost tracking
-- ============================================
CREATE TABLE IF NOT EXISTS usage (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id     UUID REFERENCES sessions(id) ON DELETE SET NULL,
  simulation_id  UUID REFERENCES simulations(id) ON DELETE SET NULL,
  model          TEXT NOT NULL,
  input_tokens   INTEGER NOT NULL DEFAULT 0,
  output_tokens  INTEGER NOT NULL DEFAULT 0,
  total_tokens   INTEGER NOT NULL DEFAULT 0,
  cost           FLOAT NOT NULL DEFAULT 0.0,             -- Estimated cost in USD
  endpoint       TEXT,                                    -- Which API route triggered this
  created_at     TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_usage_session ON usage (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_model ON usage (model);

COMMENT ON TABLE usage IS 'LLM token consumption and cost tracking per request';

-- ============================================
-- 8. Evaluations — Quality scoring
-- ============================================
CREATE TABLE IF NOT EXISTS evaluations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  simulation_id     UUID REFERENCES simulations(id) ON DELETE CASCADE NOT NULL,
  persona_id        UUID REFERENCES personas(id) ON DELETE SET NULL,
  consistency_score FLOAT,                               -- 0.0-1.0: stayed in character?
  realism_score     FLOAT,                               -- 0.0-1.0: realistic responses?
  usefulness_score  FLOAT,                               -- 0.0-1.0: actionable insights?
  overall_score     FLOAT,                               -- Weighted average
  notes             TEXT,                                  -- Auto-generated or manual notes
  evaluated_by      TEXT DEFAULT 'auto',                  -- 'auto' or 'manual'
  created_at        TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_evaluations_simulation ON evaluations (simulation_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_persona ON evaluations (persona_id);

COMMENT ON TABLE evaluations IS 'Quality scores for simulation realism and persona consistency';

-- ============================================
-- RLS for new tables
-- ============================================

ALTER TABLE users              ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulations        ENABLE ROW LEVEL SECURITY;
ALTER TABLE insights           ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_versions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs               ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage              ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations        ENABLE ROW LEVEL SECURITY;

-- Service role full access policies
CREATE POLICY "Service role full access on users"
  ON users FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on simulations"
  ON simulations FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on insights"
  ON insights FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on agent_interactions"
  ON agent_interactions FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on prompt_versions"
  ON prompt_versions FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on logs"
  ON logs FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on usage"
  ON usage FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on evaluations"
  ON evaluations FOR ALL USING (true) WITH CHECK (true);

-- ============================================
-- Done! All extended tables are ready.
-- ============================================
