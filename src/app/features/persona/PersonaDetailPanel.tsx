/**
 * PersonaDetailPanel - Expanded detail view for a selected persona
 * 
 * Shows full persona information including goals, frustrations,
 * behavioral biases, and background. Appears as a slide-in panel.
 */

'use client';

import React from 'react';
import { Persona } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { PERSONA_COLORS } from '../../lib/constants';

interface PersonaDetailPanelProps {
  persona: Persona;
  index: number;
  onChat: () => void;
  onClose: () => void;
  edges?: any[];
  allPersonas?: Persona[];
}

export function PersonaDetailPanel({ persona, index, onChat, onClose, edges, allPersonas }: PersonaDetailPanelProps) {
  const color = PERSONA_COLORS[index % PERSONA_COLORS.length];

  const relevantEdges = edges?.filter(
    e => (e.source === persona.id || e.target === persona.id) && e.source !== 'feature-center' && e.target !== 'feature-center'
  ) || [];

  const relations = relevantEdges.map(e => {
    const isSource = e.source === persona.id;
    const otherId = isSource ? e.target : e.source;
    const otherPersona = allPersonas?.find(p => p.id === otherId);
    return {
      type: e.label,
      with: otherPersona?.name || 'Unknown',
      direction: isSource ? 'outgoing' : 'incoming'
    };
  });

  return (
    <div className="animate-slideLeft">
      <GlassCard className="p-5" glow={color.glow}>
        {/* Header with close button */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center shadow-lg overflow-hidden border-2"
              style={{ borderColor: color.bg }}
            >
              <img src={`https://i.pravatar.cc/150?u=${persona.id}`} alt={persona.name} className="w-full h-full object-cover" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{persona.name}</h3>
              <p className="text-sm text-white/40">{persona.age} · {persona.archetype}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/30 hover:text-white/60 transition-colors text-lg"
            aria-label="Close detail panel"
          >
            ✕
          </button>
        </div>

        {/* Background */}
        <p className="text-sm text-white/60 mb-4 leading-relaxed">{persona.background}</p>

        {/* Tech Comfort */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-white/40 mb-1.5">
            <span>Tech Comfort</span>
            <span className="font-mono">{persona.techComfort}/10</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${persona.techComfort * 10}%`,
                background: `linear-gradient(90deg, ${color.bg}, ${color.bg}88)`,
              }}
            />
          </div>
        </div>

        {/* Goals */}
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">🎯 Goals</h4>
          <div className="space-y-1.5">
            {persona.goals.map((goal, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-white/70">
                <span className="mt-1 w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: color.bg }} />
                {goal}
              </div>
            ))}
          </div>
        </div>

        {/* Frustrations */}
        <div className="mb-4">
          <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">😤 Frustrations</h4>
          <div className="space-y-1.5">
            {persona.frustrations.map((frustration, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-red-300/70">
                <span className="mt-1 w-1 h-1 rounded-full bg-red-400 flex-shrink-0" />
                {frustration}
              </div>
            ))}
          </div>
        </div>

        {/* Behavioral Biases */}
        <div className="mb-5">
          <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">🧠 Behavioral Biases</h4>
          <div className="flex flex-wrap gap-1.5">
            {persona.behavioralBiases.map((bias, i) => (
              <span
                key={i}
                className="inline-block rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/50"
              >
                {bias}
              </span>
            ))}
          </div>
        </div>

        {/* Relationships */}
        {relations.length > 0 && (
          <div className="mb-5">
            <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">🤝 Network & Relations</h4>
            <div className="space-y-2">
              {relations.map((rel, i) => (
                <div key={i} className="flex items-center gap-3 text-sm bg-white/5 rounded-lg p-2 border border-white/5">
                  <div className="flex-1">
                    <span className="text-white/40 text-xs mr-2">{rel.direction === 'outgoing' ? '→' : '←'}</span>
                    <span className="text-white/80 font-medium capitalize">{rel.type.replace(/-/g, ' ')}</span>
                  </div>
                  <div className="text-white/60 text-xs">
                    {rel.with}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chat button */}
        <button
          onClick={onChat}
          className="w-full rounded-xl py-2.5 text-sm font-semibold text-white transition-all hover:scale-[1.02] hover:shadow-lg"
          style={{
            background: `linear-gradient(135deg, ${color.bg}, ${color.bg}cc)`,
            boxShadow: `0 4px 20px ${color.glow}`,
          }}
        >
          💬 Start Interview
        </button>
      </GlassCard>
    </div>
  );
}
