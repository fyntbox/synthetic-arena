# 🏗️ Engineering Execution Reference

> Internal technical reference for the **Synthetic Arena** — Multi-Agent UX Simulator.  
> Covers key modules, prompt design, data flow, state management, and API contracts.

---

## 📦 Key Modules

### 1. Persona Generator

Transforms a raw feature description into structured, diverse AI personas.

| Property | Detail |
|---|---|
| **Input** | Feature/product description (string) + optional context (audience, platform, pricing) |
| **Output** | JSON array of `Persona` objects |
| **Location** | `src/app/api/generate-personas/route.ts` |

```
FeatureInput ──▶ LLM Prompt ──▶ OpenRouter API ──▶ Parse JSON ──▶ Persona[]
```

Each persona contains:

```json
{
  "id": "uuid",
  "name": "Full Name",
  "age": 28,
  "avatar": "👩‍💻",
  "archetype": "Early Adopter",
  "goals": ["..."],
  "frustrations": ["..."],
  "techComfort": 8,
  "behavioralBiases": ["Status quo bias"],
  "background": "Short bio",
  "personality": "Communication style description"
}
```

**Fallback Handling:** If LLM output fails to parse, the system returns 3 hardcoded fallback personas to prevent UI breakage.

---

### 2. Chat Engine

Handles 1:1 solo interview conversations between the user and a single persona.

| Property | Detail |
|---|---|
| **Prompt Injection Prevention** | System prompt is isolated; user messages are passed as conversation history only |
| **Persona Consistency** | Full persona context (goals, biases, background, personality) is injected into the system prompt on **every turn** |
| **Location** | `src/app/api/chat/route.ts` |

Key design decisions:
- **System prompt reinjects persona identity** every request (stateless API)
- **Conversation history** is passed in full so the LLM maintains continuity
- **Temperature 0.7** balances creativity with persona consistency
- **Max 500 tokens** per response to keep answers conversational

---

### 3. Simulation Engine (Focus Group)

Orchestrates multi-agent discussions where personas respond to a topic and react to each other.

| Property | Detail |
|---|---|
| **Orchestration** | Sequential — each persona sees what previous personas said |
| **Inter-agent Awareness** | Messages from earlier personas are formatted as `[Name said]: content` |
| **Location** | `src/app/api/focus-group/route.ts` |

```
User Topic
  ├──▶ Persona A responds (sees topic only)
  ├──▶ Persona B responds (sees topic + A's response)
  └──▶ Persona C responds (sees topic + A's + B's responses)
```

**Fault Tolerance:** If one persona's LLM call fails, the engine skips that persona and continues with the remaining participants.

---

### 4. Insight Engine

Analyzes all conversation data and produces structured UX research outputs.

| Property | Detail |
|---|---|
| **Input** | All chat histories + focus group transcripts |
| **Output** | Structured `InsightData` JSON |
| **Location** | `src/app/api/insights/route.ts` |

Output structure:

| Section | Contents |
|---|---|
| **Pain Points** | Title, description, confidence %, severity, source persona |
| **Feature Requests** | Title, description, confidence %, severity, source persona |
| **Sentiment Summary** | Positive/Neutral/Negative percentages + highlight quotes |
| **Key Objections** | Title, description, confidence %, severity, source persona |
| **Overall Confidence** | 0–100% score based on data volume |

**Temperature 0.4** is used for analytical consistency (lower than chat/generation).

---

## 🧠 Prompt Design

### Persona Generation Prompt

The generation prompt instructs the LLM to create **3 diverse personas** with explicit requirements:

```
Requirements enforced in prompt:
├── Diverse age range (20s, 30s, 40s+)
├── Diverse gender
├── Varied tech comfort (1–10 scale)
├── At least one skeptic + one enthusiast
├── Realistic frustrations specific to the product
├── Behavioral biases that influence evaluation
├── Background: 1–2 sentences (profession + lifestyle)
└── Personality: communication style + decision-making
```

**Temperature 0.8** — higher for persona diversity.

### Chat Prompt (Solo Interview)

Every chat turn reinforces the full persona context in the system prompt:

```
System Prompt Structure:
├── Identity: "You are {name}, a {age}-year-old {archetype}"
├── Background: full bio
├── Personality: communication style
├── Tech Comfort: X/10
├── Goals: bulleted list
├── Frustrations: bulleted list
├── Behavioral Biases: listed (with instruction to apply subtly)
├── Product Context: the feature being discussed
└── Rules:
    ├── Stay in character
    ├── Don't mention being AI
    ├── 2–4 paragraphs max
    ├── Let biases influence naturally
    └── Reference background when relevant
```

### Focus Group Prompt

Extends the chat prompt with group discussion context:

```
Additional Focus Group Instructions:
├── Other participants listed by name + archetype
├── Previous responses formatted as "[Name said]: ..."
├── May agree, disagree, or build on others' points
├── Reference specific things others said
└── Keep response to 1–2 paragraphs
```

---

## 🔄 Data Flow

```
┌─────────────────────────────────────────────────────┐
│                    USER FLOW                         │
├─────────────────────────────────────────────────────┤
│                                                      │
│  1. User Input                                       │
│     └── Feature idea + optional context              │
│                                                      │
│  2. Persona Generation                               │
│     └── POST /api/generate-personas                  │
│     └── LLM generates 3 diverse personas             │
│     └── DB: INSERT sessions + INSERT personas        │
│     └── LOG: usage tracking (tokens + cost)          │
│                                                      │
│  3. Store Personas                                   │
│     └── Saved in SimulationContext (React state)     │
│     └── Simulation object created with sessionId     │
│                                                      │
│  4. Chat Interaction                                 │
│     ├── Solo: POST /api/chat (per persona)           │
│     │   └── DB: INSERT messages (user + assistant)   │
│     │   └── DB: INSERT memory (extracted from response)│
│     │   └── LOG: usage tracking                      │
│     └── Group: POST /api/focus-group (all personas)  │
│         └── DB: INSERT messages (focus_group type)   │
│                                                      │
│  5. Context Building                                 │
│     └── contextBuilder.ts composes system prompt     │
│     └── Persona + Memory + History + Guardrails      │
│                                                      │
│  6. Generate Insights                                │
│     └── POST /api/insights                           │
│     └── All conversations compiled + analyzed        │
│     └── DB: INSERT insights (persistent)             │
│     └── LOG: usage tracking + insight event          │
│                                                      │
└─────────────────────────────────────────────────────┘
```

### State Lifecycle Diagram

```
[No Simulation] ──create──▶ [Generating] ──success──▶ [Ready]
                                │                        │
                                ▼                        ▼
                            [Error]              [Chatting / Focus Group]
                                                         │
                                                         ▼
                                                   [Insights Generated]
                                                         │
                                                         ▼
                                                     [Complete]
```

---

## ⚙️ State Management

**Architecture:** React Context + `useReducer` (lightweight, no external dependency)

> Located in `src/app/hooks/useSimulation.tsx`

### Store Shape

```typescript
interface AppState {
  currentSimulation: Simulation | null;  // Active simulation with all data
  selectedPersonaId: string | null;      // Currently selected persona
  mode: SimulationMode;                  // 'graph' | 'solo-chat' | 'focus-group' | 'insights'
  isLoading: boolean;                    // Global loading state
  error: string | null;                  // Current error message
}
```

### Simulation Object (in-memory store)

```typescript
interface Simulation {
  id: string;
  featureInput: FeatureInput;
  personas: Persona[];                           // Generated personas (3)
  chatHistories: Record<string, ChatMessage[]>;  // personaId → messages
  focusGroupHistory: ChatMessage[];              // Group discussion messages
  insights: InsightData | null;                  // Generated insights
  createdAt: string;
  status: 'generating' | 'ready' | 'chatting' | 'complete';
}
```

### Actions (Reducer Dispatch)

| Action | Effect |
|---|---|
| `SET_LOADING` | Toggle loading state |
| `SET_ERROR` | Set/clear error message |
| `SET_SIMULATION` | Store generated simulation |
| `SET_MODE` | Switch view mode |
| `SELECT_PERSONA` | Select/deselect persona |
| `ADD_CHAT_MESSAGE` | Append message to persona's chat history |
| `ADD_FOCUS_GROUP_MESSAGES` | Append messages to focus group history |
| `SET_INSIGHTS` | Store generated insights |
| `SET_SIMULATION_STATUS` | Update simulation status |
| `RESET` | Clear all state (new simulation) |

### Exposed Context Methods

```typescript
createSimulation(featureInput)   // Generate personas + create simulation
selectPersona(personaId | null)  // Select/deselect persona node
setMode(mode)                    // Switch between graph/chat/focus/insights
sendMessage(personaId, content)  // Send chat message to persona
runFocusGroup(topic)             // Start focus group discussion
requestInsights()                // Generate insights from conversations
resetSimulation()                // Clear everything, return to input form
getPersonaById(id)               // Lookup helper
```

---

## 🧪 API Contracts

### `POST /api/generate-personas`

Generates AI personas based on the feature/product idea.

**Request:**
```json
{
  "idea": "A mobile app that helps freelancers track time and generate invoices",
  "targetAudience": "Freelancers",    // optional
  "platform": "Mobile",               // optional
  "pricing": "$9/mo"                  // optional
}
```

**Response (200):**
```json
{
  "personas": [
    {
      "id": "uuid-1",
      "name": "Alex Chen",
      "age": 28,
      "avatar": "👩‍💻",
      "archetype": "Early Adopter",
      "goals": ["Find cutting-edge solutions", "Optimize workflow"],
      "frustrations": ["Existing tools are too slow"],
      "techComfort": 9,
      "behavioralBiases": ["Novelty bias", "Optimism bias"],
      "background": "Software engineer at a startup...",
      "personality": "Enthusiastic, quick to try new things..."
    }
    // ... 2 more personas
  ]
}
```

**Error Responses:**
| Code | Reason |
|---|---|
| `400` | Missing `idea` field |
| `500` | API key not configured |
| `502` | LLM API failure |

---

### `POST /api/chat`

Sends a message to a specific persona and returns their in-character response.

**Request:**
```json
{
  "persona": { /* full Persona object */ },
  "messages": [
    { "role": "user", "content": "What's your first impression?" },
    { "role": "assistant", "content": "Well, as someone who..." }
  ],
  "featureIdea": "A mobile app that helps freelancers..."
}
```

**Response (200):**
```json
{
  "response": "That's an interesting question. As a freelancer myself, I've been looking for..."
}
```

**Error Responses:**
| Code | Reason |
|---|---|
| `400` | Missing required fields |
| `500` | API key not configured |
| `502` | LLM API failure |

---

### `POST /api/focus-group`

Runs a multi-agent focus group discussion. All personas respond sequentially, each seeing previous responses.

**Request:**
```json
{
  "personas": [ /* array of Persona objects */ ],
  "topic": "What are your initial reactions to this product?",
  "featureIdea": "A mobile app that helps freelancers...",
  "previousMessages": [
    { "role": "user", "content": "Previous topic...", "personaName": null },
    { "role": "assistant", "content": "I think...", "personaName": "Alex Chen" }
  ]
}
```

**Response (200):**
```json
{
  "messages": [
    {
      "id": "uuid",
      "role": "assistant",
      "content": "As someone who values reliability...",
      "personaId": "persona-uuid-1",
      "personaName": "Alex Chen",
      "timestamp": "2026-04-22T18:00:00.000Z"
    }
    // ... one message per persona
  ]
}
```

---

### `POST /api/insights`

Analyzes all conversation data and returns structured UX insights.

**Request:**
```json
{
  "personas": [ /* array of Persona objects */ ],
  "chatHistories": {
    "persona-id-1": [ /* ChatMessage[] */ ],
    "persona-id-2": [ /* ChatMessage[] */ ]
  },
  "focusGroupHistory": [ /* ChatMessage[] */ ],
  "featureIdea": "A mobile app that helps freelancers..."
}
```

**Response (200):**
```json
{
  "insights": {
    "painPoints": [
      {
        "title": "Invoice complexity",
        "description": "Users find current invoicing workflows overly complex...",
        "confidence": 75,
        "source": "Maria Garcia, James Wright",
        "severity": "high"
      }
    ],
    "featureRequests": [
      {
        "title": "Auto-categorize time entries",
        "description": "Users want automatic project categorization...",
        "confidence": 60,
        "source": "Alex Chen",
        "severity": "medium"
      }
    ],
    "sentimentSummary": {
      "positive": 45,
      "neutral": 30,
      "negative": 25,
      "highlights": [
        "Strong interest in automation features",
        "Concerns about learning curve"
      ]
    },
    "keyObjections": [
      {
        "title": "Price sensitivity",
        "description": "Budget-conscious users question the $9/mo price point...",
        "confidence": 70,
        "source": "Maria Garcia",
        "severity": "high"
      }
    ],
    "overallConfidence": 65,
    "generatedAt": "2026-04-22T18:30:00.000Z"
  }
}
```

**Error Responses:**
| Code | Reason |
|---|---|
| `400` | Missing fields or insufficient conversation data |
| `500` | API key not configured |
| `502` | LLM API failure |

---

## 📎 Quick Reference

| Module | File | LLM Temp | Max Tokens |
|---|---|---|---|
| Persona Generator | `api/generate-personas/route.ts` | 0.8 | 2000 |
| Chat Engine | `api/chat/route.ts` | 0.7 | 500 |
| Focus Group | `api/focus-group/route.ts` | 0.75 | 400 |
| Insight Engine | `api/insights/route.ts` | 0.4 | 2000 |
| Memory Extractor | `lib/memory.ts` | 0.2 | 300 |

---

## 🧩 New Core Modules

### 5. Context Builder

Deterministic prompt composition from multiple data sources.

| Property | Detail |
|---|---|
| **Location** | `src/app/lib/contextBuilder.ts` |
| **Purpose** | Single point of prompt construction for all LLM calls |

Functions:
- `buildChatContext()` — Solo interview (persona + memory + history + guardrails)
- `buildFocusGroupContext()` — Group discussion (persona + participants + prior responses)
- `buildInsightContext()` — Insights (conversation summary + safety rules)
- `buildRawContext()` — Debug output (full text dump for logging)

### 6. Observability Module

LLM call tracking, logging, and cost estimation.

| Property | Detail |
|---|---|
| **Location** | `src/app/lib/observability.ts` |
| **Purpose** | Track latency, tokens, cost, and errors for all LLM calls |

Functions:
- `startLLMTracking(endpoint, opts)` — Wraps LLM calls with timing + usage recording
- `logModerationFlag()` — Logs when input is flagged
- `logMemoryExtraction()` — Logs memory extraction events
- `logInsightGeneration()` — Logs insight generation events
- `logError()` — Logs generic errors

### 7. Database Layer

Persistence for all platform data.

| Module | Tables |
|---|---|
| `database.ts` | sessions, personas, messages, memory |
| `database-extended.ts` | users, simulations, insights, interactions, prompts, logs, usage, evaluations |

See [Database-Memory-System.md](Database-Memory-System.md) and [Missing-Components-Spec.md](Missing-Components-Spec.md) for full details.
