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
  UserPlus
} from 'lucide-react';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';

interface SyntheticUserPanelProps {
  personas: Persona[];
}

export function SyntheticUserPanel({ personas }: SyntheticUserPanelProps) {
  const [selectedPersona, setSelectedPersona] = React.useState<Persona | null>(null);
  const [collectivePersona, setCollectivePersona] = React.useState<any | null>(null);
  const [isGeneratingCollective, setIsGeneratingCollective] = React.useState(false);

  const handleGenerateCollective = () => {
    setIsGeneratingCollective(true);
    // Simulate LLM synthesis of all personas
    setTimeout(() => {
      setCollectivePersona({
        name: "The Ideal Composite User",
        archetype: "Synthesized Representative",
        background: "A data-driven composite representing the combined demographic and psychographic intersections of the entire synthetic cluster.",
        goals: ["Efficiency at scale", "Seamless cross-platform integration", "Predictable ROI"],
        frustrations: ["High friction onboarding", "Lack of transparency", "Cost without value"],
        traits: ["Cautious but data-driven", "Value-oriented", "Efficiency-seeking"]
      });
      setIsGeneratingCollective(false);
    }, 2000);
  };
  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Synthetic Users</h2>
          <p className="text-white/40 text-sm text-balance">High-fidelity personas derived from empathy mapping and behavioral analysis.</p>
        </div>
        
        <button
          onClick={handleGenerateCollective}
          disabled={isGeneratingCollective || !!collectivePersona}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {isGeneratingCollective ? (
            <>
              <LoadingSpinner size="sm" />
              <span>Synthesizing Cluster...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Collective Persona</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 pb-20">
        {personas.map((persona) => (
          <GlassCard 
            key={persona.id} 
            className="flex flex-col border-white/5 bg-[#0d0d0d] overflow-hidden group cursor-pointer hover:border-indigo-500/30 transition-colors"
            onClick={() => setSelectedPersona(persona)}
          >
            <div className="h-24 bg-gradient-to-br from-indigo-500/20 to-violet-600/20 relative">
              <div className="absolute -bottom-10 left-6">
                <img 
                  src={`https://i.pravatar.cc/150?u=${persona.id}`} 
                  alt={persona.name} 
                  className="w-20 h-20 rounded-2xl object-cover border-4 border-[#0d0d0d] shadow-xl group-hover:scale-105 transition-transform" 
                />
              </div>
            </div>
            
            <div className="pt-12 p-6 flex-1 flex flex-col">
              <div className="mb-4">
                <h3 className="text-xl font-bold text-white">{persona.name}</h3>
                <p className="text-xs text-indigo-400 font-mono font-medium">{persona.age} · {persona.archetype}</p>
              </div>

              <p className="text-xs text-white/50 mb-6 leading-relaxed italic border-l-2 border-indigo-500/30 pl-3">
                {persona.personality}
              </p>

              <div className="space-y-5 mt-auto">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-3 h-3 text-emerald-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Key Goals</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {persona.goals.map((g, i) => (
                      <span key={i} className="px-2 py-1 rounded-md bg-emerald-500/5 text-[10px] text-emerald-400/80 border border-emerald-500/10">{g}</span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle className="w-3 h-3 text-pink-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Pain Points & Frustrations</h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {persona.frustrations.map((f, i) => (
                      <span key={i} className="px-2 py-1 rounded-md bg-pink-500/5 text-[10px] text-pink-400/80 border border-pink-500/10">{f}</span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5">
                  <div className="flex items-center gap-2 mb-2">
                    <History className="w-3 h-3 text-indigo-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-white/30 font-bold">Background</h4>
                  </div>
                  <p className="text-[11px] text-white/40 leading-relaxed">
                    {persona.background}
                  </p>
                </div>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
      {/* ===================== PERSONA DETAIL MODAL ===================== */}
      {selectedPersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-4">
                <img src={`https://i.pravatar.cc/150?u=${selectedPersona.id}`} className="w-12 h-12 rounded-xl object-cover" alt="" />
                <div>
                  <h3 className="text-xl font-bold text-white">{selectedPersona.name}</h3>
                  <p className="text-xs text-indigo-400 font-mono">{selectedPersona.archetype}</p>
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

      {/* ===================== COLLECTIVE PERSONA MODAL ===================== */}
      {collectivePersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-3xl border-violet-500/30 bg-[#0d0d0d] overflow-hidden flex flex-col shadow-[0_0_50px_rgba(139,92,246,0.15)] animate-fadeIn">
            <div className="p-8 border-b border-white/5 bg-gradient-to-r from-violet-600/10 to-indigo-600/10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white">Collective User Synthesis</h3>
                  <p className="text-xs text-violet-400 uppercase tracking-widest font-bold">Consolidated Archetype</p>
                </div>
              </div>
              <button 
                onClick={() => setCollectivePersona(null)}
                className="p-2 rounded-lg hover:bg-white/5 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8 max-h-[70vh] overflow-y-auto scrollbar-thin">
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-violet-400 font-bold mb-3">Executive Summary</h4>
                  <p className="text-sm text-white/70 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/5 italic">
                    "{collectivePersona.background}"
                  </p>
                </div>
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-emerald-400 font-bold mb-3">Aggregated Goals</h4>
                  <div className="space-y-2">
                    {collectivePersona.goals.map((g: string, i: number) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-xs text-white/80">
                        <Zap className="w-3 h-3 text-emerald-400" /> {g}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-pink-400 font-bold mb-3">Critical Pain Points</h4>
                  <div className="space-y-2">
                    {collectivePersona.frustrations.map((f: string, i: number) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-pink-500/5 border border-pink-500/10 text-xs text-white/80">
                        <AlertCircle className="w-3 h-3 text-pink-400" /> {f}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs uppercase tracking-widest text-indigo-400 font-bold mb-3">Dominant Traits</h4>
                  <div className="flex flex-wrap gap-2">
                    {collectivePersona.traits.map((t: string, i: number) => (
                      <span key={i} className="px-3 py-1.5 rounded-lg bg-indigo-500/10 text-[10px] text-indigo-300 font-bold border border-indigo-500/20 uppercase tracking-tighter">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-white/5 bg-white/[0.02] flex justify-end">
              <button 
                onClick={() => setCollectivePersona(null)}
                className="px-6 py-2.5 rounded-xl bg-white text-black text-sm font-bold hover:bg-white/90 transition-colors"
              >
                Close Synthesis
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

