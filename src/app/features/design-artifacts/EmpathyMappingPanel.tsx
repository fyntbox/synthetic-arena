/**
 * EmpathyMappingPanel - Displays empathy maps for the synthetic users
 *
 * Maps are generated ONLY after a user interview (solo-chat) is completed
 * for a specific persona. Each map is built exclusively from that persona's
 * interview data — not from all agents.
 */

"use client";

import React from "react";
import { Persona, ChatMessage } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Brain,
  MessageSquare,
  Zap,
  Heart,
  Target,
  MousePointer2,
  ShieldAlert,
  Sparkles,
  MessageCircle,
  ArrowRight,
} from "lucide-react";

/** Shape of a single persona's empathy map */
export interface PersonaEmpathyMap {
  says: string[];
  thinks: string[];
  does: string[];
  feels: string[];
  pains: string[];
  gains: string[];
}

interface EmpathyMappingPanelProps {
  personas: Persona[];
  chatHistories: Record<string, ChatMessage[]>;
  empathyMaps: Record<string, PersonaEmpathyMap>;
  onGenerateMap: (personaId: string) => Promise<void>;
  approvedPersonaIds: Set<string>;
  generatingForPersonaId: string | null;
  onNavigateToChat: () => void;
}

export function EmpathyMappingPanel({
  personas,
  chatHistories,
  empathyMaps,
  onGenerateMap,
  generatingForPersonaId,
  onNavigateToChat,
}: EmpathyMappingPanelProps) {
  const MIN_MESSAGES = 5;

  // Personas with ANY interaction
  const interactedPersonas = personas.filter(
    (p) => (chatHistories[p.id]?.length ?? 0) > 0,
  );

  const uninterviewedPersonas = personas.filter(
    (p) => (chatHistories[p.id]?.length ?? 0) === 0,
  );

  const hasAnyInterviews = interactedPersonas.length > 0;

  return (
    <div className={`p-6 h-full overflow-y-auto scrollbar-thin container mx-auto ${!hasAnyInterviews ? 'flex flex-col' : ''}`}>
      {/* ─── No Interviews Yet: Full Empty State ─── */}
      {!hasAnyInterviews && (
        <div className="flex-1 flex flex-col items-center justify-center animate-fadeIn">
          <div className="w-24 h-24 rounded-[6px] bg-(--color-primary)/5 border border-(--color-primary)/10 flex items-center justify-center mb-6">
            <MessageCircle className="w-12 h-12 text-(--color-primary)/40" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--color-text)] mb-2">
            No Interviews Completed
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md text-center mb-8 leading-relaxed">
            Empathy maps are the foundation of persona synthesis. Conduct at least 5 interviews (minimum {MIN_MESSAGES} messages each) to acquire the deep behavioral data needed to generate your population.
          </p>

          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/5 border border-red-500/10 mb-8">
            <span className="text-[12px] font-bold text-red-400">
              {interactedPersonas.length} / 5 Interviews Completed
            </span>
          </div>

          <button
            onClick={onNavigateToChat}
            className="btn-experience-primary px-6 py-3 text-sm"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Start Interview</span>
          </button>
        </div>
      )}

      {/* ─── Interviewed Personas: Show maps or generate buttons ─── */}
      {hasAnyInterviews && (
        <>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2">
              Empathy Map
            </h2>
            <p className="text-[var(--color-text-muted)] text-sm text-balance">
              Deep dive into the mental models, fears, and aspirations of your
              synthetic users. Maps are generated from individual interview data
              once enough information is acquired.
            </p>
          </div>
          {/* Per-persona empathy maps */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-12">
            {interactedPersonas.map((persona) => {
              const map = empathyMaps[persona.id];
              const isGenerating = generatingForPersonaId === persona.id;
              const messageCount = chatHistories[persona.id]?.length ?? 0;
              const hasEnoughData = messageCount >= MIN_MESSAGES;

              return (
                <div key={persona.id} className="animate-fadeIn">
                  <GlassCard className="p-6 border-[var(--color-border)] bg-[var(--color-card-bg)]">
                    {/* Persona Header */}
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--color-border)]">
                      <div className="flex items-center gap-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.pravatar.cc/150?u=${persona.id}`}
                          alt={persona.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/30"
                        />
                        <div>
                          <h3 className="font-semibold text-[var(--color-text)]">
                            {persona.name}
                          </h3>
                          <p className="text-xs text-[var(--color-text-muted)]">
                            {persona.archetype}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div
                          className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${hasEnoughData ? "bg-emerald-500/10 border-emerald-500/20" : "bg-amber-500/10 border-amber-500/20"}`}
                        >
                          <MessageSquare
                            className={`w-3 h-3 ${hasEnoughData ? "text-emerald-400" : "text-amber-400"}`}
                          />
                          <span
                            className={`text-[10px] font-bold ${hasEnoughData ? "text-emerald-400" : "text-amber-400"}`}
                          >
                            {messageCount} / {MIN_MESSAGES} messages
                          </span>
                        </div>

                        {!map && !isGenerating && hasEnoughData && (
                          <button
                            onClick={() => onGenerateMap(persona.id)}
                            className="btn-experience-primary px-4 py-2 text-xs"
                          >
                            <Brain className="w-3.5 h-3.5" />
                            <span>Generate Map</span>
                          </button>
                        )}

                        {!map && !isGenerating && !hasEnoughData && (
                          <button
                            onClick={onNavigateToChat}
                            className="flex items-center gap-2 px-4 py-2 rounded-[6px] bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold hover:bg-amber-500/20 transition-all"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Needs More Data</span>
                          </button>
                        )}

                        {isGenerating && (
                          <div className="flex items-center gap-2 px-4 py-2 rounded-[6px] bg-indigo-600/50 text-force-white text-xs font-semibold">
                            <LoadingSpinner size="sm" />
                            <span>Analyzing...</span>
                          </div>
                        )}

                        {map && (
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                            <Target className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-[10px] font-bold text-emerald-400">
                              Approved & Unlocked
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Map Content */}
                    {map ? (
                      <div className="animate-fadeIn">
                        {/* Says / Thinks / Does / Feels Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                          <EmpathyQuadrant
                            title="Says"
                            icon={
                              <MessageSquare className="w-3.5 h-3.5 text-(--color-primary)" />
                            }
                            items={map.says}
                            borderColor="border-(--color-border)"
                            textColor="text-(--color-text)"
                            italic
                          />
                          <EmpathyQuadrant
                            title="Thinks"
                            icon={
                              <Brain className="w-3.5 h-3.5 text-(--color-text-secondary)" />
                            }
                            items={map.thinks}
                            borderColor="border-(--color-border)"
                            textColor="text-(--color-text)"
                          />
                          <EmpathyQuadrant
                            title="Does"
                            icon={
                              <MousePointer2 className="w-3.5 h-3.5 text-pink-400" />
                            }
                            items={map.does}
                            borderColor="border-pink-500/20"
                            textColor="text-pink-400"
                          />
                          <EmpathyQuadrant
                            title="Feels"
                            icon={
                              <Heart className="w-3.5 h-3.5 text-amber-400" />
                            }
                            items={map.feels}
                            borderColor="border-amber-500/20"
                            textColor="text-amber-400"
                          />
                        </div>

                        {/* Pains / Gains */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-white/5">
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                              <h4 className="text-[10px]  text-red-400 font-bold">
                                Pains
                              </h4>
                            </div>
                            <div className="space-y-2">
                              {map.pains.map((pain, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2.5 rounded-[6px] bg-red-500/5 border border-red-500/10 text-xs text-[var(--color-text-secondary)] leading-relaxed"
                                >
                                  {pain}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                              <h4 className="text-[10px]  text-emerald-400 font-bold">
                                Gains
                              </h4>
                            </div>
                            <div className="space-y-2">
                              {map.gains.map((gain, i) => (
                                <div
                                  key={i}
                                  className="px-3 py-2.5 rounded-[6px] bg-emerald-500/5 border border-emerald-500/10 text-xs text-[var(--color-text-secondary)] leading-relaxed"
                                >
                                  {gain}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : !isGenerating && !hasEnoughData ? (
                      <div className="flex flex-col items-center justify-center py-10 text-center bg-amber-500/5 rounded-[6px] border border-dashed border-amber-500/20">
                        <Zap className="w-8 h-8 text-amber-500/40 mb-3" />
                        <p className="text-sm font-medium text-[var(--color-text)] mb-1">
                          Insufficient Interaction Data
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)] max-w-sm px-6">
                          We need at least {MIN_MESSAGES} messages to build a
                          reliable empathy map without hallucination. Currently
                          you have {messageCount}.
                        </p>
                        <button
                          onClick={onNavigateToChat}
                          className="mt-4 text-xs font-bold text-amber-500 hover:text-amber-400 flex items-center gap-1.5 transition-colors"
                        >
                          Continue Interview <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ) : !isGenerating ? (
                      /* Map not yet generated — prompt */
                      <div className="flex flex-col items-center justify-center py-10 text-center bg-indigo-500/5 rounded-[6px] border border-dashed border-indigo-500/20">
                        <Brain className="w-8 h-8 text-indigo-500/40 mb-3" />
                        <p className="text-sm font-medium text-[var(--color-text)] mb-1">
                          Data Acquired
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          Interview depth is sufficient ({messageCount}{" "}
                          messages). Click &quot;Generate Map&quot; to start analysis.
                        </p>
                      </div>
                    ) : null}
                  </GlassCard>
                </div>
              );
            })}
          </div>

          {/* ─── Uninterviewed Personas ─── */}
          {uninterviewedPersonas.length > 0 && (
            <div className="mb-12">
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-xs font-sans text-[var(--color-text-muted)] ">
                  Awaiting Interview
                </h3>
                <div className="flex-1 h-px bg-[var(--color-border)]" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {uninterviewedPersonas.map((persona) => (
                  <GlassCard
                    key={persona.id}
                    className="p-4 border-[var(--color-border)] bg-[var(--color-surface)] opacity-60"
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.pravatar.cc/150?u=${persona.id}`}
                        alt={persona.name}
                        className="w-10 h-10 rounded-full object-cover border border-[var(--color-border)] grayscale"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--color-text-muted)] truncate">
                          {persona.name}
                        </p>
                        <p className="text-[10px] text-[var(--color-text-muted)] opacity-50">
                          {persona.archetype}
                        </p>
                      </div>
                      <div className="px-2 py-1 rounded-md bg-[var(--color-border)] border border-[var(--color-border)]">
                        <span className="text-[9px] font-sans text-[var(--color-text-muted)]  tracking-wider">
                          No Interview
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-3 text-center">
                Switch to{" "}
                <button
                  onClick={onNavigateToChat}
                  className="text-indigo-400 hover:text-indigo-300 transition-colors underline underline-offset-2"
                >
                  Solo Chat
                </button>{" "}
                to interview these personas.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Reusable quadrant block for Says / Thinks / Does / Feels */
function EmpathyQuadrant({
  title,
  icon,
  items,
  borderColor,
  textColor,
  italic,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  borderColor: string;
  textColor: string;
  italic?: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h4 className={`text-[10px]  ${textColor} font-bold`}>{title}</h4>
      </div>
      <ul className="space-y-2">
        {items.map((point, i) => (
          <li
            key={i}
            className={`text-xs text-[var(--color-text-secondary)] leading-relaxed border-l ${borderColor} pl-3 ${italic ? "italic" : ""}`}
          >
            {italic ? <>&quot;{point}&quot;</> : point}
          </li>
        ))}
      </ul>
    </div>
  );
}
