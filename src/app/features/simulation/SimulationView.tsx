/**
 * SimulationView - Main simulation workspace
 * 
 * Orchestrates all simulation features:
 * - SimulationToolbar: mode switching
 * - SimulationGraph: persona node graph (default view)
 * - PersonaDetailPanel: selected persona details (right sidebar)
 * - ChatPanel: solo 1:1 interview chat
 * - EmpathyMappingPanel: empathy maps from interviews
 * 
 * Layout adapts based on selected mode and persona.
 */

'use client';

import React from 'react';
import { useSimulation } from '../../hooks/useSimulation';
import { SimulationGraph } from './SimulationGraph';
import { SimulationToolbar, SimulationToolbarTabs } from './SimulationToolbar';
import { PersonaDetailPanel } from '../persona/PersonaDetailPanel';
import { ChatPanel } from '../chat/ChatPanel';
import { AgentSelectionPanel } from './AgentSelectionPanel';
import { EmpathyMappingPanel, PersonaEmpathyMap } from '../design-artifacts/EmpathyMappingPanel';
import { SyntheticUserPanel } from '../design-artifacts/SyntheticUserPanel';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { Header } from '../../components/ui/Header';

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
    resetSimulation,
    getPersonaById,
  } = useSimulation();

  if (!currentSimulation) return null;

  const { personas, chatHistories, featureInput } = currentSimulation;
  const selectedPersona = selectedPersonaId ? getPersonaById(selectedPersonaId) : null;
  const selectedIndex = selectedPersona
    ? personas.findIndex(p => p.id === selectedPersona.id)
    : -1;

  // Check if there are any conversations
  const hasConversations =
    Object.values(chatHistories).some(h => h.length > 0);

  const [graphEdges, setGraphEdges] = React.useState<any[]>([]);

  // ── Empathy Map State ──
  const [empathyMaps, setEmpathyMaps] = React.useState<Record<string, PersonaEmpathyMap>>({});
  const [generatingEmpathyFor, setGeneratingEmpathyFor] = React.useState<string | null>(null);
  const [approvedPersonaIds, setApprovedPersonaIds] = React.useState<Set<string>>(new Set());

  /** Approve an empathy map and unlock the full persona profile */
  const handleApproveMap = React.useCallback((personaId: string) => {
    setApprovedPersonaIds(prev => {
      const next = new Set(prev);
      next.add(personaId);
      return next;
    });
  }, []);

  /** Generate empathy map for a specific persona from their interview data */
  const handleGenerateEmpathyMap = React.useCallback(async (personaId: string) => {
    const persona = personas.find(p => p.id === personaId);
    const messages = chatHistories[personaId];
    if (!persona || !messages || messages.length < 2) return;

    setGeneratingEmpathyFor(personaId);

    try {
      const response = await fetch('/api/empathy-map', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona,
          messages: messages.map(m => ({ role: m.role, content: m.content })),
          featureIdea: featureInput.idea,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate empathy map');
      }

      const data = await response.json();
      setEmpathyMaps(prev => ({
        ...prev,
        [personaId]: data.empathyMap,
      }));
    } catch (err) {
      console.error('Empathy map generation failed:', err);
    } finally {
      setGeneratingEmpathyFor(null);
    }
  }, [personas, chatHistories, featureInput.idea]);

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

  /** Navigate to solo-chat mode (used by empathy panel empty state) */
  const handleNavigateToChat = () => {
    setMode('solo-chat');
  };

  return (
    <div className="h-screen flex flex-col bg-transparent text-[var(--color-text)] pt-16">
      <Header>
        <SimulationToolbarTabs mode={mode} onModeChange={setMode} />
      </Header>
      {/* Top toolbar with mode switcher */}
      <SimulationToolbar
        mode={mode}
        onModeChange={setMode}
        onReset={resetSimulation}
        isLoading={isLoading}
        hasConversations={hasConversations}
        featureIdea={featureInput.idea}
        currentAgentCount={personas.length}
        totalAgentCount={featureInput.agentCount || 10}
      />

      {/* Error display */}
      {error && <ErrorBanner message={error} />}

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* ===================== AGENT SELECTION MODE ===================== */}
        {mode === 'agent-selection' && (
          <div className="flex-1">
            <AgentSelectionPanel personas={personas} simulationId={currentSimulation.id} />
          </div>
        )}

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
                onGraphReady={setGraphEdges}
              />
            </div>

            {/* Detail sidebar when a persona is selected */}
            {selectedPersona && (
              <div className="w-[420px] border-l border-[var(--color-border)] overflow-y-auto p-4 bg-[var(--color-header-bg)] backdrop-blur-md">
                <PersonaDetailPanel
                  persona={selectedPersona}
                  index={selectedIndex}
                  onChat={handleStartChat}
                  onClose={() => selectPersona(null)}
                  edges={graphEdges}
                  allPersonas={personas}
                />
              </div>
            )}
          </>
        )}

        {/* ===================== SOLO CHAT MODE ===================== */}
        {mode === 'solo-chat' && (
          <>
            {/* Persona selector sidebar */}
            <div className="w-[350px] border-r border-[var(--color-border)] overflow-y-auto bg-[var(--color-header-bg)] backdrop-blur-md scrollbar-thin">
              <div className="p-4 space-y-2">
                <div className="px-2 mb-4">
                  <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-[0.2em] mb-1">
                    Synthetic Users
                  </p>
                  <p className="text-[11px] text-white/30">Select a user to begin 1:1 interview</p>
                </div>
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
                    <img src={`https://i.pravatar.cc/150?u=${persona.id}`} className="w-8 h-8 rounded-full object-cover" alt="" />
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



        {/* ===================== EMPATHY MAPPING MODE ===================== */}
        {mode === 'empathy-mapping' && (
          <div className="flex-1">
            <EmpathyMappingPanel 
              personas={personas}
              chatHistories={chatHistories}
              empathyMaps={empathyMaps}
              onGenerateMap={handleGenerateEmpathyMap}
              onApproveMap={handleApproveMap}
              approvedPersonaIds={approvedPersonaIds}
              generatingForPersonaId={generatingEmpathyFor}
              onNavigateToChat={handleNavigateToChat}
            />
          </div>
        )}

        {/* ===================== PERSONAS (SYNTHETIC USERS) MODE ===================== */}
        {mode === 'personas' && (
          <div className="flex-1">
            <SyntheticUserPanel 
              personas={personas} 
              approvedPersonaIds={approvedPersonaIds}
              onNavigateToEmpathy={() => setMode('empathy-mapping')}
            />
          </div>
        )}
      </div>
    </div>
  );
}
