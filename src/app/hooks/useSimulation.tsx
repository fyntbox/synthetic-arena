/**
 * Simulation Context - Global state management for the simulation
 * Provides simulation data, personas, chat histories, and actions
 * to all child components via React Context.
 *
 * State persistence strategy:
 * - DB (Supabase via Prisma) is the source of truth for simulations, personas, messages
 * - localStorage stores only the active simulation ID + mode for fast restore on refresh
 * - On mount: load simulations from DB, restore active sim from localStorage pointer
 */

"use client";

import React, {
 createContext,
 useContext,
 useReducer,
 useCallback,
 ReactNode,
} from "react";
import { v4 as uuidv4 } from "uuid";
import {
 Simulation,
 Persona,
 ChatMessage,
 FeatureInput,
 SimulationMode,
 AppState as BaseAppState,
} from "../lib/types";
import { generatePersonas, sendChatMessage } from "../lib/api";

// Extended AppState to include isInitializing
interface AppState extends BaseAppState {
 isInitializing: boolean;
}

// ============================================
// State & Action Types
// ============================================

type Action =
 | { type: "SET_LOADING"; payload: boolean }
 | { type: "SET_INITIALIZING"; payload: boolean }
 | { type: "SET_CHATTING"; payload: string | null }
 | { type: "SET_ERROR"; payload: string | null }
 | { type: "SET_SIMULATION"; payload: Simulation }
 | { type: "SET_MODE"; payload: SimulationMode }
 | { type: "SELECT_PERSONA"; payload: string | null }
 | {
 type: "ADD_CHAT_MESSAGE";
 payload: { personaId: string; message: ChatMessage };
 }
 | { type: "ADD_PERSONAS"; payload: Persona[] }
 | { type: "SET_SIMULATION_STATUS"; payload: Simulation["status"] }
 | { type: "SET_PAST_SIMULATIONS"; payload: Simulation[] }
 | { type: "DELETE_SIMULATION"; payload: string }
 | { type: "SET_TARGET_COUNT"; payload: number }
 | { type: "DELETE_PERSONA"; payload: string }
 | { type: "RESET" };

const initialState: AppState = {
 currentSimulation: null,
 pastSimulations: [],
 selectedPersonaId: null,
 mode: "graph",
 isLoading: false,
 isInitializing: true, // Start as true to prevent UI flash
 isChatting: null,
 error: null,
 targetAgentCount: 0,
};

// ============================================
// Reducer
// ============================================

function simulationReducer(state: AppState, action: Action): AppState {
 switch (action.type) {
 case "SET_LOADING":
 return { ...state, isLoading: action.payload };
 case "SET_INITIALIZING":
 return { ...state, isInitializing: action.payload };
 case "SET_CHATTING":
 return { ...state, isChatting: action.payload };
 case "SET_ERROR":
 return { ...state, error: action.payload };
 case "SET_SIMULATION": {
 const newSimulation = action.payload;
 // Deduplicate: remove any existing entry with the same ID, then prepend
 const updatedHistory = [
 newSimulation,
 ...state.pastSimulations.filter((s) => s.id !== newSimulation.id),
 ].slice(0, 20);
 return { 
 ...state, 
 currentSimulation: newSimulation, 
 pastSimulations: updatedHistory,
 isLoading: false 
 };
 }
 case "SET_MODE":
 return { ...state, mode: action.payload };
 case "SELECT_PERSONA":
 return { ...state, selectedPersonaId: action.payload };
 case "ADD_CHAT_MESSAGE": {
 if (!state.currentSimulation) return state;
 const { personaId, message } = action.payload;
 const existingMessages =
 state.currentSimulation.chatHistories[personaId] || [];
 
 const updatedSimulation = {
 ...state.currentSimulation,
 chatHistories: {
 ...state.currentSimulation.chatHistories,
 [personaId]: [...existingMessages, message],
 },
 };

 return {
 ...state,
 currentSimulation: updatedSimulation,
 pastSimulations: state.pastSimulations.map(s => 
 s.id === updatedSimulation.id ? updatedSimulation : s
 )
 };
 }
 case "ADD_PERSONAS": {
 if (!state.currentSimulation) return state;
 const updatedSimulation = {
 ...state.currentSimulation,
 personas: [...state.currentSimulation.personas, ...action.payload],
 };
 return {
 ...state,
 currentSimulation: updatedSimulation,
 pastSimulations: state.pastSimulations.map(s => 
 s.id === updatedSimulation.id ? updatedSimulation : s
 )
 };
 }
 case "DELETE_PERSONA": {
 if (!state.currentSimulation) return state;
 const updatedSimulation = {
 ...state.currentSimulation,
 personas: state.currentSimulation.personas.filter(p => p.id !== action.payload)
 };
 return {
 ...state,
 currentSimulation: updatedSimulation,
 pastSimulations: state.pastSimulations.map(s => 
 s.id === updatedSimulation.id ? updatedSimulation : s
 )
 };
 }
 case "SET_SIMULATION_STATUS": {
 if (!state.currentSimulation) return state;
 const updatedSimulation = {
 ...state.currentSimulation,
 status: action.payload,
 };
 return {
 ...state,
 currentSimulation: updatedSimulation,
 pastSimulations: state.pastSimulations.map(s => 
 s.id === updatedSimulation.id ? updatedSimulation : s
 )
 };
 }
 case "SET_PAST_SIMULATIONS":
 return { ...state, pastSimulations: action.payload };
 case "DELETE_SIMULATION": {
 const isCurrentDeleted = state.currentSimulation?.id === action.payload;
 return {
 ...state,
 pastSimulations: state.pastSimulations.filter(
 (s) => s.id !== action.payload,
 ),
 // If the deleted sim was the active one, clear it
 ...(isCurrentDeleted ? { currentSimulation: null, mode: "graph" as SimulationMode } : {}),
 };
 }
 case "SET_TARGET_COUNT":
 return { ...state, targetAgentCount: action.payload };
 case "RESET":
 return { 
 ...initialState, 
 pastSimulations: state.pastSimulations,
 isInitializing: false
 };
 default:
 return state;
 }
}

// ============================================
// Context
// ============================================

interface SimulationContextType extends AppState {
 // Actions
 createSimulation: (featureInput: FeatureInput) => Promise<void>;
 createDataDirectSimulation: (idea?: string | { idea?: string } | any) => Promise<void>;
 loadSimulation: (simulation: Simulation) => void;
 deleteSimulation: (id: string) => void;
 selectPersona: (personaId: string | null) => void;
 setMode: (mode: SimulationMode) => void;
 sendMessage: (personaId: string, content: string) => Promise<void>;
 resetSimulation: () => void;
 getPersonaById: (id: string) => Persona | undefined;
 addPersonas: (personas: Persona[]) => void;
 deletePersona: (id: string) => void;
  clearError: () => void;
}

const SimulationContext = createContext<SimulationContextType | null>(null);

// ============================================
// Provider Component
// ============================================

export function SimulationProvider({ children }: { children: ReactNode }) {
 const [state, dispatch] = useReducer(simulationReducer, initialState);
 const hasInitialized = React.useRef(false);
 const isLoadingRef = React.useRef(false);

   // ── Load simulations from localStorage & DB on mount ──
  React.useEffect(() => {
    if (isLoadingRef.current) return;
    isLoadingRef.current = true;

    // 1. Immediately hydrate from localStorage
    let localSims: Simulation[] = [];
    try {
      const raw = localStorage.getItem("sa_past_simulations");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          localSims = parsed;
          dispatch({ type: "SET_PAST_SIMULATIONS", payload: localSims });

          const activeId = localStorage.getItem("sa_active_sim_id");
          if (activeId) {
            const activeSim = localSims.find((s: Simulation) => s.id === activeId);
            if (activeSim) {
              dispatch({ type: "SET_SIMULATION", payload: activeSim });
              const savedMode = localStorage.getItem("sa_active_mode") as SimulationMode;
              if (savedMode) dispatch({ type: "SET_MODE", payload: savedMode });
              const savedPersonaId = localStorage.getItem("sa_active_persona_id");
              if (savedPersonaId) dispatch({ type: "SELECT_PERSONA", payload: savedPersonaId });
            }
          }
        }
      }
    } catch (e) {
      console.warn("Failed to load local simulations from storage", e);
    }

    // 2. Fetch and merge from DB
    const loadFromDB = async () => {
      try {
        const response = await fetch('/api/simulations');
        if (response.ok) {
          const data = await response.json();
          if (data.simulations && Array.isArray(data.simulations)) {
            const map = new Map<string, Simulation>();
            for (const s of data.simulations) map.set(s.id, s);
            for (const s of localSims) {
              if (!map.has(s.id)) map.set(s.id, s);
            }
            const merged = Array.from(map.values());
            if (merged.length > 0) {
              dispatch({ type: "SET_PAST_SIMULATIONS", payload: merged });
              try {
                localStorage.setItem("sa_past_simulations", JSON.stringify(merged));
              } catch (_) {}

              const activeId = localStorage.getItem("sa_active_sim_id");
              if (activeId) {
                const activeSim = merged.find((s: Simulation) => s.id === activeId);
                if (activeSim) {
                  dispatch({ type: "SET_SIMULATION", payload: activeSim });
                  const savedMode = localStorage.getItem("sa_active_mode") as SimulationMode;
                  if (savedMode) dispatch({ type: "SET_MODE", payload: savedMode });
                  const savedPersonaId = localStorage.getItem("sa_active_persona_id");
                  if (savedPersonaId) dispatch({ type: "SELECT_PERSONA", payload: savedPersonaId });
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn("Failed to fetch simulations from DB", err);
      }
      hasInitialized.current = true;
      dispatch({ type: "SET_INITIALIZING", payload: false });
    };

    loadFromDB();
  }, []);

  // ── Persist past simulations to localStorage whenever updated ──
  React.useEffect(() => {
    if (!hasInitialized.current) return;
    if (state.pastSimulations && state.pastSimulations.length > 0) {
      try {
        localStorage.setItem("sa_past_simulations", JSON.stringify(state.pastSimulations));
      } catch (e) {
        console.warn("Failed to sync past simulations to localStorage", e);
      }
    } else if (hasInitialized.current && state.pastSimulations.length === 0) {
      localStorage.removeItem("sa_past_simulations");
    }
  }, [state.pastSimulations]);

 // ── Persist active simulation pointer to localStorage ──
 React.useEffect(() => {
 if (!hasInitialized.current) return;

 if (state.currentSimulation?.id) {
 localStorage.setItem("sa_active_sim_id", state.currentSimulation.id);
 localStorage.setItem("sa_active_mode", state.mode);
 if (state.selectedPersonaId) {
 localStorage.setItem("sa_active_persona_id", state.selectedPersonaId);
 } else {
 localStorage.removeItem("sa_active_persona_id");
 }
 } else {
 localStorage.removeItem("sa_active_sim_id");
 localStorage.removeItem("sa_active_mode");
 localStorage.removeItem("sa_active_persona_id");
 }
 }, [state.currentSimulation?.id, state.mode, state.selectedPersonaId]);

 /**
 * Creates a new simulation by generating AI personas
 * based on the user's feature/product idea
 */
 const createSimulation = useCallback(
 async (featureInput: FeatureInput) => {
 console.log("[SIM] createSimulation started", featureInput);
 const totalAgents = featureInput.agentCount || 10;
 dispatch({ type: "SET_TARGET_COUNT", payload: totalAgents });
 dispatch({ type: "SET_LOADING", payload: true });
 dispatch({ type: "SET_ERROR", payload: null });

 try {
 console.log("[SIM] Phase 1 starting");
 const initialBatch = Math.min(totalAgents, 10);

 // Phase 1: Generate the first batch of agents quickly
 const { personas: initialPersonas, sessionId } = await generatePersonas(
 featureInput,
 initialBatch,
 );

 // Call API to init simulation (creates DB record)
 // Retry once after a short delay since persona save may still be in-flight
 let simId: string | null = null;
 for (let attempt = 0; attempt < 2; attempt++) {
 try {
 const initResponse = await fetch("/api/simulation/init", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ 
 session_id: sessionId,
 featureInput 
 }),
 });

 if (initResponse.ok) {
 const initData = await initResponse.json();
 simId = initData.simulation_id;
 break;
 }
 } catch (e) {
 console.warn("[SIM] Init attempt failed:", e);
 }
 // Wait before retry
 if (attempt === 0) await new Promise(r => setTimeout(r, 2000));
 }

 // Use the DB simulation ID, or fall back to sessionId
 const finalId = simId || sessionId;

 // Create the simulation object with the REAL DB id
 const simulation: Simulation = {
 id: finalId,
 sessionId: sessionId,
 featureInput,
 personas: initialPersonas,
 chatHistories: {},
 createdAt: new Date().toISOString(),
 status: totalAgents > initialPersonas.length ? "generating" : "ready",
 };

 dispatch({ type: "SET_SIMULATION", payload: simulation });
 dispatch({ type: "SET_MODE", payload: "graph" });

 // Phase 2: Generate remaining agents in background batches
 let allPersonas = [...initialPersonas];
 
 while (allPersonas.length < totalAgents) {
 const needed = totalAgents - allPersonas.length;
 const batchSize = Math.min(needed, 10);
 
 try {
 const { personas: batchPersonas } = await generatePersonas(
 featureInput,
 batchSize,
						sessionId,
						allPersonas
					);
 
 if (batchPersonas.length === 0) {
 console.error("[SIM] LLM returned 0 personas in batch. Aborting to avoid infinite loop.");
 break;
 }

 allPersonas = [...allPersonas, ...batchPersonas];
 dispatch({ type: "ADD_PERSONAS", payload: batchPersonas });
 } catch (batchError) {
 console.warn(
 "[SIM] Background batch failed, continuing:",
 batchError,
 );
 await new Promise(resolve => setTimeout(resolve, 2000));
 }
 }

 // Mark as ready in both frontend and DB
 dispatch({ type: "SET_SIMULATION_STATUS", payload: "ready" });
 dispatch({ type: "SET_LOADING", payload: false });
 
 // Persist final status to DB (only if we have a DB record)
 if (simId) {
 fetch(`/api/simulation/${simId}`, {
 method: 'PATCH',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ status: 'ready' }),
 }).catch(() => {});
 }
 } catch (error) {
 dispatch({ type: "SET_LOADING", payload: false });
 dispatch({
 type: "SET_ERROR",
 payload:
 error instanceof Error
 ? error.message
 : "Failed to create simulation",
 });
 }
 },
 [],
 );

 /**
  * Initializes a direct research data simulation (without multi-agent network)
  * and opens directly into the Empathy Mapping module.
  */
 const createDataDirectSimulation = useCallback(
  async (customIdea?: string | { idea?: string } | any) => {
   dispatch({ type: "SET_LOADING", payload: true });
   dispatch({ type: "SET_ERROR", payload: null });

   const sessionId = uuidv4();
   let promptIdea = "User Uploaded Research Study";
   if (typeof customIdea === "string" && customIdea.trim()) {
    promptIdea = customIdea.trim();
   } else if (
    customIdea &&
    typeof customIdea === "object" &&
    "idea" in customIdea &&
    typeof customIdea.idea === "string" &&
    customIdea.idea.trim()
   ) {
    promptIdea = customIdea.idea.trim();
   }
   const featureInput: FeatureInput = {
    idea: promptIdea,
    targetAudience: "Uploaded Research Cohort",
    agentCount: 0,
    realitySeeds: [],
    isDirectData: true,
    dataSource: "upload",
   };

   try {
    let simId: string | null = null;
    try {
     const initResponse = await fetch("/api/simulation/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
       session_id: sessionId,
       featureInput,
      }),
     });
     if (initResponse.ok) {
      const initData = await initResponse.json();
      simId = initData.simulation_id;
     }
    } catch (e) {
     console.warn("[SIM] Direct data init attempt failed:", e);
    }

    const finalId = simId || sessionId;
    const simulation: Simulation = {
     id: finalId,
     sessionId: sessionId,
     featureInput,
     personas: [],
     chatHistories: {},
     createdAt: new Date().toISOString(),
     status: "ready",
    };

    dispatch({ type: "SET_SIMULATION", payload: simulation });
    dispatch({ type: "SET_MODE", payload: "empathy-mapping" });
    dispatch({ type: "SET_LOADING", payload: false });
   } catch (err: any) {
    dispatch({ type: "SET_LOADING", payload: false });
    dispatch({
     type: "SET_ERROR",
     payload: err?.message || "Failed to initialize direct data simulation",
    });
   }
  },
  [],
 );

 /** Load a simulation from history */
 const loadSimulation = useCallback((simulation: Simulation) => {
 dispatch({ type: "SET_SIMULATION", payload: simulation });
 dispatch({ type: "SET_MODE", payload: "graph" });
 }, []);

 /** Delete a simulation — soft-delete in DB, remove from local state */
 const deleteSimulation = useCallback((id: string) => {
 // Optimistic UI: remove immediately
 dispatch({ type: "DELETE_SIMULATION", payload: id });

 // Clear localStorage pointer if it was the active one
 const activeId = localStorage.getItem("sa_active_sim_id");
 if (activeId === id) {
 localStorage.removeItem("sa_active_sim_id");
 localStorage.removeItem("sa_active_mode");
 localStorage.removeItem("sa_active_persona_id");
 }

 // Persist soft-delete to DB (fire-and-forget)
 fetch(`/api/simulation/${id}`, {
 method: 'DELETE',
 }).catch((err) => {
 console.error('Failed to soft-delete simulation in DB:', err);
 });
 }, []);

 /** Delete a synthesized persona — soft-delete in DB, remove from local state */
 const deletePersona = useCallback((id: string) => {
 // Optimistic UI: remove immediately
 dispatch({ type: "DELETE_PERSONA", payload: id });

 // Persist soft-delete to DB (fire-and-forget)
 fetch(`/api/personas/${id}`, {
 method: 'DELETE',
 }).catch((err) => {
 console.error('Failed to soft-delete persona in DB:', err);
 });
 }, []);

 /** Select a persona node in the graph */
 const selectPersona = useCallback((personaId: string | null) => {
 dispatch({ type: "SELECT_PERSONA", payload: personaId });
 }, []);

 /** Switch between simulation modes (graph, solo-chat, empathy-mapping) */
 const setMode = useCallback((mode: SimulationMode) => {
 dispatch({ type: "SET_MODE", payload: mode });
 }, []);

 /**
 * Send a message to a specific persona in solo chat mode
 * Adds both user and AI response messages to history
 */
 const sendMessage = useCallback(
 async (personaId: string, content: string) => {
 if (!state.currentSimulation) return;

 const persona = state.currentSimulation.personas.find(
 (p) => p.id === personaId,
 );
 if (!persona) return;

 // Add user message to history
 const userMessage: ChatMessage = {
 id: uuidv4(),
 role: "user",
 content,
 timestamp: new Date().toISOString(),
 };
 dispatch({
 type: "ADD_CHAT_MESSAGE",
 payload: { personaId, message: userMessage },
 });
 dispatch({ type: "SET_CHATTING", payload: personaId });

 try {
 // Get current message history for context
 const history = state.currentSimulation.chatHistories[personaId] || [];
 const allMessages = [...history, userMessage];

 // Call API to get persona response — pass sessionId for DB persistence
 const responseText = await sendChatMessage(
 persona,
 allMessages,
 state.currentSimulation.featureInput.idea,
 state.currentSimulation.sessionId || state.currentSimulation.id,
 );

 // Add AI response to history
 const assistantMessage: ChatMessage = {
 id: uuidv4(),
 role: "assistant",
 content: responseText,
 personaId: persona.id,
 personaName: persona.name,
 timestamp: new Date().toISOString(),
 };
 dispatch({
 type: "ADD_CHAT_MESSAGE",
 payload: { personaId, message: assistantMessage },
 });
 dispatch({ type: "SET_CHATTING", payload: null });
 } catch (error) {
 dispatch({ type: "SET_CHATTING", payload: null });
 dispatch({
 type: "SET_ERROR",
 payload:
 error instanceof Error ? error.message : "Failed to send message",
 });
 }
 },
 [state.currentSimulation],
 );

 const resetSimulation = useCallback(() => {
 localStorage.removeItem("sa_active_sim_id");
 localStorage.removeItem("sa_active_mode");
 localStorage.removeItem("sa_active_persona_id");
 dispatch({ type: "RESET" });
 }, []);

 /** Get a specific persona by ID */
 const getPersonaById = useCallback(
 (id: string) => {
 return state.currentSimulation?.personas.find((p) => p.id === id);
 },
 [state.currentSimulation],
 );

 const addPersonas = useCallback((personas: Persona[]) => {
 dispatch({ type: "ADD_PERSONAS", payload: personas });
 }, []);

 const clearError = useCallback(() => {
    dispatch({ type: "SET_ERROR", payload: null });
  }, []);

  const contextValue: SimulationContextType = {
 ...state,
 createSimulation,
 createDataDirectSimulation,
 loadSimulation,
 deleteSimulation,
 selectPersona,
 setMode,
 sendMessage,
 resetSimulation,
 getPersonaById,
 addPersonas,
 deletePersona,
    clearError,
 };

 return (
 <SimulationContext.Provider value={contextValue}>
 {children}
 </SimulationContext.Provider>
 );
}

// ============================================
// Hook
// ============================================

/** Custom hook to access simulation context — must be used within SimulationProvider */
export function useSimulation() {
 const context = useContext(SimulationContext);
 if (!context) {
 throw new Error("useSimulation must be used within a SimulationProvider");
 }
 return context;
}


