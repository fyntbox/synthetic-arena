# 🧠 Multi-Agent UX Simulator — Implementation Plan

## Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Graph UI**: React Flow
- **AI**: OpenRouter API (LLM)
- **State**: React Context + hooks

## MVP Scope
- 3 AI-generated personas per simulation
- Solo Interview chat mode
- Basic Insight Engine
- Node-based persona graph

## Phase 1: Project Setup
- [x] Initialize Next.js + Tailwind CSS
- [x] Configure folder structure
- [x] Create `.env` with required variables

## Phase 2: Core Features
- [x] Feature Input form (product idea + optional fields)
- [x] Persona Generator (AI-powered via OpenRouter)
- [x] Node-Based UI (React Flow graph)
- [x] Solo Interview Chat
- [x] Focus Group Discussion
- [x] Insight Engine
- [ ] Design Principles (Phase 2 Strategy Evolution)
- [ ] Design Priorities (Phase 2 Strategy Evolution)

## Phase 3: Polish
- [x] Animations & transitions
- [x] Responsive design
- [x] Error handling
- [x] Loading states

## Folder Structure
```
/app
  /api
    /generate-personas
    /chat
    /insights
    /focus-group
  /components
    /ui (shared UI components)
  /features
    /persona (persona cards, generator)
    /simulation (graph view, controls)
    /chat (chat panel, messages)
    /insights (insight cards, summary)
  /lib (API helpers, constants)
  /hooks (custom React hooks)
```

## Environment Variables
```
OPENROUTER_API_KEY=       # OpenRouter API key for LLM access
NEXT_PUBLIC_APP_URL=      # App URL (default: http://localhost:3000)
```
