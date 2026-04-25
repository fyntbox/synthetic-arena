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
  | { type: "RESET" };

const initialState: AppState = {
  currentSimulation: null,
  pastSimulations: [],
  selectedPersonaId: null,
  mode: "graph",
  isLoading: false,
  error: null,
};

// ============================================
// Reducer
// ============================================

function simulationReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, isLoading: action.payload, error: null };
    case "SET_ERROR":
      return { ...state, error: action.payload, isLoading: false };
    case "SET_SIMULATION":
      return { ...state, currentSimulation: action.payload, isLoading: false };
    case "SET_MODE":
      return { ...state, mode: action.payload };
    case "SELECT_PERSONA":
      return { ...state, selectedPersonaId: action.payload };
    case "ADD_CHAT_MESSAGE": {
      if (!state.currentSimulation) return state;
      const { personaId, message } = action.payload;
      const existingMessages =
        state.currentSimulation.chatHistories[personaId] || [];
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          chatHistories: {
            ...state.currentSimulation.chatHistories,
            [personaId]: [...existingMessages, message],
          },
        },
      };
    }
    case "ADD_PERSONAS": {
      if (!state.currentSimulation) return state;
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          personas: [...state.currentSimulation.personas, ...action.payload],
        },
      };
    }
    case "SET_SIMULATION_STATUS": {
      if (!state.currentSimulation) return state;
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          status: action.payload,
        },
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
    case "RESET":
      return { ...initialState, pastSimulations: state.pastSimulations };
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

  // Load past simulations from localStorage on mount
  React.useEffect(() => {
    const saved = localStorage.getItem("sa_past_simulations");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        dispatch({ type: "SET_PAST_SIMULATIONS", payload: parsed });
      } catch (err) {
        console.error("Failed to parse past simulations", err);
      }
    }
  }, []);

  // Sync past simulations to localStorage whenever they change
  React.useEffect(() => {
    localStorage.setItem(
      "sa_past_simulations",
      JSON.stringify(state.pastSimulations),
    );
  }, [state.pastSimulations]);

  /**
   * Creates a new simulation by generating AI personas
   * based on the user's feature/product idea
   */
  const createSimulation = useCallback(
    async (featureInput: FeatureInput) => {
      dispatch({ type: "SET_LOADING", payload: true });
      dispatch({ type: "SET_ERROR", payload: null });

      try {
        const totalAgents = featureInput.agentCount || 10;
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
          body: JSON.stringify({ session_id: sessionId }),
        });

        let simId = sessionId || uuidv4();
        if (initResponse.ok) {
          const initData = await initResponse.json();
          simId = initData.simulation_id;
        }

        // Build the simulation object with initial personas
        const simulation: Simulation = {
          id: simId,
          sessionId: sessionId,
          featureInput,
          personas: initialPersonas,
          chatHistories: {},
          createdAt: new Date().toISOString(),
          status: "ready",
        };

        dispatch({ type: "SET_SIMULATION", payload: simulation });
        dispatch({ type: "SET_MODE", payload: "graph" });

        // Add to past simulations list immediately
        dispatch({
          type: "SET_PAST_SIMULATIONS",
          payload: [
            simulation,
            ...state.pastSimulations.filter((s) => s.id !== simulation.id),
          ].slice(0, 10),
        });

        // Phase 2: Generate remaining agents in background batches (if needed)
        let remaining = totalAgents - initialBatch;
        let allPersonas = [...initialPersonas];

        while (remaining > 0) {
          const batchSize = Math.min(remaining, 20);
          try {
            const { personas: batchPersonas } = await generatePersonas(
              featureInput,
              batchSize,
            );
            allPersonas = [...allPersonas, ...batchPersonas];
            dispatch({ type: "ADD_PERSONAS", payload: batchPersonas });

            // Update the simulation in history with new personas
            dispatch({
              type: "SET_PAST_SIMULATIONS",
              payload: state.pastSimulations.map((s) =>
                s.id === simulation.id ? { ...s, personas: allPersonas } : s,
              ),
            });
          } catch (batchError) {
            console.warn(
              "[SIM] Background batch failed, continuing:",
              batchError,
            );
          }
          remaining -= batchSize;
        }
      } catch (error) {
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
      dispatch({ type: "SET_LOADING", payload: true });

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
        dispatch({ type: "SET_LOADING", payload: false });
      } catch (error) {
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
