# 🧠 Synthetic Arena — Multi-Agent UX Simulator

## Build Summary

The complete Multi-Agent UX Simulator has been built and verified. Here's what was delivered:

![Landing Page](C:\Users\Vigne\.gemini\antigravity\brain\175f02dc-c174-467d-a2f2-6f8ce7eb7ef8\.system_generated\click_feedback\click_feedback_1776882115944.png)

---

## ✅ Features Implemented

### 1. Feature Input Form
- Text input for product/feature idea
- Expandable Advanced Options (Target Audience, Platform, Pricing)
- Animated gradient submit button with shimmer effect

### 2. AI Persona Generator (3 personas per simulation)
Each persona includes: Name, Age, Archetype, Goals, Frustrations, Tech Comfort (1-10), Behavioral Biases, Background, Personality

### 3. Node-Based Graph UI (React Flow)
- Radial layout with personas orbiting the central feature node
- Click node → opens persona detail panel
- Cross-connections showing persona relationships
- Animated edges on selection, draggable nodes

### 4. Solo Interview Mode
- 1:1 chat with any persona
- Suggested interview questions for empty state
- Persona sidebar for quick switching
- Message history with timestamps

### 5. Focus Group Mode
- Multi-agent discussion with all personas
- Each persona reacts to what others said
- Color-coded messages per persona
- Moderator-style topic input

### 6. Insight Engine
- Pain Points with severity indicators
- Feature Requests with confidence scores
- Sentiment Summary (positive/neutral/negative bar)
- Key Objections
- Overall Confidence ring (⚠️ directional, not factual)

---

## 📁 Project Structure

```
synthetic-arena/
├── .env                          # OpenRouter API key + config
├── .env.example                  # Template for env variables
├── src/app/
│   ├── layout.tsx                # Root layout (Inter font, SimulationProvider)
│   ├── page.tsx                  # Home page (input form ↔ simulation view)
│   ├── globals.css               # Dark theme, animations, React Flow overrides
│   ├── api/
│   │   ├── generate-personas/route.ts  # LLM persona generation
│   │   ├── chat/route.ts               # Solo interview chat
│   │   ├── focus-group/route.ts        # Multi-agent discussion
│   │   └── insights/route.ts           # Insight analysis engine
│   ├── components/ui/
│   │   ├── GlassCard.tsx         # Glassmorphism card
│   │   ├── LoadingSpinner.tsx    # Spinner + full-page loader
│   │   └── ErrorBanner.tsx       # Dismissible error notification
│   ├── features/
│   │   ├── persona/
│   │   │   ├── FeatureInputForm.tsx    # Landing form
│   │   │   ├── PersonaNode.tsx         # React Flow custom node
│   │   │   └── PersonaDetailPanel.tsx  # Persona sidebar details
│   │   ├── simulation/
│   │   │   ├── SimulationView.tsx      # Main workspace orchestrator
│   │   │   ├── SimulationGraph.tsx     # React Flow graph
│   │   │   └── SimulationToolbar.tsx   # Mode switcher
│   │   ├── chat/
│   │   │   ├── ChatPanel.tsx           # Solo interview chat
│   │   │   └── FocusGroupPanel.tsx     # Group discussion
│   │   └── insights/
│   │       └── InsightsPanel.tsx       # Insight cards & sentiment
│   ├── hooks/
│   │   └── useSimulation.tsx     # Global state (Context + Reducer)
│   └── lib/
│       ├── types.ts              # All TypeScript interfaces
│       ├── api.ts                # Fetch helpers for API routes
│       └── constants.ts          # Colors, archetypes, configuration
```

---

## 🔧 Setup Instructions

1. **Add your OpenRouter API key** in `.env`:
   ```
   OPENROUTER_API_KEY=sk-or-v1-xxxxx
   ```
   Get a key from [openrouter.ai/keys](https://openrouter.ai/keys)

2. **Start the app**:
   ```bash
   npm run dev
   ```

3. **Open** `http://localhost:3000`

---

## 🔑 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENROUTER_API_KEY` | ✅ Yes | Your OpenRouter API key |
| `NEXT_PUBLIC_APP_URL` | ❌ No | App URL (default: `http://localhost:3000`) |
| `OPENROUTER_MODEL` | ❌ No | LLM model (default: `meta-llama/llama-3.1-8b-instruct:free`) |

> [!TIP]
> The free model (`meta-llama/llama-3.1-8b-instruct:free`) works well for testing. For higher quality personas, try `google/gemini-2.0-flash-001` or `anthropic/claude-3.5-sonnet`.

---

## ⚠️ Constraints (as specified)
- All outputs show **confidence levels** (0-100%)
- Disclaimer displayed: "AI-generated insights are directional, not factual"
- MVP scope: 3 personas, solo chat, basic insights ✅
