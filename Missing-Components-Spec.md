# 🧩 Synthetic Arena — Missing Components (Engineering Spec)

> Implementation reference for the 9 production-readiness components  
> added to the Multi-Agent UX Simulator.

---

## 🎯 Purpose

Defines the **missing but critical components** required to make the multi-agent UX simulator production-ready. Each section covers schema, APIs, and implementation details.

---

## Implementation Status

| # | Component | Status | Files |
|---|---|---|---|
| 1 | Simulations (State & Config) | ✅ Implemented | `database-extended.ts`, `002_extended_schema.sql` |
| 2 | Insights (Persistent Outputs) | ✅ Implemented | `database-extended.ts`, `insights/route.ts` |
| 3 | Agent Interactions | ✅ Implemented | `database-extended.ts`, `002_extended_schema.sql` |
| 4 | Prompt Versioning | ✅ Implemented | `database-extended.ts`, `002_extended_schema.sql` |
| 5 | Logging & Observability | ✅ Implemented | `observability.ts`, `database-extended.ts` |
| 6 | Usage & Cost Tracking | ✅ Implemented | `observability.ts`, `database-extended.ts` |
| 7 | Users (Basic) | ✅ Implemented | `database-extended.ts`, `002_extended_schema.sql` |
| 8 | Context Builder | ✅ Implemented | `contextBuilder.ts` |
| 9 | Evaluation System | ✅ Implemented | `database-extended.ts`, `002_extended_schema.sql` |

---

## 1) 🧪 Simulations (State & Config)

### Why

Track each run (mode, status, config), enable replay, debugging, and comparisons.

### Schema

```sql
CREATE TABLE simulations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  mode       TEXT CHECK (mode IN ('solo', 'group', 'scenario')),
  status     TEXT CHECK (status IN ('active', 'completed', 'failed')),
  config     JSONB DEFAULT '{}',    -- { agentCount, temperature, maxTurns, model }
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at   TIMESTAMPTZ
);
```

### API Functions

| Function | Signature | Description |
|---|---|---|
| `createSimulationRecord` | `(sessionId, mode, config) → SimulationRow` | Creates a new simulation run |
| `completeSimulation` | `(simulationId, status?) → SimulationRow` | Marks simulation as completed/failed |
| `getSimulation` | `(simulationId) → SimulationRow` | Fetches a single simulation |
| `getSimulationsBySession` | `(sessionId) → SimulationRow[]` | Lists all simulations for a session |

### Implementation

**File:** [`src/app/lib/database-extended.ts`](src/app/lib/database-extended.ts)

```typescript
interface SimulationConfig {
  agentCount: number;
  temperature: number;
  maxTurns: number;
  model: string;
}

// Create a simulation
const sim = await createSimulationRecord(sessionId, 'solo', {
  agentCount: 3,
  temperature: 0.7,
  maxTurns: 20,
  model: 'openai/gpt-4o-mini',
});

// Mark completed
await completeSimulation(sim.id, 'completed');
```

---

## 2) 📊 Insights (Persistent Outputs)

### Why

Users revisit and compare results; enables reporting and iteration.

### Schema

```sql
CREATE TABLE insights (
  id               UUID PRIMARY KEY,
  session_id       UUID REFERENCES sessions(id),
  simulation_id    UUID REFERENCES simulations(id),
  summary          TEXT,
  pain_points      JSONB DEFAULT '[]',
  feature_requests JSONB DEFAULT '[]',
  sentiment        JSONB DEFAULT '{}',
  key_objections   JSONB DEFAULT '[]',
  confidence       JSONB DEFAULT '{}',    -- { overall: 0.72 }
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
```

### API Functions

| Function | Signature |
|---|---|
| `saveInsight` | `(sessionId, simulationId, insightData) → InsightRow` |
| `getInsightsBySession` | `(sessionId) → InsightRow[]` |

### Wiring

The `/api/insights` route now automatically persists insights:

```typescript
// In insights/route.ts — fire-and-forget persistence
saveInsight(sessionId, null, {
  painPoints: insights.painPoints,
  featureRequests: insights.featureRequests,
  sentimentSummary: insights.sentimentSummary,
  keyObjections: insights.keyObjections,
  overallConfidence: insights.overallConfidence,
}).catch(console.error);
```

---

## 3) 🔗 Agent Interactions

### Why

Capture influence/disagreement to power richer visualizations and summaries.

### Schema

```sql
CREATE TABLE agent_interactions (
  id               UUID PRIMARY KEY,
  session_id       UUID,
  simulation_id    UUID,
  from_persona_id  UUID REFERENCES personas(id),
  to_persona_id    UUID REFERENCES personas(id),
  interaction_type TEXT CHECK (interaction_type IN
                     ('agree', 'disagree', 'influence', 'challenge', 'support')),
  weight           FLOAT DEFAULT 1.0,
  context          TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);
```

### API Functions

| Function | Signature |
|---|---|
| `logInteraction` | `(sessionId, simulationId, fromId, toId, type, weight?, context?) → row` |
| `logInteractionsBatch` | `(interactions[]) → rows[]` |
| `getInteractionsBySimulation` | `(simulationId) → rows[]` |

### Notes

- Can be inferred post-hoc from focus group messages by analyzing agreement/disagreement patterns (NLP)
- `weight` ranges from 0-2 (0 = weak, 1 = normal, 2 = strong interaction)

---

## 4) 🧾 Prompt Versioning (CRITICAL)

### Why

Track changes, debug regressions, and compare outputs across versions.

### Schema

```sql
CREATE TABLE prompt_versions (
  id         UUID PRIMARY KEY,
  type       TEXT CHECK (type IN
               ('persona_generation', 'chat', 'focus_group', 'insight', 'memory_extractor')),
  content    TEXT NOT NULL,
  version    INTEGER NOT NULL DEFAULT 1,
  is_active  BOOLEAN DEFAULT TRUE,
  metadata   JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Only one active prompt per type
CREATE UNIQUE INDEX idx_prompt_versions_active
  ON prompt_versions (type) WHERE is_active = TRUE;
```

### API Functions

| Function | Signature |
|---|---|
| `createPromptVersion` | `(type, content, metadata?) → PromptVersionRow` |
| `getActivePrompt` | `(type) → PromptVersionRow \| null` |
| `getPromptVersions` | `(type) → PromptVersionRow[]` |

### Workflow

```typescript
// Create a new version (auto-deactivates the previous one)
await createPromptVersion('chat', 'Updated system prompt...', {
  author: 'engineer',
  changeNotes: 'Added stronger disagreement enforcement',
});

// Fetch the active prompt
const activePrompt = await getActivePrompt('chat');
```

### Notes

- Attach `prompt_version_id` to logs for traceability
- The unique index ensures exactly one active prompt per type

---

## 5) 🔍 Logging & Observability

### Why

Debug failures, measure latency, audit behavior.

### Schema

```sql
CREATE TABLE logs (
  id                UUID PRIMARY KEY,
  session_id        UUID,
  simulation_id     UUID,
  event             TEXT CHECK (event IN
                      ('llm_request', 'llm_response', 'error', 'moderation_flag',
                       'memory_extraction', 'insight_generation', 'evaluation')),
  payload           JSONB DEFAULT '{}',
  latency_ms        INTEGER,
  prompt_version_id UUID REFERENCES prompt_versions(id),
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
```

### Implementation

**File:** [`src/app/lib/observability.ts`](src/app/lib/observability.ts)

The observability module provides a `startLLMTracking()` function that wraps LLM calls:

```typescript
// Start tracking before the fetch
const tracker = startLLMTracking('chat', {
  sessionId,
  model: OPENROUTER_MODEL,
});

// Make the LLM call
const response = await fetch(OPENROUTER_URL, { ... });
const data = await response.json();

// Complete tracking (logs response + records usage)
tracker.complete(data);

// Or on error:
tracker.error('LLM error: 502');
```

### Helper functions

| Function | When to use |
|---|---|
| `startLLMTracking(endpoint, opts)` | Before every LLM fetch |
| `logModerationFlag(input, reason)` | When input is flagged |
| `logMemoryExtraction(personaId, ...)` | After memory extraction |
| `logInsightGeneration(sessionId, ...)` | After insight generation |
| `logEvaluation(simulationId, ...)` | After quality scoring |
| `logError(endpoint, error)` | On any error |

### Wired into routes

| Route | Tracking |
|---|---|
| `/api/generate-personas` | ✅ Request + response + usage |
| `/api/chat` | ✅ Request + response + usage |
| `/api/focus-group` | ✅ Request only (per-persona tracking is possible) |
| `/api/insights` | ✅ Request + response + usage + insight persistence |

---

## 6) 💰 Usage & Cost Tracking

### Why

Control spend; attribute cost per session/simulation.

### Schema

```sql
CREATE TABLE usage (
  id             UUID PRIMARY KEY,
  session_id     UUID,
  simulation_id  UUID,
  model          TEXT NOT NULL,
  input_tokens   INTEGER DEFAULT 0,
  output_tokens  INTEGER DEFAULT 0,
  total_tokens   INTEGER DEFAULT 0,
  cost           FLOAT DEFAULT 0.0,
  endpoint       TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
```

### API Functions

| Function | Signature |
|---|---|
| `recordUsage` | `(model, inputTokens, outputTokens, cost, opts?) → UsageRow` |
| `getUsageBySession` | `(sessionId) → UsageRow[]` |
| `getUsageSummary` | `(sessionId) → { totalTokens, totalCost, requestCount }` |

### Cost Estimation

Built-in per-model cost table (USD per 1M tokens):

| Model | Input | Output |
|---|---|---|
| `meta-llama/llama-3.1-8b-instruct:free` | $0.00 | $0.00 |
| `openai/gpt-4o-mini` | $0.15 | $0.60 |
| `openai/gpt-4o` | $2.50 | $10.00 |
| `google/gemini-2.0-flash-001` | $0.10 | $0.40 |
| `anthropic/claude-3.5-sonnet` | $3.00 | $15.00 |

### Notes

- Populated automatically from OpenRouter response metadata (`usage.prompt_tokens`, `usage.completion_tokens`)
- Cost is always an estimate — check OpenRouter dashboard for exact figures

---

## 7) 👤 Users (Basic)

### Why

Ownership, saved sessions, quotas.

### Schema

```sql
CREATE TABLE users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email      TEXT UNIQUE,
  name       TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Added to sessions table:
ALTER TABLE sessions ADD COLUMN user_id UUID REFERENCES users(id);
```

### API Functions

| Function | Signature |
|---|---|
| `createUser` | `(email?, name?) → UserRow` |
| `getUserByEmail` | `(email) → UserRow \| null` |

### Notes

- `user_id` on sessions is nullable for backwards compatibility
- Authentication integration (Supabase Auth, NextAuth, etc.) can be layered on top

---

## 8) 🧠 Context Builder (Core Module)

### Why

Deterministically compose prompts from persona + memory + history.

### Implementation

**File:** [`src/app/lib/contextBuilder.ts`](src/app/lib/contextBuilder.ts)

### Functions

| Function | Use Case |
|---|---|
| `buildChatContext` | Solo interview prompt (persona + memory + history + guardrails) |
| `buildFocusGroupContext` | Group discussion prompt (persona + participants + prior responses) |
| `buildInsightContext` | Insights prompt (conversation summary + safety rules) |
| `buildRawContext` | Debug output (full text dump for logging) |

### Architecture

```
buildChatContext()
  ├── getPersonaGuardrails()     ← from moderation.ts
  ├── Persona identity block     ← name, age, archetype, traits
  ├── formatMemoryBlock()        ← likes, dislikes, behavior
  ├── Product context            ← feature idea
  └── Behavioral instructions    ← stay in character rules
```

### Configuration

```typescript
interface ContextConfig {
  maxRecentMessages: number;     // Default: 10
  maxMemoryPerCategory: number;  // Default: 5
  includeGuardrails: boolean;    // Default: true
}
```

### Rules

- Limit recent messages to 5–10 (prevents token overflow)
- Include only high-signal memory (deduplicated, limited per category)
- Always inject persona FIRST (identity priming)
- System rules (guardrails) are immutable and cannot be overridden

---

## 9) 🧪 Evaluation System (Quality Scoring)

### Why

Measure realism and consistency; enable continuous improvement.

### Schema

```sql
CREATE TABLE evaluations (
  id                UUID PRIMARY KEY,
  simulation_id     UUID REFERENCES simulations(id) ON DELETE CASCADE,
  persona_id        UUID REFERENCES personas(id),
  consistency_score FLOAT,    -- 0.0-1.0
  realism_score     FLOAT,    -- 0.0-1.0
  usefulness_score  FLOAT,    -- 0.0-1.0
  overall_score     FLOAT,    -- Weighted average
  notes             TEXT,
  evaluated_by      TEXT DEFAULT 'auto',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
```

### API Functions

| Function | Signature |
|---|---|
| `saveEvaluation` | `(simulationId, scores) → EvaluationRow` |
| `getEvaluationsBySimulation` | `(simulationId) → EvaluationRow[]` |

### Scoring Formula

```
overall_score = (consistency × 0.35) + (realism × 0.35) + (usefulness × 0.30)
```

### Notes

- Can be auto-scored by a model or manually entered
- `evaluated_by` distinguishes auto vs. manual evaluations
- Store alongside insights for quality comparison

---

## 🔄 End-to-End Flow (with new components)

```
1.  Create user          → INSERT users
2.  Create session       → INSERT sessions (with user_id)
3.  Start simulation     → INSERT simulations (mode, config)
4.  Generate personas    → INSERT personas + LOG usage
5.  Loop chat:
    a. Build context     → contextBuilder.buildChatContext()
    b. Send to LLM       → LOG llm_request
    c. Receive response   → LOG llm_response + LOG usage
    d. Store message      → INSERT messages
    e. Extract memory     → INSERT memory + LOG memory_extraction
6.  Optionally:
    a. Log interactions   → INSERT agent_interactions
7.  Generate insights    → INSERT insights + LOG insight_generation
8.  Run evaluations      → INSERT evaluations + LOG evaluation
9.  Mark complete        → UPDATE simulations (status='completed')
```

---

## 📁 New File Reference

| File | Purpose |
|---|---|
| `supabase/migrations/002_extended_schema.sql` | SQL for 8 new tables + RLS |
| `src/app/lib/database-extended.ts` | CRUD operations for all new tables |
| `src/app/lib/contextBuilder.ts` | Deterministic prompt composition |
| `src/app/lib/observability.ts` | LLM tracking, logging, cost estimation |

### Updated Files

| File | Changes |
|---|---|
| `api/generate-personas/route.ts` | + Observability tracking + simulation creation |
| `api/chat/route.ts` | + Observability tracking |
| `api/insights/route.ts` | + Observability + insight persistence + accepts sessionId |

---

## 🧭 Architecture Notes

- **Build incrementally:** simulations → insights → context builder → logging/usage → prompts → evaluation
- **Keep prompts and memory small and high-signal** — context builder enforces limits
- **Prefer server-side orchestration** — all DB access is via service-role key in API routes
- **Fire-and-forget writes** — DB persistence never blocks the API response stream
- **Graceful degradation** — every DB function checks `isSupabaseConfigured()` first
