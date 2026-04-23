/**
 * Core type definitions for the Multi-Agent UX Simulator
 * Contains all shared interfaces used across the application
 */

// ============================================
// Persona Types
// ============================================

/** Represents a single AI-generated persona with demographics, psychology, and behavioral traits */
export interface Persona {
  id: string;
  name: string;
  age: number;
  avatar: string; // Emoji avatar for the persona
  archetype: string; // e.g., "Early Adopter", "Skeptic", "Power User"
  goals: string[];
  frustrations: string[];
  techComfort: number; // 1-10 scale representing tech savviness
  behavioralBiases: string[]; // e.g., "Status quo bias", "Loss aversion"
  background: string; // Short background description
  personality: string; // Personality summary for LLM context
}

// ============================================
// Simulation Types
// ============================================

/** The product/feature idea that the user wants to research */
export interface FeatureInput {
  idea: string; // Main product/feature description
  targetAudience?: string; // Optional: who is the target audience
  platform?: string; // Optional: web, mobile, desktop, etc.
  pricing?: string; // Optional: pricing model or range
}

/** A single simulation session containing personas and conversation history */
export interface Simulation {
  id: string;
  sessionId?: string; // Links to DB session
  featureInput: FeatureInput;
  personas: Persona[];
  chatHistories: Record<string, ChatMessage[]>; // personaId -> messages
  focusGroupHistory: ChatMessage[];
  insights: InsightData | null;
  createdAt: string;
  status: 'generating' | 'ready' | 'chatting' | 'complete';
}

// ============================================
// Chat Types
// ============================================

/** A single message in a chat conversation */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  personaId?: string; // Which persona sent this message (for focus group)
  personaName?: string; // Display name of the persona
  timestamp: string;
}

// ============================================
// Insight Types
// ============================================

/** Structured insights generated from simulation conversations */
export interface InsightData {
  painPoints: InsightItem[];
  featureRequests: InsightItem[];
  sentimentSummary: SentimentSummary;
  keyObjections: InsightItem[];
  overallConfidence: number; // 0-100 confidence score
  generatedAt: string;
}

/** A single insight item with description and confidence */
export interface InsightItem {
  title: string;
  description: string;
  confidence: number; // 0-100 confidence percentage
  source: string; // Which persona(s) contributed to this insight
  severity: 'low' | 'medium' | 'high' | 'critical';
}

/** Sentiment analysis breakdown */
export interface SentimentSummary {
  positive: number; // Percentage
  neutral: number;
  negative: number;
  highlights: string[]; // Key sentiment quotes/observations
}

// ============================================
// UI State Types
// ============================================

/** The current mode of the simulation view */
export type SimulationMode = 'graph' | 'solo-chat' | 'empathy-mapping' | 'personas' | 'focus-group' | 'insights' | 'agent-selection';

/** The dynamic state of a node in the graph based on relevance */
export type NodeState = 'inactive' | 'candidate' | 'active' | 'speaking';

/** Application-level state */
export interface AppState {
  currentSimulation: Simulation | null;
  selectedPersonaId: string | null;
  mode: SimulationMode;
  isLoading: boolean;
  error: string | null;
}
