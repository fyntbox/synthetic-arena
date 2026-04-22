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
}

export function PersonaDetailPanel({ persona, index, onChat, onClose }: PersonaDetailPanelProps) {
  const color = PERSONA_COLORS[index % PERSONA_COLORS.length];

  return (
    <div className="animate-slideLeft">
      <GlassCard className="p-5" glow={color.glow}>
        {/* Header with close button */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-lg"
              style={{ background: `linear-gradient(135deg, ${color.bg}, ${color.bg}aa)` }}
            >
              {persona.avatar}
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
