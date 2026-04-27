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

"use client";

import React from "react";
import { useSimulation } from "../../hooks/useSimulation";
import { SimulationGraph } from "./SimulationGraph";
import { SimulationToolbar, SimulationToolbarTabs } from "./SimulationToolbar";
import { PersonaDetailPanel } from "../persona/PersonaDetailPanel";
import { ChatPanel } from "../chat/ChatPanel";
import { AgentSelectionPanel } from "./AgentSelectionPanel";
import {
  EmpathyMappingPanel,
  PersonaEmpathyMap,
} from "../design-artifacts/EmpathyMappingPanel";
import { SyntheticUserPanel } from "../design-artifacts/SyntheticUserPanel";
import { ClusterModulePanel } from "../design-artifacts/ClusterModulePanel";
import { StrategyModulePanel } from "../design-artifacts/StrategyModulePanel";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { Header } from "../../components/ui/Header";
import { Users } from "lucide-react";
import { SystemCoreDetailPanel } from "./SystemCoreDetailPanel";

export function SimulationView() {
  const {
    currentSimulation,
    selectedPersonaId,
    mode,
    isLoading,
    isChatting,
    error,
    selectPersona,
    setMode,
    sendMessage,
    resetSimulation,
    getPersonaById,
    addPersonas,
  } = useSimulation();

  if (!currentSimulation) return null;

  const { personas, chatHistories, featureInput } = currentSimulation;
  const selectedPersona = selectedPersonaId
    ? getPersonaById(selectedPersonaId)
    : null;
  const selectedIndex = selectedPersona
    ? personas.findIndex((p) => p.id === selectedPersona.id)
    : -1;

  // Check if there are any conversations
  const hasConversations = Object.values(chatHistories).some(
    (h) => h.length > 0,
  );

  const [graphEdges, setGraphEdges] = React.useState<any[]>([]);

  // ── Empathy Map State ──
  const [empathyMaps, setEmpathyMaps] = React.useState<
    Record<string, PersonaEmpathyMap>
  >({});
  const [generatingEmpathyFor, setGeneratingEmpathyFor] = React.useState<
    string | null
  >(null);
  const [approvedPersonaIds, setApprovedPersonaIds] = React.useState<
    Set<string>
  >(new Set());
  const [isGeneratingPersona, setIsGeneratingPersona] = React.useState(false);

  // ── Restore empathy maps from DB (persona.empathyMap field) on simulation load ──
  React.useEffect(() => {
    if (!currentSimulation) return;
    const restoredMaps: Record<string, PersonaEmpathyMap> = {};
    const restoredApproved = new Set<string>();

    for (const persona of currentSimulation.personas) {
      // Check if the persona has empathyMap data stored from DB
      const em = (persona as any).empathyMap;
      if (em && typeof em === 'object' && em.says) {
        restoredMaps[persona.id] = em as PersonaEmpathyMap;
        restoredApproved.add(persona.id);
      }
    }

    if (Object.keys(restoredMaps).length > 0) {
      setEmpathyMaps(prev => ({ ...restoredMaps, ...prev }));
      setApprovedPersonaIds(prev => {
        const next = new Set(prev);
        restoredApproved.forEach(id => next.add(id));
        return next;
      });
    }
  }, [currentSimulation]);

  const handleGeneratePersona = async (segment: { id: string }) => {
    setIsGeneratingPersona(true);
    setMode("personas");
    try {
      const personaRes = await fetch(`/api/clusters/${segment.id}/persona`, {
        method: "POST"
      });
      if (personaRes.ok) {
        const data = await personaRes.json();
        if (data.persona) {
          addPersonas([data.persona]);
        }
      } else {
        alert("Failed to synthesize persona.");
      }
    } catch (e) {
      console.error(e);
      alert("Error synthesizing persona");
    } finally {
      setIsGeneratingPersona(false);
    }
  };



  /** Approve an empathy map and unlock the full persona profile */
  const handleApproveMap = React.useCallback((personaId: string) => {
    setApprovedPersonaIds((prev) => {
      const next = new Set(prev);
      next.add(personaId);
      return next;
    });
  }, []);

  /** Generate empathy map for a specific persona from their interview data */
  const handleGenerateEmpathyMap = React.useCallback(
    async (personaId: string) => {
      const persona = personas.find((p) => p.id === personaId);
      const messages = chatHistories[personaId];
      if (!persona || !messages || messages.length < 2) return;

      setGeneratingEmpathyFor(personaId);

      try {
        const response = await fetch("/api/empathy-map", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            persona,
            messages: messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            featureIdea: featureInput.idea,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate empathy map");
        }

        const data = await response.json();
        setEmpathyMaps((prev) => ({
          ...prev,
          [personaId]: data.empathyMap,
        }));
        
        // Auto-approve after generation
        handleApproveMap(personaId);
      } catch (err) {
        console.error("Empathy map generation failed:", err);
      } finally {
        setGeneratingEmpathyFor(null);
      }
    },
    [personas, chatHistories, featureInput.idea, handleApproveMap],
  );

  /** Handle clicking chat from persona detail panel */
  const handleStartChat = () => {
    if (selectedPersonaId) {
      setMode("solo-chat");
    }
  };

  /** Handle back from chat to graph */
  const handleBackToGraph = () => {
    setMode("graph");
  };

  /** Handle persona selection — auto-switch to chat mode */
  const handleSelectPersona = (personaId: string) => {
    selectPersona(personaId);
  };

  /** Navigate to solo-chat mode (used by empathy panel empty state) */
  const handleNavigateToChat = () => {
    setMode("solo-chat");
  };

  return (
    <div className="h-screen flex flex-col bg-transparent text-(--color-text) pt-16">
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
        {mode === "agent-selection" && (
          <div className="flex-1">
            <AgentSelectionPanel
              personas={personas}
              simulationId={currentSimulation.id}
            />
          </div>
        )}

        {/* ===================== GRAPH MODE ===================== */}
        {mode === "graph" && (
          <>
            {/* Graph takes up most of the space */}
            <div className={`flex-1 ${selectedPersona ? "mr-0" : ""}`}>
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
              <div className="w-[420px] bg-transparent overflow-y-auto py-4 pr-4">
                <PersonaDetailPanel
                  persona={selectedPersona}
                  index={selectedIndex}
                  onChat={handleStartChat}
                  onClose={() => selectPersona(null)}
                  onGenerateMap={handleGenerateEmpathyMap}
                  edges={graphEdges}
                  allPersonas={personas}
                />
              </div>
            )}

            {/* System Core detail sidebar */}
            {selectedPersonaId === "feature-center" && (
              <div className="w-[420px] bg-transparent overflow-y-auto py-4 pr-4">
                <SystemCoreDetailPanel
                  featureInput={featureInput}
                  agentCount={personas.length}
                  onClose={() => selectPersona(null)}
                />
              </div>
            )}
          </>
        )}

        {/* ===================== SOLO CHAT MODE ===================== */}
        {mode === "solo-chat" && (
          <>
            {/* Persona selector sidebar */}
            <div className="w-[350px] border-r border-(--color-border) flex flex-col bg-(--color-header-bg) backdrop-blur-md h-full">
              {/* Fixed Header */}
              <div className="px-6 py-6 border-b border-(--color-border)">
                <p className="text-[10px] text-(--color-primary) font-bold mb-1 flex items-center gap-2">
                  <Users className="w-3 h-3" />
                  Synthetic Users
                </p>
                <p className="text-[11px] text-(--color-text-muted)">
                  Select a user to begin 1:1 interview
                </p>
              </div>

              {/* Scrollable List */}
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                {personas.map((persona) => (
                  <button
                    key={persona.id}
                    onClick={() => selectPersona(persona.id)}
                    className={`
                      w-full flex items-center gap-3 px-6 py-4 text-left transition-all border-b border-(--color-border)
                      ${
                        selectedPersonaId === persona.id
                          ? "bg-(--color-primary)/5"
                          : "hover:bg-(--color-surface)"
                      }
                    `}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.pravatar.cc/150?u=${persona.id}`}
                      className="w-10 h-10 rounded-full object-cover border border-(--color-border)"
                      alt=""
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-(--color-text) truncate">
                        {persona.name}
                      </p>
                      <p className="text-[10px] text-(--color-text-muted)">
                        {persona.archetype}
                      </p>
                    </div>
                    {/* Chat indicator */}
                    {chatHistories[persona.id]?.length > 0 && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-(--color-primary)/20 flex items-center justify-center">
                        <span className="text-[8px] text-(--color-primary) font-bold">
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
                  onSendMessage={(content) =>
                    sendMessage(selectedPersona.id, content)
                  }
                  isChatting={isChatting === selectedPersona.id}
                  onBack={handleBackToGraph}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <p className="text-(--color-text-muted) text-sm mb-1">
                      Select a persona to start chatting
                    </p>
                    <p className="text-(--color-text-muted)/50 text-xs">
                      Choose from the sidebar →
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================== EMPATHY MAPPING MODE ===================== */}
        {mode === "empathy-mapping" && (
          <div className="flex-1">
            <EmpathyMappingPanel
              personas={personas}
              chatHistories={chatHistories}
              empathyMaps={empathyMaps}
              onGenerateMap={handleGenerateEmpathyMap}
              approvedPersonaIds={approvedPersonaIds}
              generatingForPersonaId={generatingEmpathyFor}
              onNavigateToChat={handleNavigateToChat}
            />
          </div>
        )}

        {/* ===================== CLUSTERS MODE ===================== */}
        {mode === "clusters" && (
          <div className="flex-1">
            <ClusterModulePanel
              simulationId={currentSimulation.id}
              personas={personas}
              chatHistories={chatHistories}
              onGeneratePersona={handleGeneratePersona}
            />
          </div>
        )}

        {/* ===================== PERSONAS (SYNTHETIC USERS) MODE ===================== */}
        {mode === "personas" && (
          <div className="flex-1">
            <SyntheticUserPanel
              personas={personas}
              onNavigateToSegments={() => setMode("clusters")}
              isGeneratingPersona={isGeneratingPersona}
            />
          </div>
        )}

        {/* ===================== STRATEGY MODE ===================== */}
        {mode === "strategy" && (
          <div className="flex-1">
            <StrategyModulePanel
              simulationId={currentSimulation.id}
              hasPersonas={personas.some((p) => p.role === "Synthesized Persona")}
            />
          </div>
        )}
      </div>
    </div>
  );
}
