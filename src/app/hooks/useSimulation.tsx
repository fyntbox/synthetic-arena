/**
 * Simulation Context - Global state management for the simulation
 * Provides simulation data, personas, chat histories, and actions
 * to all child components via React Context
 */

'use client';

import React, { createContext, useContext, useReducer, useCallback, ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Simulation,
  Persona,
  ChatMessage,
  FeatureInput,
  InsightData,
  SimulationMode,
  AppState,
} from '../lib/types';
import {
  generatePersonas,
  sendChatMessage,
  startFocusGroup,
  generateInsights,
} from '../lib/api';

// ============================================
// State & Action Types
// ============================================

type Action =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_SIMULATION'; payload: Simulation }
  | { type: 'SET_MODE'; payload: SimulationMode }
  | { type: 'SELECT_PERSONA'; payload: string | null }
  | { type: 'ADD_CHAT_MESSAGE'; payload: { personaId: string; message: ChatMessage } }
  | { type: 'ADD_FOCUS_GROUP_MESSAGES'; payload: ChatMessage[] }
  | { type: 'SET_INSIGHTS'; payload: InsightData }
  | { type: 'SET_SIMULATION_STATUS'; payload: Simulation['status'] }
  | { type: 'RESET' };

const initialState: AppState = {
  currentSimulation: null,
  selectedPersonaId: null,
  mode: 'graph',
  isLoading: false,
  error: null,
};

// ============================================
// Reducer
// ============================================

function simulationReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload, error: null };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'SET_SIMULATION':
      return { ...state, currentSimulation: action.payload, isLoading: false };
    case 'SET_MODE':
      return { ...state, mode: action.payload };
    case 'SELECT_PERSONA':
      return { ...state, selectedPersonaId: action.payload };
    case 'ADD_CHAT_MESSAGE': {
      if (!state.currentSimulation) return state;
      const { personaId, message } = action.payload;
      const existingMessages = state.currentSimulation.chatHistories[personaId] || [];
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
    case 'ADD_FOCUS_GROUP_MESSAGES': {
      if (!state.currentSimulation) return state;
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          focusGroupHistory: [
            ...state.currentSimulation.focusGroupHistory,
            ...action.payload,
          ],
        },
      };
    }
    case 'SET_INSIGHTS': {
      if (!state.currentSimulation) return state;
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          insights: action.payload,
        },
        isLoading: false,
      };
    }
    case 'SET_SIMULATION_STATUS': {
      if (!state.currentSimulation) return state;
      return {
        ...state,
        currentSimulation: {
          ...state.currentSimulation,
          status: action.payload,
        },
      };
    }
    case 'RESET':
      return initialState;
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
  selectPersona: (personaId: string | null) => void;
  setMode: (mode: SimulationMode) => void;
  sendMessage: (personaId: string, content: string) => Promise<void>;
  runFocusGroup: (topic: string) => Promise<void>;
  requestInsights: () => Promise<void>;
  resetSimulation: () => void;
  getPersonaById: (id: string) => Persona | undefined;
}

const SimulationContext = createContext<SimulationContextType | null>(null);

// ============================================
// Provider Component
// ============================================

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(simulationReducer, initialState);

  /**
   * Creates a new simulation by generating AI personas
   * based on the user's feature/product idea
   */
  const createSimulation = useCallback(async (featureInput: FeatureInput) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });

    try {
      // Call API to generate personas using LLM
      // Server also creates a session + saves personas in DB
      const { personas, sessionId } = await generatePersonas(featureInput);

      // Call API to init simulation
      const initResponse = await fetch('/api/simulation/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });

      let simId = sessionId || uuidv4();
      if (initResponse.ok) {
        const initData = await initResponse.json();
        simId = initData.simulation_id;
      }

      // Build the simulation object
      const simulation: Simulation = {
        id: simId,
        sessionId: sessionId,
        featureInput,
        personas,
        chatHistories: {},
        focusGroupHistory: [],
        insights: null,
        createdAt: new Date().toISOString(),
        status: 'ready',
      };

      dispatch({ type: 'SET_SIMULATION', payload: simulation });
      dispatch({ type: 'SET_MODE', payload: 'graph' });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to create simulation',
      });
    }
  }, []);

  /** Select a persona node in the graph */
  const selectPersona = useCallback((personaId: string | null) => {
    dispatch({ type: 'SELECT_PERSONA', payload: personaId });
  }, []);

  /** Switch between simulation modes (graph, solo-chat, focus-group, insights) */
  const setMode = useCallback((mode: SimulationMode) => {
    dispatch({ type: 'SET_MODE', payload: mode });
  }, []);

  /**
   * Send a message to a specific persona in solo chat mode
   * Adds both user and AI response messages to history
   */
  const sendMessage = useCallback(async (personaId: string, content: string) => {
    if (!state.currentSimulation) return;

    const persona = state.currentSimulation.personas.find(p => p.id === personaId);
    if (!persona) return;

    // Add user message to history
    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { personaId, message: userMessage } });
    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      // Get current message history for context
      const history = state.currentSimulation.chatHistories[personaId] || [];
      const allMessages = [...history, userMessage];

      // Call API to get persona response — pass sessionId for DB persistence
      const responseText = await sendChatMessage(
        persona,
        allMessages,
        state.currentSimulation.featureInput.idea,
        state.currentSimulation.id
      );

      // Add AI response to history
      const assistantMessage: ChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: responseText,
        personaId: persona.id,
        personaName: persona.name,
        timestamp: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { personaId, message: assistantMessage } });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to send message',
      });
    }
  }, [state.currentSimulation]);

  /**
   * Run a focus group discussion where all personas respond to a topic
   * and interact with each other's responses
   */
  const runFocusGroup = useCallback(async (topic: string) => {
    if (!state.currentSimulation) return;

    // Add user's topic as a message
    const topicMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: topic,
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_FOCUS_GROUP_MESSAGES', payload: [topicMessage] });
    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const newMessages = await startFocusGroup(
        state.currentSimulation.personas,
        topic,
        state.currentSimulation.featureInput.idea,
        [...state.currentSimulation.focusGroupHistory, topicMessage],
        state.currentSimulation.sessionId // pass the original sessionId
      );
      dispatch({ type: 'ADD_FOCUS_GROUP_MESSAGES', payload: newMessages });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Focus group failed',
      });
    }
  }, [state.currentSimulation]);

  /**
   * Generate structured insights from all conversations
   * Analyzes chat histories and focus group data
   */
  const requestInsights = useCallback(async () => {
    if (!state.currentSimulation) return;

    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const insights = await generateInsights(
        state.currentSimulation.personas,
        state.currentSimulation.chatHistories,
        state.currentSimulation.focusGroupHistory,
        state.currentSimulation.featureInput.idea
      );
      dispatch({ type: 'SET_INSIGHTS', payload: insights });
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Failed to generate insights',
      });
    }
  }, [state.currentSimulation]);

  /** Reset the simulation to start fresh */
  const resetSimulation = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  /** Get a specific persona by ID */
  const getPersonaById = useCallback((id: string) => {
    return state.currentSimulation?.personas.find(p => p.id === id);
  }, [state.currentSimulation]);

  const contextValue: SimulationContextType = {
    ...state,
    createSimulation,
    selectPersona,
    setMode,
    sendMessage,
    runFocusGroup,
    requestInsights,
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
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
}
