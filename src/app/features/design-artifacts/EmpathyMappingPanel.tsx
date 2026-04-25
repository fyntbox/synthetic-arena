/**
 * EmpathyMappingPanel - Displays empathy maps for the synthetic users
 * 
 * Maps are generated ONLY after a user interview (solo-chat) is completed
 * for a specific persona. Each map is built exclusively from that persona's
 * interview data — not from all agents.
 */

'use client';

import React from 'react';
import { Persona, ChatMessage } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { 
  Brain, 
  Dna, 
  MessageSquare, 
  Zap, 
  Heart,
  Target,
  MousePointer2,
  ShieldAlert,
  Sparkles,
  MessageCircle,
  ArrowRight
} from 'lucide-react';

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
  onGenerateMap: (personaId: string) => void;
  onApproveMap: (personaId: string) => void;
  approvedPersonaIds: Set<string>;
  generatingForPersonaId: string | null;
  onNavigateToChat: () => void;
}

export function EmpathyMappingPanel({ 
  personas, 
  chatHistories, 
  empathyMaps,
  onGenerateMap,
  onApproveMap,
  approvedPersonaIds,
  generatingForPersonaId,
  onNavigateToChat,
}: EmpathyMappingPanelProps) {

  // Determine which personas have completed interviews (at least 2 messages = 1 exchange)
  const interviewedPersonas = personas.filter(
    p => (chatHistories[p.id]?.length ?? 0) >= 2
  );
  const uninterviewedPersonas = personas.filter(
    p => (chatHistories[p.id]?.length ?? 0) < 2
  );

  const hasAnyInterviews = interviewedPersonas.length > 0;

  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin">

      {/* ─── No Interviews Yet: Full Empty State ─── */}
      {!hasAnyInterviews && (
        <div className="flex flex-col items-center justify-center py-24 animate-fadeIn">
          <div className="w-24 h-24 rounded-3xl bg-indigo-500/10 border border-indigo-500/10 flex items-center justify-center mb-6">
            <MessageCircle className="w-12 h-12 text-indigo-400/60" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--color-text)] mb-2">No Interviews Completed</h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md text-center mb-8 leading-relaxed">
            Empathy maps are generated from real interview data. Conduct a 1:1 interview 
            with at least one synthetic user to unlock their empathy map.
          </p>
          <button
            onClick={onNavigateToChat}
            className="flex items-center gap-2.5 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/20"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Start Interview</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ─── Interviewed Personas: Show maps or generate buttons ─── */}
      {hasAnyInterviews && (
        <>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2">Empathy Mapping</h2>
            <p className="text-[var(--color-text-muted)] text-sm text-balance">
              Deep dive into the mental models, fears, and aspirations of your synthetic users.
              Maps are generated from individual interview data.
            </p>
          </div>
          {/* Per-persona empathy maps */}
          <div className="space-y-8 mb-12">
            {interviewedPersonas.map((persona) => {
              const map = empathyMaps[persona.id];
              const isGenerating = generatingForPersonaId === persona.id;
              const messageCount = chatHistories[persona.id]?.length ?? 0;

              return (
                <div key={persona.id} className="animate-fadeIn">
                  <GlassCard className="p-6 border-[var(--color-border)] bg-[var(--color-card-bg)]">
                    {/* Persona Header */}
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--color-border)]">
                      <div className="flex items-center gap-4">
                        <img 
                          src={`https://i.pravatar.cc/150?u=${persona.id}`} 
                          alt={persona.name} 
                          className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/30" 
                        />
                        <div>
                          <h3 className="font-semibold text-[var(--color-text)]">{persona.name}</h3>
                          <p className="text-xs text-[var(--color-text-muted)]">{persona.archetype}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          <MessageSquare className="w-3 h-3 text-emerald-400" />
                          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                            {messageCount} messages
                          </span>
                        </div>

                        {!map && !isGenerating && (
                          <button
                            onClick={() => onGenerateMap(persona.id)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-500/20"
                          >
                            <Brain className="w-3.5 h-3.5" />
                            <span>Generate Map</span>
                          </button>
                        )}

                        {isGenerating && (
                          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600/50 text-white text-xs font-semibold">
                            <LoadingSpinner size="sm" />
                            <span>Analyzing...</span>
                          </div>
                        )}

                        {map && !approvedPersonaIds.has(persona.id) && (
                          <button
                            onClick={() => onApproveMap(persona.id)}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all shadow-lg shadow-emerald-500/20"
                          >
                            <Target className="w-3.5 h-3.5" />
                            <span>Approve & Unlock Persona</span>
                          </button>
                        )}

                        {map && approvedPersonaIds.has(persona.id) && (
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                            <Target className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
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
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                          <EmpathyQuadrant
                            title="Says"
                            icon={<MessageSquare className="w-3.5 h-3.5 text-indigo-400" />}
                            items={map.says}
                            borderColor="border-indigo-500/20"
                            textColor="text-indigo-400"
                            italic
                          />
                          <EmpathyQuadrant
                            title="Thinks"
                            icon={<Brain className="w-3.5 h-3.5 text-violet-400" />}
                            items={map.thinks}
                            borderColor="border-violet-500/20"
                            textColor="text-violet-400"
                          />
                          <EmpathyQuadrant
                            title="Does"
                            icon={<MousePointer2 className="w-3.5 h-3.5 text-pink-400" />}
                            items={map.does}
                            borderColor="border-pink-500/20"
                            textColor="text-pink-400"
                          />
                          <EmpathyQuadrant
                            title="Feels"
                            icon={<Heart className="w-3.5 h-3.5 text-amber-400" />}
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
                              <h4 className="text-[10px] uppercase tracking-[0.2em] text-red-400 font-bold">Pains</h4>
                            </div>
                            <div className="space-y-2">
                              {map.pains.map((pain, i) => (
                                <div key={i} className="px-3 py-2.5 rounded-lg bg-red-500/5 border border-red-500/10 text-xs text-white/65 leading-relaxed">
                                  {pain}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                              <h4 className="text-[10px] uppercase tracking-[0.2em] text-emerald-400 font-bold">Gains</h4>
                            </div>
                            <div className="space-y-2">
                              {map.gains.map((gain, i) => (
                                <div key={i} className="px-3 py-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-xs text-white/65 leading-relaxed">
                                  {gain}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : !isGenerating ? (
                      /* Map not yet generated — prompt */
                      <div className="flex flex-col items-center justify-center py-10 text-center">
                        <p className="text-sm text-white/30 mb-1">Interview completed</p>
                        <p className="text-xs text-white/20">Click "Generate Map" to build the empathy map from this interview.</p>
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
                <h3 className="text-xs font-mono text-white/30 tracking-widest uppercase">
                  Awaiting Interview
                </h3>
                <div className="flex-1 h-px bg-white/5" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {uninterviewedPersonas.map((persona) => (
                  <GlassCard key={persona.id} className="p-4 border-white/5 bg-[#0d0d0d]/50 opacity-60">
                    <div className="flex items-center gap-3">
                      <img 
                        src={`https://i.pravatar.cc/150?u=${persona.id}`} 
                        alt={persona.name} 
                        className="w-10 h-10 rounded-full object-cover border border-white/10 grayscale" 
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white/50 truncate">{persona.name}</p>
                        <p className="text-[10px] text-white/25">{persona.archetype}</p>
                      </div>
                      <div className="px-2 py-1 rounded-md bg-white/5 border border-white/5">
                        <span className="text-[9px] font-mono text-white/25 uppercase tracking-wider">No Interview</span>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
              <p className="text-xs text-white/20 mt-3 text-center">
                Switch to <button onClick={onNavigateToChat} className="text-indigo-400/60 hover:text-indigo-400 transition-colors underline underline-offset-2">Solo Chat</button> to interview these personas.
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
  title, icon, items, borderColor, textColor, italic 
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
        <h4 className={`text-[10px] uppercase tracking-[0.2em] ${textColor} font-bold`}>{title}</h4>
      </div>
      <ul className="space-y-2">
        {items.map((point, i) => (
          <li 
            key={i} 
            className={`text-xs text-white/55 leading-relaxed border-l ${borderColor} pl-3 ${italic ? 'italic' : ''}`}
          >
            {italic ? `"${point}"` : point}
          </li>
        ))}
      </ul>
    </div>
  );
}
