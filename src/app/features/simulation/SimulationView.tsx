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
  GroupEmpathyMap,
} from "../design-artifacts/EmpathyMappingPanel";
import { SyntheticUserPanel } from "../design-artifacts/SyntheticUserPanel";
import { ClusterModulePanel } from "../design-artifacts/ClusterModulePanel";
import { StrategyModulePanel } from "../design-artifacts/StrategyModulePanel";
import { FlowsModulePanel } from "../design-artifacts/FlowsModulePanel";
import { IAModulePanel } from "../design-artifacts/IAModulePanel";
import { DesignPromptPanel } from "../design-artifacts/DesignPromptPanel";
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
    clearError,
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
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = React.useState(false);

  // ── Empathy Map State ──
  const [groupEmpathyMaps, setGroupEmpathyMaps] = React.useState<GroupEmpathyMap[]>([]);
  const [isGeneratingGroupEmpathy, setIsGeneratingGroupEmpathy] = React.useState(false);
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

  /** Generate cohort empathy maps from all completed 5-question agent interviews */
  const handleGenerateGroupEmpathyMaps = React.useCallback(
    async (targetMapCount?: number) => {
      // Find all personas that have at least 5 answered questions (user + assistant pairs)
      const completedInterviews = personas
        .map((persona) => {
          const msgs = chatHistories[persona.id] || [];
          const userCount = msgs.filter((m) => m.role === "user").length;
          const assistantCount = msgs.filter((m) => m.role === "assistant").length;
          const questionsAnswered = Math.min(userCount, assistantCount);
          return { persona, messages: msgs, questionsAnswered };
        })
        .filter((item) => item.questionsAnswered >= 5);

      if (completedInterviews.length < 5) {
        alert(
          `Empathy map synthesis requires at least 5 completed agent interviews (each with 5 questions answered). Currently completed: ${completedInterviews.length}/5.`
        );
        return;
      }

      setIsGeneratingGroupEmpathy(true);
      try {
        const response = await fetch("/api/empathy-map", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            interviews: completedInterviews.map((item) => ({
              persona: item.persona,
              messages: item.messages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
            })),
            featureIdea: featureInput.idea,
            numberOfMaps: targetMapCount,
          }),
        });

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to generate empathy maps");
        }

        const data = await response.json();
        if (data.empathyMaps && Array.isArray(data.empathyMaps)) {
          setGroupEmpathyMaps(data.empathyMaps);
        }
      } catch (err: any) {
        console.error("Group empathy maps generation failed:", err);
        alert(err.message || "Failed to generate empathy maps. Please try again.");
      } finally {
        setIsGeneratingGroupEmpathy(false);
      }
    },
    [personas, chatHistories, featureInput.idea]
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

  const isDirectData = Boolean(
    featureInput?.isDirectData ||
    (featureInput as any)?.dataSource === "upload" ||
    (currentSimulation as any)?.mode === "data_upload"
  );

  React.useEffect(() => {
    if (isDirectData && (mode === "graph" || mode === "solo-chat")) {
      setMode("empathy-mapping");
    }
  }, [isDirectData, mode, setMode]);

  return (
    <div className="h-screen flex flex-col bg-transparent text-(--color-text) pt-16">
      <Header>
        <SimulationToolbarTabs mode={mode} onModeChange={setMode} isDirectData={isDirectData} />
      </Header>
      {/* Top toolbar with mode switcher */}
      <SimulationToolbar
        mode={mode}
        onModeChange={setMode}
        onReset={resetSimulation}
        isLoading={isLoading}
        hasConversations={hasConversations}
        featureIdea={featureInput.idea}
        currentAgentCount={personas.filter(p => p.role !== "Synthesized Persona").length}
        totalAgentCount={featureInput.agentCount || 10}
        isDirectData={isDirectData}
      />

      {/* Error display */}
      {error && <ErrorBanner message={error} onDismiss={clearError} />}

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
            <div className="flex-1 min-w-0">
              <SimulationGraph
                personas={personas}
                selectedPersonaId={selectedPersonaId}
                onSelectPersona={handleSelectPersona}
                featureIdea={featureInput.idea}
                onGraphReady={setGraphEdges}
              />
            </div>

            {/* Detail sidebar — full-screen overlay on mobile, fixed sidebar on desktop */}
            {selectedPersona && (
              <>
                <div
                  className="fixed inset-0 z-[45] bg-(--color-overlay) md:hidden"
                  onClick={() => selectPersona(null)}
                />
                <div className="fixed inset-x-0 bottom-0 z-[46] md:relative md:inset-auto md:z-auto md:w-[420px] md:bg-transparent md:overflow-y-auto md:py-4 md:pr-4 bg-(--color-card-bg) rounded-t-2xl max-h-[85vh] overflow-y-auto md:max-h-none md:rounded-none animate-slideUp md:animate-none">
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
              </>
            )}

            {/* System Core detail sidebar */}
            {selectedPersonaId === "feature-center" && (
              <>
                <div
                  className="fixed inset-0 z-[45] bg-(--color-overlay) md:hidden"
                  onClick={() => selectPersona(null)}
                />
                <div className="fixed inset-x-0 bottom-0 z-[46] md:relative md:inset-auto md:z-auto md:w-[420px] md:bg-transparent md:overflow-y-auto md:py-4 md:pr-4 bg-(--color-card-bg) rounded-t-2xl max-h-[85vh] overflow-y-auto md:max-h-none md:rounded-none animate-slideUp md:animate-none">
                  <SystemCoreDetailPanel
                    featureInput={featureInput}
                    agentCount={personas.length}
                    onClose={() => selectPersona(null)}
                  />
                </div>
              </>
            )}
          </>
        )}

        {/* ===================== SOLO CHAT MODE ===================== */}
        {mode === "solo-chat" && (
          <>
            {/* Mobile: persona selector bottom sheet */}
            {isMobileSidebarOpen && (
              <>
                <div
                  className="fixed inset-0 z-[55] bg-(--color-overlay) md:hidden"
                  onClick={() => setIsMobileSidebarOpen(false)}
                />
                <div className="fixed bottom-0 left-0 right-0 z-[56] rounded-t-2xl border-t border-(--color-border) bg-(--color-header-bg) backdrop-blur-md max-h-[70vh] flex flex-col animate-slideUp md:hidden">
                  <div className="flex justify-center py-3">
                    <div className="w-10 h-1 rounded-full bg-white/20" />
                  </div>
                  <div className="px-6 pb-4 border-b border-(--color-border)">
                    <p className="text-[14px] text-(--color-primary) font-semibold mb-1 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Synthetic Users
                    </p>
                    <p className="text-[11px] text-(--color-text-muted)">Select a user to begin 1:1 interview</p>
                  </div>
                  <div className="flex-1 overflow-y-auto scrollbar-thin">
                    {personas.map((persona) => (
                      <button
                        key={persona.id}
                        onClick={() => { selectPersona(persona.id); setIsMobileSidebarOpen(false); }}
                        className={`w-full flex items-center gap-3 px-6 py-4 text-left transition-all border-b border-(--color-border) ${selectedPersonaId === persona.id ? "bg-(--color-primary)/5" : "hover:bg-(--color-surface)"
                          }`}
                      >
                        <img src={`https://i.pravatar.cc/150?u=${persona.id}`} className="w-10 h-10 rounded-full object-cover border border-(--color-border)" alt="" />
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-(--color-text) truncate">{persona.name}</p>
                          <p className="text-[10px] text-(--color-text-muted)">{persona.archetype}</p>
                        </div>
                        {chatHistories[persona.id]?.length > 0 && (
                          <div className="ml-auto w-4 h-4 rounded-full bg-(--color-primary)/20 flex items-center justify-center">
                            <span className="text-[8px] text-(--color-primary) font-medium">{chatHistories[persona.id].length}</span>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Desktop: fixed sidebar */}
            <div className="hidden md:flex w-[350px] border-r border-(--color-border) flex-col bg-(--color-header-bg) backdrop-blur-md h-full">
              <div className="px-6 py-6 border-b border-(--color-border)">
                <p className="text-[14px] text-(--color-primary) font-semibold mb-1 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Synthetic Users
                </p>
                <p className="text-[11px] text-(--color-text-muted)">Select a user to begin 1:1 interview</p>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                {personas.map((persona) => (
                  <button
                    key={persona.id}
                    onClick={() => selectPersona(persona.id)}
                    className={`w-full flex items-center gap-3 px-6 py-4 text-left transition-all border-b border-(--color-border) ${selectedPersonaId === persona.id ? "bg-(--color-primary)/5" : "hover:bg-(--color-surface)"
                      }`}
                  >
                    <img src={`https://i.pravatar.cc/150?u=${persona.id}`} className="w-10 h-10 rounded-full object-cover border border-(--color-border)" alt="" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-(--color-text) truncate">{persona.name}</p>
                      <p className="text-[10px] text-(--color-text-muted)">{persona.archetype}</p>
                    </div>
                    {chatHistories[persona.id]?.length > 0 && (
                      <div className="ml-auto w-4 h-4 rounded-full bg-(--color-primary)/20 flex items-center justify-center">
                        <span className="text-[8px] text-(--color-primary) font-medium">{chatHistories[persona.id].length}</span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat area */}
            <div className="flex-1 relative h-full flex flex-col overflow-hidden">
              {/* Mobile: floating button to open persona list */}
              <button
                onClick={() => setIsMobileSidebarOpen(true)}
                className="md:hidden absolute top-3 right-3 z-10 flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-[13px] font-semibold text-(--color-text-muted) hover:text-(--color-text) transition-all"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{selectedPersona ? selectedPersona.name : "Select User"}</span>
              </button>

              {selectedPersona ? (
                <ChatPanel
                  persona={selectedPersona}
                  personaIndex={selectedIndex}
                  messages={chatHistories[selectedPersona.id] || []}
                  onSendMessage={(content) => sendMessage(selectedPersona.id, content)}
                  isChatting={isChatting === selectedPersona.id}
                  onBack={handleBackToGraph}
                  onNavigateToEmpathyMap={() => setMode("empathy-mapping")}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-center pt-16 md:pt-0">
                  <div>
                    <p className="text-(--color-text-muted) text-sm mb-1">Select a persona to start chatting</p>
                    <p className="text-(--color-text-muted)/50 text-[13px] hidden md:block">Choose from the sidebar →</p>
                    <button
                      onClick={() => setIsMobileSidebarOpen(true)}
                      className="md:hidden mt-3 px-4 py-2 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-sm font-semibold text-(--color-text)"
                    >
                      Browse Users
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ===================== EMPATHY MAPPING MODE ===================== */}
        {mode === "empathy-mapping" && (
          <div className="flex-1 h-full overflow-hidden">
            <EmpathyMappingPanel
              personas={personas}
              chatHistories={chatHistories}
              empathyMaps={empathyMaps}
              groupEmpathyMaps={groupEmpathyMaps}
              onGenerateMap={handleGenerateEmpathyMap}
              onGenerateGroupMaps={handleGenerateGroupEmpathyMaps}
              isGeneratingGroupMaps={isGeneratingGroupEmpathy}
              approvedPersonaIds={approvedPersonaIds}
              generatingForPersonaId={generatingEmpathyFor}
              onNavigateToChat={(personaId) => {
                if (personaId) {
                  selectPersona(personaId);
                }
                setMode("solo-chat");
              }}
              isDirectData={isDirectData}
              simulationId={currentSimulation.id}
              onNavigateToSegments={() => setMode("clusters")}
              onPersonasCreated={(newPersonas) => addPersonas(newPersonas)}
              onGroupEmpathyMapsUpdated={(maps) => setGroupEmpathyMaps(maps)}
            />
          </div>
        )}

        {/* ===================== CLUSTERS MODE ===================== */}
        {mode === "clusters" && (
          <div className="flex-1 h-full overflow-hidden">
            <ClusterModulePanel
              simulationId={currentSimulation.id}
              chatHistories={chatHistories}
              onGeneratePersona={handleGeneratePersona}
              isDirectData={isDirectData}
            />
          </div>
        )}

        {/* ===================== PERSONAS (SYNTHETIC USERS) MODE ===================== */}
        {mode === "personas" && (
          <div className="flex-1 h-full overflow-hidden">
            <SyntheticUserPanel
              personas={personas}
              onNavigateToSegments={() => setMode("clusters")}
              isGeneratingPersona={isGeneratingPersona}
            />
          </div>
        )}

        {/* ===================== STRATEGY MODE ===================== */}
        {mode === "strategy" && (
          <div className="flex-1 h-full overflow-hidden">
            <StrategyModulePanel
              simulationId={currentSimulation.id}
              hasPersonas={personas.some((p) => p.role === "Synthesized Persona")}
            />
          </div>
        )}

        {/* ===================== FLOWS MODE ===================== */}
        {mode === "flows" && (
          <div className="flex-1 h-full overflow-hidden">
            <FlowsModulePanel simulationId={currentSimulation.id} />
          </div>
        )}

        {/* ===================== IA MODE ===================== */}
        {mode === "ia" && (
          <div className="flex-1 h-full overflow-hidden">
            <IAModulePanel simulationId={currentSimulation.id} />
          </div>
        )}

        {/* ===================== DESIGN PROMPTS MODE ===================== */}
        {mode === "design-prompts" && (
          <div className="flex-1 h-full overflow-hidden">
            <DesignPromptPanel simulationId={currentSimulation.id} />
          </div>
        )}
      </div>
    </div>
  );
}
