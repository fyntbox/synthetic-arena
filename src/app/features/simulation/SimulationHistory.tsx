'use client';

import React from 'react';
import { Simulation } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { 
  History, 
  Trash2, 
  ArrowRight, 
  Brain, 
  Users, 
  Calendar,
  MessageSquare
} from 'lucide-react';

interface SimulationHistoryProps {
  simulations: Simulation[];
  onSelect: (simulation: Simulation) => void;
  onDelete: (id: string) => void;
}

export function SimulationHistory({ simulations, onSelect, onDelete }: SimulationHistoryProps) {
  if (simulations.length === 0) return null;

  return (
    <div className="w-full max-w-7xl mx-auto mt-12 mb-20 animate-fadeIn">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
          <History className="w-4 h-4 text-indigo-400" />
        </div>
        <h3 className="text-xs font-mono text-white/40 tracking-widest uppercase">04 / Simulation History</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {simulations.map((sim) => {
          const date = new Date(sim.createdAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          });

          // Calculate some stats
          const personaCount = sim.personas.length;
          const interviewCount = Object.keys(sim.chatHistories).length;

          return (
            <GlassCard 
              key={sim.id}
              className="group relative flex flex-col border-white/5 bg-white/[0.02] hover:bg-white/[0.04] transition-all duration-300 hover:border-indigo-500/30 overflow-hidden cursor-pointer"
              onClick={() => onSelect(sim)}
            >
              {/* Background Glow */}
              <div className="absolute -top-12 -right-12 w-24 h-24 bg-indigo-500/5 blur-3xl rounded-full transition-colors group-hover:bg-indigo-500/10" />

              <div className="p-6 flex flex-col h-full">
                {/* Header: Date & Action */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-[10px] font-mono text-white/30 uppercase tracking-wider">
                    <Calendar className="w-3 h-3" />
                    {date}
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(sim.id);
                    }}
                    className="p-2 rounded-lg hover:bg-red-500/10 text-white/20 hover:text-red-400 transition-colors cursor-pointer"
                    title="Delete simulation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Title/Idea */}
                <h4 className="text-sm font-semibold text-white/90 line-clamp-2 mb-4 leading-relaxed h-10">
                  {sim.featureInput.idea}
                </h4>

                {/* Agent Avatars List */}
                <div className="flex -space-x-2 mt-2 mb-4 overflow-hidden">
                  {sim.personas.slice(0, 5).map((p, i) => (
                    <div 
                      key={p.id} 
                      className="w-7 h-7 rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-surface)] flex items-center justify-center overflow-hidden transition-transform group-hover:translate-x-1"
                      style={{ transitionDelay: `${i * 50}ms` }}
                    >
                      <img src={`https://i.pravatar.cc/150?u=${p.id}`} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                  {sim.personas.length > 5 && (
                    <div className="w-7 h-7 rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-surface)] flex items-center justify-center text-[8px] font-bold text-white/40">
                      +{sim.personas.length - 5}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 mt-auto pt-4 border-t border-[var(--color-border)]">
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
                    <Users className="w-3 h-3 text-indigo-400/60" />
                    <span>{personaCount} Agents</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
                    <MessageSquare className="w-3 h-3 text-emerald-400/60" />
                    <span>{interviewCount} Interviews</span>
                  </div>
                </div>

                {/* Open Button Overlay (appears on hover) */}
                <div
                  className="mt-6 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold transition-all border border-indigo-500/20 cursor-pointer"
                >
                  <span>Launch Simulation</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
