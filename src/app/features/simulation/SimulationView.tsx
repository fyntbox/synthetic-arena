/**
 * SimulationView - Main simulation workspace
 * 
 * Orchestrates all simulation features:
 * - SimulationToolbar: mode switching
 * - SimulationGraph: persona node graph (default view)
 * - PersonaDetailPanel: selected persona details (right sidebar)
 * - ChatPanel: solo 1:1 interview chat
 * - FocusGroupPanel: multi-agent group discussion
 * - InsightsPanel: structured UX insights
 * 
 * Layout adapts based on selected mode and persona.
 */

'use client';

import React from 'react';
import { useSimulation } from '../../hooks/useSimulation';
import { SimulationGraph } from './SimulationGraph';
import { SimulationToolbar } from './SimulationToolbar';
import { PersonaDetailPanel } from '../persona/PersonaDetailPanel';
import { ChatPanel } from '../chat/ChatPanel';
import { FocusGroupPanel } from '../chat/FocusGroupPanel';
import { InsightsPanel } from '../insights/InsightsPanel';
import { ErrorBanner } from '../../components/ui/ErrorBanner';

export function SimulationView() {
  const {
    currentSimulation,
    selectedPersonaId,
    mode,
    isLoading,
    error,
    selectPersona,
    setMode,
    sendMessage,
    runFocusGroup,
    requestInsights,
    resetSimulation,
    getPersonaById,
  } = useSimulation();

  if (!currentSimulation) return null;

  const { personas, chatHistories, focusGroupHistory, insights, featureInput } = currentSimulation;
  const selectedPersona = selectedPersonaId ? getPersonaById(selectedPersonaId) : null;
  const selectedIndex = selectedPersona
    ? personas.findIndex(p => p.id === selectedPersona.id)
    : -1;

  // Check if there are any conversations (for insights availability)
  const hasConversations =
    Object.values(chatHistories).some(h => h.length > 0) ||
    focusGroupHistory.length > 0;

  /** Handle clicking chat from persona detail panel */
  const handleStartChat = () => {
    if (selectedPersonaId) {
      setMode('solo-chat');
    }
  };

  /** Handle back from chat to graph */
  const handleBackToGraph = () => {
    setMode('graph');
  };

  /** Handle persona selection — auto-switch to chat mode */
  const handleSelectPersona = (personaId: string) => {
    selectPersona(personaId);
  };

  return (
    <div className="h-screen flex flex-col bg-[#0a0a1a]">
      {/* Top toolbar with mode switcher */}
      <SimulationToolbar
        mode={mode}
        onModeChange={setMode}
        onReset={resetSimulation}
        onGenerateInsights={requestInsights}
        isLoading={isLoading}
        hasConversations={hasConversations}
        featureIdea={featureInput.idea}
      />

      {/* Error display */}
      {error && <ErrorBanner message={error} />}

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* ===================== GRAPH MODE ===================== */}
        {mode === 'graph' && (
          <>
            {/* Graph takes up most of the space */}
            <div className={`flex-1 ${selectedPersona ? 'mr-0' : ''}`}>
              <SimulationGraph
                personas={personas}
                selectedPersonaId={selectedPersonaId}
                onSelectPersona={handleSelectPersona}
                featureIdea={featureInput.idea}
              />
            </div>

            {/* Detail sidebar when a persona is selected */}
            {selectedPersona && (
              <div className="w-[320px] border-l border-white/5 overflow-y-auto p-4 bg-white/[0.01]">
                <PersonaDetailPanel
                  persona={selectedPersona}
                  index={selectedIndex}
                  onChat={handleStartChat}
                  onClose={() => selectPersona(null)}
                />
              </div>
            )}
          </>
        )}

        {/* ===================== SOLO CHAT MODE ===================== */}
        {mode === 'solo-chat' && (
          <>
            {/* Persona selector sidebar */}
            <div className="w-[200px] border-r border-white/5 overflow-y-auto bg-white/[0.01]">
              <div className="p-3 space-y-1.5">
                <p className="text-[10px] text-white/30 uppercase tracking-wider px-2 mb-2">
                  Select Persona
                </p>
                {personas.map((persona, i) => (
                  <button
                    key={persona.id}
                    onClick={() => selectPersona(persona.id)}
                    className={`
                      w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all
                      ${selectedPersonaId === persona.id
                        ? 'bg-white/10 border border-white/10'
                        : 'hover:bg-white/5 border border-transparent'
                      }
                    `}
                  >
                    <span className="text-lg">{persona.avatar}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">{persona.name}</p>
                      <p className="text-[10px] text-white/30">{persona.archetype}</p>
                    </div>
                    {/* Chat indicator */}
                    {chatHistories[persona.id]?.length > 0 && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-indigo-500/20 flex items-center justify-center">
                        <span className="text-[8px] text-indigo-400 font-bold">
                          {chatHistories[persona.id].length}
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat area */}
            <div className="flex-1">
              {selectedPersona ? (
                <ChatPanel
                  persona={selectedPersona}
                  personaIndex={selectedIndex}
                  messages={chatHistories[selectedPersona.id] || []}
                  onSendMessage={(content) => sendMessage(selectedPersona.id, content)}
                  isLoading={isLoading}
                  onBack={handleBackToGraph}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <p className="text-white/30 text-sm mb-1">Select a persona to start chatting</p>
                    <p className="text-white/15 text-xs">Choose from the sidebar →</p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================== FOCUS GROUP MODE ===================== */}
        {mode === 'focus-group' && (
          <div className="flex-1">
            <FocusGroupPanel
              personas={personas}
              messages={focusGroupHistory}
              onSubmitTopic={runFocusGroup}
              isLoading={isLoading}
            />
          </div>
        )}

        {/* ===================== INSIGHTS MODE ===================== */}
        {mode === 'insights' && (
          <div className="flex-1">
            <InsightsPanel
              insights={insights}
              isLoading={isLoading}
              onGenerate={requestInsights}
              hasConversations={hasConversations}
            />
          </div>
        )}
      </div>
    </div>
  );
}
