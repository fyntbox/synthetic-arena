/**
 * Simulation Context - Global state management for the simulation
 * Provides simulation data, personas, chat histories, and actions
 * to all child components via React Context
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
  AppState,
} from "../lib/types";
import { generatePersonas, sendChatMessage } from "../lib/api";

// ============================================
// State & Action Types
// ============================================

type Action =
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_CHATTING"; payload: boolean }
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
  | { type: "RESET" };

const initialState: AppState = {
  currentSimulation: null,
  pastSimulations: [],
  selectedPersonaId: null,
  mode: "graph",
  isLoading: false,
  isChatting: false,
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
    case "SET_CHATTING":
      return { ...state, isChatting: action.payload };
    case "SET_ERROR":
      return { ...state, error: action.payload };
    case "SET_SIMULATION": {
      const newSimulation = action.payload;
      // Also update history whenever we set a new current simulation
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
    case "DELETE_SIMULATION":
      return {
        ...state,
        pastSimulations: state.pastSimulations.filter(
          (s) => s.id !== action.payload,
        ),
      };
    case "SET_TARGET_COUNT":
      return { ...state, targetAgentCount: action.payload };
    case "RESET":
      return { 
        ...initialState, 
        pastSimulations: state.pastSimulations 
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
  loadSimulation: (simulation: Simulation) => void;
  deleteSimulation: (id: string) => void;
  selectPersona: (personaId: string | null) => void;
  setMode: (mode: SimulationMode) => void;
  sendMessage: (personaId: string, content: string) => Promise<void>;
  resetSimulation: () => void;
  getPersonaById: (id: string) => Persona | undefined;
}

const SimulationContext = createContext<SimulationContextType | null>(null);

// ============================================
// Provider Component
// ============================================

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(simulationReducer, initialState);
  const hasInitialized = React.useRef(false);

  // Load past simulations from DB (and localStorage as fallback) on mount
  React.useEffect(() => {
    const loadFromDB = async () => {
      try {
        const response = await fetch('/api/simulations');
        if (response.ok) {
          const data = await response.json();
          if (data.simulations && data.simulations.length > 0) {
            dispatch({ type: "SET_PAST_SIMULATIONS", payload: data.simulations });
            hasInitialized.current = true;
            return;
          }
        }
      } catch (err) {
        console.warn("Failed to fetch simulations from DB, falling back to localStorage", err);
      }

      // Fallback to localStorage if DB fetch fails or is empty
      const saved = localStorage.getItem("sa_past_simulations");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          dispatch({ type: "SET_PAST_SIMULATIONS", payload: parsed });
        } catch (err) {
          console.error("Failed to parse past simulations", err);
        }
      }
      hasInitialized.current = true;
    };

    loadFromDB();
  }, []);

  // Persist past simulations to localStorage
  React.useEffect(() => {
    if (state.pastSimulations.length > 0) {
      localStorage.setItem("sa_past_simulations", JSON.stringify(state.pastSimulations));
    }
  }, [state.pastSimulations]);

  // Persist active simulation state (ID, mode, selected persona)
  React.useEffect(() => {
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

  // Restore active simulation on initial load
  React.useEffect(() => {
    if (hasInitialized.current && state.pastSimulations.length > 0 && !state.currentSimulation) {
      const activeId = localStorage.getItem("sa_active_sim_id");
      if (activeId) {
        const activeSim = state.pastSimulations.find(s => s.id === activeId);
        if (activeSim) {
          dispatch({ type: "SET_SIMULATION", payload: activeSim });
          
          const savedMode = localStorage.getItem("sa_active_mode") as SimulationMode;
          if (savedMode) dispatch({ type: "SET_MODE", payload: savedMode });
          
          const savedPersonaId = localStorage.getItem("sa_active_persona_id");
          if (savedPersonaId) dispatch({ type: "SELECT_PERSONA", payload: savedPersonaId });
        }
      }
    }
  }, [state.pastSimulations, state.currentSimulation]);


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
        const tempId = uuidv4();
        
        // Phase 0: Create a placeholder simulation immediately so it shows up in history
        const initialSimulation: Simulation = {
          id: tempId,
          featureInput,
          personas: [],
          chatHistories: {},
          createdAt: new Date().toISOString(),
          status: "generating",
        };
        
        dispatch({ type: "SET_SIMULATION", payload: initialSimulation });
        
        console.log("[SIM] Phase 1 starting");
        const initialBatch = Math.min(totalAgents, 10);

        // Phase 1: Generate the first batch of agents quickly
        const { personas: initialPersonas, sessionId } = await generatePersonas(
          featureInput,
          initialBatch,
        );

        // Call API to init simulation
        const initResponse = await fetch("/api/simulation/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            session_id: sessionId,
            featureInput 
          }),
        });

        let simId = sessionId || tempId;
        if (initResponse.ok) {
          const initData = await initResponse.json();
          simId = initData.simulation_id;
        }

        // Update the simulation object with real ID and initial personas
        const simulation: Simulation = {
          id: simId,
          sessionId: sessionId,
          featureInput,
          personas: initialPersonas,
          chatHistories: {},
          createdAt: initialSimulation.createdAt,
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
            // Wait a bit before retrying if there was an error
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
        dispatch({ type: "SET_SIMULATION_STATUS", payload: "ready" });
        dispatch({ type: "SET_LOADING", payload: false });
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
    [state.pastSimulations],
  );

  /** Load a simulation from history */
  const loadSimulation = useCallback((simulation: Simulation) => {
    dispatch({ type: "SET_SIMULATION", payload: simulation });
    dispatch({ type: "SET_MODE", payload: "graph" });
  }, []);

  /** Delete a simulation from history */
  const deleteSimulation = useCallback((id: string) => {
    dispatch({ type: "DELETE_SIMULATION", payload: id });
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
      dispatch({ type: "SET_CHATTING", payload: true });

      try {
        // Get current message history for context
        const history = state.currentSimulation.chatHistories[personaId] || [];
        const allMessages = [...history, userMessage];

        // Call API to get persona response — pass sessionId for DB persistence
        const responseText = await sendChatMessage(
          persona,
          allMessages,
          state.currentSimulation.featureInput.idea,
          state.currentSimulation.id,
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
        dispatch({ type: "SET_CHATTING", payload: false });
      } catch (error) {
        dispatch({ type: "SET_CHATTING", payload: false });
        dispatch({
          type: "SET_ERROR",
          payload:
            error instanceof Error ? error.message : "Failed to send message",
        });
      }
    },
    [state.currentSimulation],
  );

  /** Reset the simulation to start fresh */
  const resetSimulation = useCallback(() => {
    dispatch({ type: "RESET" });
  }, []);

  /** Get a specific persona by ID */
  const getPersonaById = useCallback(
    (id: string) => {
      return state.currentSimulation?.personas.find((p) => p.id === id);
    },
    [state.currentSimulation],
  );

  const contextValue: SimulationContextType = {
    ...state,
    createSimulation,
    loadSimulation,
    deleteSimulation,
    selectPersona,
    setMode,
    sendMessage,
    resetSimulation,
    getPersonaById,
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
