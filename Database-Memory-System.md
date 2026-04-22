# 💾 Database & Memory System — Implementation Guide

> Persistent storage layer for the **Synthetic Arena** platform.  
> Enables session persistence, conversation replay, and long-term persona memory.

---

## 🎯 Goal

Enable persistent agent memory, session storage, and improved persona consistency using a relational database.

---

## 🧱 Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| **Database** | PostgreSQL | Core relational store |
| **Backend** | Supabase | Managed Postgres + Auth + RLS + APIs |
| **Client** | `@supabase/supabase-js` | Server-side DB access from Next.js API routes |
| **Fallback** | In-memory (React state) | Works without DB during local development |

---

## 🔑 Environment Variables

Three Supabase variables are required in `.env`:

```env
# Supabase Project URL
# Found in: Supabase Dashboard → Settings → API → Project URL
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co

# Supabase Anonymous Key (public, safe for client-side)
# Found in: Dashboard → Settings → API → Project API keys → anon public
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...

# Supabase Service Role Key (secret, server-side ONLY)
# Found in: Dashboard → Settings → API → Project API keys → service_role
# ⚠️ NEVER expose this in client-side code — it bypasses RLS
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
```

> **Graceful Degradation:** If Supabase is not configured, the app works fully in-memory. All DB calls check `isSupabaseConfigured()` and return `null` / `[]` when credentials are missing.

---

## 🗂️ Core Tables

### Schema Files

- **[`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)** — Core tables (sessions, personas, messages, memory)
- **[`supabase/migrations/002_extended_schema.sql`](supabase/migrations/002_extended_schema.sql)** — Extended tables (users, simulations, insights, interactions, prompts, logs, usage, evaluations)

Run both in your Supabase SQL Editor in order.

---

### 1. `sessions` — Tracks each simulation run

```sql
CREATE TABLE sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title      TEXT NOT NULL,
  user_input TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

| Column | Type | Description |
|---|---|---|
| `id` | UUID | Server-generated unique session ID |
| `title` | TEXT | Auto-generated from feature idea (max 80 chars) |
| `user_input` | TEXT | The original product/feature idea |
| `created_at` | TIMESTAMPTZ | Session creation timestamp |

---

### 2. `personas` — Stores generated agent profiles

```sql
CREATE TABLE personas (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID REFERENCES sessions(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  archetype    TEXT NOT NULL,
  age          INTEGER NOT NULL DEFAULT 30,
  avatar       TEXT NOT NULL DEFAULT '🧑',
  traits       JSONB NOT NULL DEFAULT '{}',
  goals        JSONB NOT NULL DEFAULT '[]',
  frustrations JSONB NOT NULL DEFAULT '[]',
  created_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

The `traits` JSONB column stores:
```json
{
  "techComfort": 8,
  "behavioralBiases": ["Status quo bias", "Loss aversion"],
  "background": "Marketing director at a mid-size company...",
  "personality": "Cautious, needs proof before committing..."
}
```

---

### 3. `messages` — Stores conversation history

```sql
CREATE TABLE messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID REFERENCES sessions(id) ON DELETE CASCADE,
  persona_id   UUID REFERENCES personas(id) ON DELETE SET NULL,
  role         TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content      TEXT NOT NULL,
  persona_name TEXT,
  message_type TEXT NOT NULL DEFAULT 'solo' CHECK (message_type IN ('solo', 'focus_group')),
  created_at   TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

| Column | Type | Description |
|---|---|---|
| `persona_id` | UUID (nullable) | NULL for user/moderator messages |
| `persona_name` | TEXT | Denormalized for fast display |
| `message_type` | TEXT | `'solo'` or `'focus_group'` |

---

### 4. `memory` — Long-term extracted persona memory

```sql
CREATE TABLE memory (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  persona_id UUID REFERENCES personas(id) ON DELETE CASCADE,
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  key        TEXT NOT NULL,
  value      JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

Memory categories:

| Key | Example Value |
|---|---|
| `likes` | `{ "items": ["automation features", "simple pricing"] }` |
| `dislikes` | `{ "items": ["complex onboarding", "hidden fees"] }` |
| `behavior` | `{ "items": ["comparison-oriented", "risk-averse"] }` |
| `concerns` | `{ "items": ["data privacy", "vendor lock-in"] }` |
| `preferences` | `{ "items": ["prefers mobile", "wants dark mode"] }` |

---

## 🔄 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                     DATABASE FLOW                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. User creates simulation                                  │
│     └── POST /api/generate-personas                          │
│     └── INSERT into sessions (id, title, user_input)         │
│                                                              │
│  2. Generate personas                                        │
│     └── LLM generates 3 personas                             │
│     └── INSERT into personas (3 rows, linked to session)     │
│                                                              │
│  3. User interacts (solo chat)                               │
│     └── POST /api/chat                                       │
│     └── INSERT user message into messages (type: 'solo')     │
│     └── INSERT assistant response into messages              │
│                                                              │
│  4. After each response → extract memory                     │
│     └── LLM extracts likes/dislikes/behavior                 │
│     └── INSERT into memory (linked to persona + session)     │
│                                                              │
│  5. Focus group discussion                                   │
│     └── POST /api/focus-group                                │
│     └── INSERT moderator topic + all responses               │
│         into messages (type: 'focus_group')                   │
│                                                              │
│  6. Future conversations                                     │
│     └── SELECT from memory WHERE persona_id = $1             │
│     └── Inject into system prompt as context                 │
│     └── Persona stays consistent across turns                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🧠 Memory Extraction Logic

After each persona response, the system calls the LLM to extract structured memory:

**File:** [`src/app/lib/memory.ts`](src/app/lib/memory.ts)

### Extraction Prompt

```
Extract key user preferences, dislikes, behavioral patterns,
concerns, and preferences from this response.

Return JSON with keys: likes, dislikes, behavior, concerns, preferences
```

### Extraction Flow

```
Persona response → extractAndSaveMemory() → LLM extraction → saveMemory()
                         │
                         └── Fire-and-forget (non-blocking)
```

### Memory Injection

Before each chat turn, accumulated memory is formatted and appended to the system prompt:

```typescript
const memoryContext = await formatMemoryContext(persona.id);
// Returns:
// PREVIOUS CONVERSATION MEMORY (use to stay consistent):
// Likes: automation features; simple pricing
// Dislikes: complex onboarding
// Behavior: comparison-oriented; risk-averse
```

---

## ⚙️ Backend Tasks

### Create Persona

```
1. Generate persona JSON via LLM
2. Save session in `sessions` table
3. Save personas in `personas` table
4. Return personas + sessionId to frontend
```

**File:** [`src/app/api/generate-personas/route.ts`](src/app/api/generate-personas/route.ts)

### Store Message

```
1. Save every interaction (user + assistant messages)
2. Tag with message_type ('solo' or 'focus_group')
3. PII-redacted before storage
```

**File:** [`src/app/api/chat/route.ts`](src/app/api/chat/route.ts) + [`src/app/api/focus-group/route.ts`](src/app/api/focus-group/route.ts)

### Fetch Context

```
1. Get last 5–10 messages (getRecentMessages)
2. Get persona data (getPersonasBySession)
3. Get memory entries (getPersonaMemory)
```

**File:** [`src/app/lib/database.ts`](src/app/lib/database.ts)

---

## 🧩 Query Examples

### Get recent messages for context window

```sql
SELECT * FROM messages
WHERE session_id = $1
  AND persona_id = $2
ORDER BY created_at DESC
LIMIT 10;
```

### Get all persona memory

```sql
SELECT * FROM memory
WHERE persona_id = $1
ORDER BY created_at ASC;
```

### Get all focus group messages

```sql
SELECT * FROM messages
WHERE session_id = $1
  AND message_type = 'focus_group'
ORDER BY created_at ASC;
```

### Get all messages for insights analysis

```sql
SELECT * FROM messages
WHERE session_id = $1
ORDER BY created_at ASC;
```

---

## 🚀 Optimization Tips

### Indexes (pre-configured in migration)

| Index | Purpose |
|---|---|
| `idx_sessions_created_at` | Fast session listing by recency |
| `idx_personas_session_id` | Fast persona lookup by session |
| `idx_messages_session_persona` | Fast message context window |
| `idx_messages_session_type` | Fast focus group message retrieval |
| `idx_memory_persona_id` | Fast memory lookup for prompt enrichment |
| `idx_memory_persona_session` | Scoped memory per session |
| `idx_simulations_session_id` | Simulation lookup by session |
| `idx_insights_session_id` | Insight lookup by session |
| `idx_interactions_simulation` | Interaction lookup by simulation |
| `idx_logs_session` | Log lookup by session |
| `idx_usage_session` | Usage lookup by session |
| `idx_evaluations_simulation` | Evaluation lookup by simulation |

### Performance Best Practices

- **Limit message history** — Only fetch last 10 messages for context (prevents token overflow)
- **Store high-signal memory only** — LLM extraction at temperature 0.2 reduces noise
- **Fire-and-forget writes** — DB persistence is non-blocking (doesn't slow responses)
- **Denormalized `persona_name`** — Avoids JOINs for message display

---

## 🔐 Security Considerations

### Row-Level Security (RLS)

All tables have RLS enabled. The default policies allow full access via the service-role key (API routes) and no access via the anon key (client-side).

```sql
ALTER TABLE sessions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE personas          ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages          ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory            ENABLE ROW LEVEL SECURITY;
ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE insights          ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_versions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs              ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage             ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations       ENABLE ROW LEVEL SECURITY;
```

### Data Safety Rules

| ❌ Do NOT Store | ✅ Do Store |
|---|---|
| Email addresses | Behavioral traits |
| Phone numbers | Preferences |
| SSN / Credit cards | Conversation content (PII-redacted) |
| Personal identifiers | Persona profiles |

PII redaction is applied via `redactPII()` in the moderation module before any data reaches the database.

### Client Architecture

```
Browser (client) ──── useSimulation hook ──── API routes (server) ──── Supabase
                     (no direct DB access)    (service-role key)     (RLS enabled)
```

The client **never** accesses the database directly. All DB operations go through server-side API routes using the service-role key.

---

## 📁 File Reference

| File | Responsibility |
|---|---|
| `.env` | Supabase credentials (URL, anon key, service-role key) |
| `supabase/migrations/001_initial_schema.sql` | Core schema: 4 tables (sessions, personas, messages, memory) |
| `supabase/migrations/002_extended_schema.sql` | Extended schema: 8 tables (users, simulations, insights, interactions, prompts, logs, usage, evaluations) |
| `src/app/lib/supabase.ts` | Supabase client initialization (anon + admin singletons) |
| `src/app/lib/database.ts` | CRUD operations for sessions, personas, messages, memory |
| `src/app/lib/database-extended.ts` | CRUD for simulations, insights, interactions, prompts, logs, usage, evaluations |
| `src/app/lib/memory.ts` | LLM-powered memory extraction + context formatting |
| `src/app/lib/contextBuilder.ts` | Deterministic prompt composition (persona + memory + history) |
| `src/app/lib/observability.ts` | LLM call tracking, logging, cost estimation |
| `src/app/lib/api.ts` | Frontend fetch helpers (pass sessionId to all routes) |
| `src/app/hooks/useSimulation.tsx` | Global state (plumbs sessionId through to API calls) |
| `src/app/api/generate-personas/route.ts` | Creates session + saves personas + logs usage |
| `src/app/api/chat/route.ts` | Persists messages + extracts memory + logs usage |
| `src/app/api/focus-group/route.ts` | Persists focus group messages |
| `src/app/api/insights/route.ts` | Generates + persists insights + logs usage |

---

## 🧪 Setup Steps

1. **Create a Supabase project** at [supabase.com](https://supabase.com)
2. **Run migration 001** — Copy contents of `supabase/migrations/001_initial_schema.sql` into Supabase SQL Editor → Run
3. **Run migration 002** — Copy contents of `supabase/migrations/002_extended_schema.sql` into Supabase SQL Editor → Run
4. **Copy credentials** to `.env`:
   - `NEXT_PUBLIC_SUPABASE_URL` — Settings → API → Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Settings → API → anon public
   - `SUPABASE_SERVICE_ROLE_KEY` — Settings → API → service_role
5. **Restart the dev server** — `npm run dev`
6. **Verify** — Generate personas and check your Supabase `sessions` and `personas` tables

> For details on the 8 extended tables, see [Missing-Components-Spec.md](Missing-Components-Spec.md).
