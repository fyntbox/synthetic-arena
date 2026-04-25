/**
 * SyntheticUserPanel - Displays detailed synthetic user profiles (Personas)
 */

'use client';

import React from 'react';
import { Persona } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { 
  Target, 
  AlertCircle, 
  Fingerprint, 
  Quote, 
  Zap, 
  Brain,
  History,
  Users,
  Sparkles,
  X,
  UserPlus,
  ArrowRight,
  Briefcase,
  ListChecks,
  Terminal
} from 'lucide-react';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

interface SyntheticUserPanelProps {
  personas: Persona[];
  approvedPersonaIds: Set<string>;
  onNavigateToEmpathy: () => void;
}

export function SyntheticUserPanel({ personas, approvedPersonaIds, onNavigateToEmpathy }: SyntheticUserPanelProps) {
  const [selectedPersona, setSelectedPersona] = React.useState<Persona | null>(null);

  const hasPersonas = personas.length > 0;

  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin bg-[var(--color-bg)]">
      {!hasPersonas ? (
        /* Empty State: No Personas at all */
        <div className="flex flex-col items-center justify-center py-32 animate-fadeIn">
          <div className="w-24 h-24 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6">
            <Users className="w-12 h-12 text-indigo-400/50" />
          </div>
          <h3 className="text-xl font-bold text-[var(--color-text)] mb-2">No Agents Generated</h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm text-center leading-relaxed">
            Please wait for the simulation engine to finalize synthetic user profiles.
          </p>
        </div>
      ) : (
        /* Grid of All Personas */
        <>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2">Synthetic Population</h2>
              <p className="text-[var(--color-text-muted)] text-sm">
                A diverse roster of AI-generated personas calibrated for your simulation logic.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)]">
              <Zap className="w-3 h-3 text-amber-400" />
              {personas.length} Agents Active
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 pb-20">
          {personas.map((persona) => {
            const isApproved = approvedPersonaIds.has(persona.id);
            
            return (
              <GlassCard 
                key={persona.id} 
                className={`flex flex-col border-[var(--color-border)] bg-[var(--color-card-bg)] overflow-hidden group cursor-pointer hover:border-indigo-500/40 transition-all duration-300 ${
                  isApproved ? 'ring-1 ring-indigo-500/20' : ''
                }`}
                onClick={() => setSelectedPersona(persona)}
              >
                <div className="h-24 bg-gradient-to-br from-indigo-500/10 to-violet-600/10 relative">
                  {isApproved && (
                    <div className="absolute top-3 right-3 px-2 py-1 rounded bg-indigo-500 text-[8px] font-bold text-white uppercase tracking-widest shadow-lg shadow-indigo-500/20 animate-pulse">
                      High Fidelity
                    </div>
                  )}
                  <div className="absolute -bottom-10 left-6">
                    <img 
                      src={`https://i.pravatar.cc/150?u=${persona.id}`} 
                      alt={persona.name} 
                      className="w-20 h-20 rounded-2xl object-cover border-4 border-[var(--color-card-bg)] shadow-xl group-hover:scale-105 transition-transform" 
                    />
                  </div>
                </div>
                
                <div className="pt-12 p-6 flex-1 flex flex-col">
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-[var(--color-text)]">{persona.name}</h3>
                    <p className="text-[10px] text-indigo-500 font-mono font-bold mb-1 uppercase tracking-tight">{persona.age} · {persona.archetype}</p>
                    <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
                      <Briefcase className="w-3 h-3" />
                      {persona.role}
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--color-text-secondary)] mb-6 leading-relaxed line-clamp-3 italic border-l-2 border-indigo-500/20 pl-3">
                    {persona.personality}
                  </p>

                  <div className="space-y-4 mt-auto">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Target className="w-3 h-3 text-emerald-500" />
                        <h4 className="text-[9px] uppercase tracking-widest text-[var(--color-text-muted)] font-bold">Goals</h4>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {persona.goals.slice(0, 2).map((g, i) => (
                          <span key={i} className="px-1.5 py-0.5 rounded bg-emerald-500/5 text-[9px] text-emerald-500/80 border border-emerald-500/10 truncate max-w-[100px]">{g}</span>
                        ))}
                        {persona.goals.length > 2 && <span className="text-[9px] text-[var(--color-text-muted)]">+{persona.goals.length - 2}</span>}
                      </div>
                    </div>

                    <button className="w-full py-2 rounded-lg bg-[var(--color-surface)] hover:bg-indigo-500/10 text-[10px] font-bold text-indigo-500 transition-colors flex items-center justify-center gap-2">
                      View Profile <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
          </div>
        </>
      )}
      {/* ===================== PERSONA DETAIL MODAL ===================== */}
      {selectedPersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-4">
                <img src={`https://i.pravatar.cc/150?u=${selectedPersona.id}`} className="w-12 h-12 rounded-xl object-cover" alt="" />
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedPersona.name}</h3>
                  <p className="text-xs text-indigo-400 font-mono mb-1">{selectedPersona.archetype}</p>
                  <div className="flex items-center gap-1.5 text-[10px] text-white/40">
                    <Briefcase className="w-3 h-3" />
                    {selectedPersona.role}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedPersona(null)}
                className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-thin">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                      <Fingerprint className="w-3 h-3" /> Core Profile
                    </h4>
                    <p className="text-sm text-white/70 leading-relaxed italic border-l-2 border-indigo-500/30 pl-4">
                      "{selectedPersona.personality}"
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                      <Target className="w-3 h-3 text-emerald-400" /> Strategic Goals
                    </h4>
                    <ul className="space-y-2">
                      {selectedPersona.goals.map((g, i) => (
                        <li key={i} className="text-xs text-white/60 flex items-start gap-2">
                          <span className="w-1 h-1 rounded-full bg-emerald-500 mt-1.5" /> {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                      <History className="w-3 h-3 text-indigo-400" /> Detailed Background
                    </h4>
                    <p className="text-xs text-white/50 leading-relaxed">
                      {selectedPersona.background}
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                      <AlertCircle className="w-3 h-3 text-pink-400" /> Pain Points
                    </h4>
                    <ul className="space-y-2">
                      {selectedPersona.frustrations.map((f, i) => (
                        <li key={i} className="text-xs text-white/60 flex items-start gap-2">
                          <span className="w-1 h-1 rounded-full bg-pink-500 mt-1.5" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/5">
                <div className="space-y-6">
                  <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                    <ListChecks className="w-3 h-3 text-indigo-400" /> Key Responsibilities
                  </h4>
                  <div className="space-y-3">
                    {selectedPersona.responsibilities.map((r, i) => (
                      <div key={i} className="text-xs text-white/60 leading-relaxed border-l border-indigo-500/20 pl-4">
                        {r}
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-6">
                  <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                    <Terminal className="w-3 h-3 text-emerald-400" /> Technical Interests
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedPersona.technicalInterests.map((t, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-lg bg-emerald-500/5 text-[10px] text-emerald-400/80 border border-emerald-500/10">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-white/5">
                <h4 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/30 font-bold mb-4">
                  <Brain className="w-3 h-3 text-violet-400" /> Behavioral Biases
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {selectedPersona.behavioralBiases.map((b, i) => (
                    <div key={i} className="p-3 rounded-xl bg-white/5 border border-white/5 text-[11px] text-white/70">
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
