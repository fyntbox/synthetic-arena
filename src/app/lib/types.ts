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
  role: string; // Professional role/title
  technicalInterests: string[]; // Areas of tech interest
  responsibilities: string[]; // Professional responsibilities
  status?: string;
}

// ============================================
// Cluster Types
// ============================================

export interface ClusterQuote {
  id: string;
  clusterId: string;
  quote: string;
}

export interface ClusterAgent {
  id: string;
  clusterId: string;
  agentId: string;
  agent?: Persona;
}

export interface Cluster {
  id: string;
  simulationId: string;
  title: string;
  summary: string;
  size: number;
  emotionalTone: Record<string, number>;
  keyPatterns: string[];
  conflicts: string[];
  createdAt: string;
  quotes?: ClusterQuote[];
  agents?: ClusterAgent[];
}

// ============================================
// Simulation Types
// ============================================

/** The product/feature idea that the user wants to research */
export interface FeatureInput {
  idea: string; // Main product/feature description
  targetAudience?: string; // Who is the target audience
  platform?: string; // web, mobile, desktop, etc.
  pricing?: string; // pricing model or range
  agentCount?: number; // Number of agents to generate (default: 10)
  realitySeeds?: string[]; // Source context used to ground the simulation
  isDirectData?: boolean; // Direct data upload mode
  dataSource?: 'upload' | 'synthetic';
}

/** A single simulation session containing personas and conversation history */
export interface Simulation {
  id: string;
  sessionId?: string; // Links to DB session
  featureInput: FeatureInput;
  personas: Persona[];
  chatHistories: Record<string, ChatMessage[]>; // personaId -> messages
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
  personaId?: string; // Which persona sent this message
  personaName?: string; // Display name of the persona
  timestamp: string;
}


// ============================================
// UI State Types
// ============================================

/** The current mode of the simulation view */
export type SimulationMode = 'graph' | 'solo-chat' | 'empathy-mapping' | 'personas' | 'agent-selection' | 'clusters' | 'strategy' | 'flows' | 'ia' | 'design-prompts';

/** The dynamic state of a node in the graph based on relevance */
export type NodeState = 'inactive' | 'candidate' | 'active' | 'speaking';

/** Application-level state */
export interface AppState {
  currentSimulation: Simulation | null;
  pastSimulations: Simulation[];
  selectedPersonaId: string | null;
  mode: SimulationMode;
  isLoading: boolean;
  isChatting: string | null;
  error: string | null;
  targetAgentCount: number;
}
