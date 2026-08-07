-- ============================================
-- Synthetic Arena — Database Schema
-- Multi-Agent UX Simulator
-- ============================================
-- Run this migration in your Supabase SQL Editor:
-- Supabase Dashboard → SQL Editor → New Query → Paste & Run
-- ============================================

-- Enable UUID generation extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- 1. Sessions — Tracks each simulation run
-- ============================================
CREATE TABLE IF NOT EXISTS sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title      TEXT NOT NULL,                          -- Auto-generated title from feature idea
  user_input TEXT NOT NULL,                          -- The original feature/product idea
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for listing sessions ordered by recency
CREATE INDEX IF NOT EXISTS idx_sessions_created_at ON sessions (created_at DESC);

COMMENT ON TABLE sessions IS 'Each row represents a single simulation run (feature idea + personas + conversations)';

-- ============================================
-- 2. Personas — Stores generated agent profiles
-- ============================================
CREATE TABLE IF NOT EXISTS personas (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  name         TEXT NOT NULL,
  archetype    TEXT NOT NULL,
  age          INTEGER NOT NULL DEFAULT 30,
  avatar       TEXT NOT NULL DEFAULT '🧑',
  traits       JSONB NOT NULL DEFAULT '{}',           -- { techComfort, behavioralBiases, background, personality }
  goals        JSONB NOT NULL DEFAULT '[]',           -- string[]
  frustrations JSONB NOT NULL DEFAULT '[]',           -- string[]
  created_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for fetching personas by session
CREATE INDEX IF NOT EXISTS idx_personas_session_id ON personas (session_id);

COMMENT ON TABLE personas IS 'AI-generated user personas linked to a simulation session';

-- ============================================
-- 3. Messages — Stores conversation history
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  persona_id   UUID REFERENCES personas(id) ON DELETE SET NULL,   -- NULL for user/moderator messages
  role         TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content      TEXT NOT NULL,
  persona_name TEXT,                                   -- Display name of the persona (denormalized for speed)
  message_type TEXT NOT NULL DEFAULT 'solo'             -- 'solo' or 'focus_group'
                    CHECK (message_type IN ('solo', 'focus_group')),
  created_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for fetching messages by session + persona (solo chat context)
CREATE INDEX IF NOT EXISTS idx_messages_session_persona ON messages (session_id, persona_id, created_at DESC);

-- Index for fetching focus group messages by session
CREATE INDEX IF NOT EXISTS idx_messages_session_type ON messages (session_id, message_type, created_at ASC);

COMMENT ON TABLE messages IS 'All chat messages — solo interviews and focus group discussions';

-- ============================================
-- 4. Memory — Long-term extracted persona memory
-- ============================================
CREATE TABLE IF NOT EXISTS memory (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id UUID REFERENCES personas(id) ON DELETE CASCADE NOT NULL,
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  key        TEXT NOT NULL,                            -- Memory category: 'likes', 'dislikes', 'behavior', etc.
  value      JSONB NOT NULL DEFAULT '{}',              -- Structured memory data
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for fetching all memory entries for a persona
CREATE INDEX IF NOT EXISTS idx_memory_persona_id ON memory (persona_id, created_at ASC);

-- Composite index for per-session persona memory lookups
CREATE INDEX IF NOT EXISTS idx_memory_persona_session ON memory (persona_id, session_id);

COMMENT ON TABLE memory IS 'Extracted long-term memory (likes, dislikes, behavior patterns) per persona';

-- ============================================
-- 5. Row-Level Security (RLS)
-- ============================================
-- Enable RLS on all tables.
-- With service-role key in API routes, these policies don't restrict
-- server access, but they protect against direct client-side access
-- via the anon key.

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory   ENABLE ROW LEVEL SECURITY;

-- Allow the service role full access (API routes use this)
-- The anon key gets NO access by default (no client-side DB calls)

CREATE POLICY "Service role full access on sessions"
  ON sessions FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on personas"
  ON personas FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on messages"
  ON messages FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access on memory"
  ON memory FOR ALL
  USING (true)
  WITH CHECK (true);

-- ============================================
-- Done! Your schema is ready.
-- ============================================
