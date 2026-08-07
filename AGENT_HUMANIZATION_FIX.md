# 🧠 Agent Response Humanization — Fix Specification

## 🎯 Objective
Ensure agent responses feel like **real human reactions**, not structured AI outputs.

## 🧩 Core Prompt Implementation

### 1. System Prompt Overhaul
The system prompt now explicitly forbids AI-like behavior:
- **No structure:** Headings, bullet points, and numbered lists are strictly prohibited.
- **Reaction vs. Solution:** Agents are instructed to react to the product experience rather than trying to fix or optimize it.
- **Natural Cadence:** Includes instructions for hesitation ("hmm...", "I guess..."), uncertainty, and conversational filler.

### 2. Constraints Applied
- **Length Control:** Forced to 2–6 sentences to avoid "Consultant Wall-of-Text".
- **Language Level:** Restricted to simple, non-technical language unless the persona archetype specifically dictates otherwise.
- **Anti-Structure:** Hard rules against formatting ensure plain-text conversational outputs.

### 3. Implementation Logic
- **Module:** `src/app/lib/contextBuilder.ts`
- **Functions Updated:** `buildSystemPrompt`, `buildFocusGroupSystemPrompt`
- **Integration:** All solo chats and focus group interactions now inject these humanization rules at the highest priority level.

## ✅ Example Transformation

**❌ Robotic Output:**
"Based on the feature description, I have identified three key benefits: 1. Speed, 2. Reliability, 3. Cost-effectiveness. However, I suggest adding a dashboard for better oversight."

**✅ Humanized Output:**
"Hmm, I like the idea, but I’m not sure how this would actually work for me day-to-day. It feels like it might add more complexity unless it’s really simple. I’d probably try it, but only if it doesn’t take too much setup."
