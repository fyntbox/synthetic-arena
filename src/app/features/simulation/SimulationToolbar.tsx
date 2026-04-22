/**
 * SimulationToolbar - Mode switcher toolbar for the simulation view
 * 
 * Allows switching between Graph view, Solo Chat, Focus Group, and Insights.
 * Also provides Reset and Generate Insights actions.
 */

'use client';

import React from 'react';
import { SimulationMode } from '../../lib/types';

interface SimulationToolbarProps {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  onReset: () => void;
  onGenerateInsights: () => void;
  isLoading: boolean;
  hasConversations: boolean;
  featureIdea: string;
}

/** Mode configuration with icons and descriptions */
const MODES: Array<{ id: SimulationMode; icon: string; label: string; description: string }> = [
  { id: 'graph', icon: '🔮', label: 'Graph', description: 'Explore personas' },
  { id: 'solo-chat', icon: '💬', label: 'Interview', description: '1:1 chat' },
  { id: 'focus-group', icon: '👥', label: 'Focus Group', description: 'Group discussion' },
  { id: 'insights', icon: '📊', label: 'Insights', description: 'Analysis' },
];

export function SimulationToolbar({
  mode,
  onModeChange,
  onReset,
  onGenerateInsights,
  isLoading,
  hasConversations,
  featureIdea,
}: SimulationToolbarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-white/[0.02]">
      {/* Left: Feature idea label + reset */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-lg">🧠</span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate max-w-[200px] sm:max-w-[300px]">
              {featureIdea}
            </h2>
            <p className="text-[10px] text-white/30">Simulation Active</p>
          </div>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-white/30 hover:text-white/60 transition-colors px-2 py-1 rounded-lg hover:bg-white/5 flex-shrink-0"
          title="Start new simulation"
        >
          ↺ New
        </button>
      </div>

      {/* Center: Mode switcher */}
      <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1 border border-white/5">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onModeChange(m.id)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
              ${mode === m.id
                ? 'bg-white/10 text-white shadow-sm'
                : 'text-white/40 hover:text-white/60 hover:bg-white/5'
              }
            `}
            title={m.description}
          >
            <span>{m.icon}</span>
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>

      {/* Right: Generate insights button */}
      <div className="flex items-center gap-2">
        {hasConversations && (
          <button
            onClick={onGenerateInsights}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/20 hover:border-amber-500/40 transition-all disabled:opacity-50"
          >
            ✨ Generate Insights
          </button>
        )}
      </div>
    </div>
  );
}
