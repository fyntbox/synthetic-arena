/**
 * Allows switching between Graph view, Solo Chat, and Empathy Mapping.
 * Also provides Reset action.
 */

'use client';

import React from 'react';
import { SimulationMode } from '../../lib/types';
import { 
  Activity, 
  MessageSquare, 
  Users, 
  UserCircle, 
  Brain, 
  BarChart3, 
  RefreshCw,
  Sparkles,
  Search
} from 'lucide-react';

interface SimulationToolbarProps {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  onReset: () => void;
  isLoading: boolean;
  hasConversations: boolean;
  featureIdea: string;
  currentAgentCount: number;
  totalAgentCount: number;
}

/** Mode configuration with icons and descriptions */
const MODES: Array<{ id: SimulationMode; icon: React.ReactNode; label: string; description: string }> = [
  { id: 'graph', icon: <Activity className="w-4 h-4" />, label: 'Network', description: 'Network visualization' },
  { id: 'solo-chat', icon: <MessageSquare className="w-4 h-4" />, label: 'User Interview', description: '1:1 research' },
  { id: 'empathy-mapping', icon: <Brain className="w-4 h-4" />, label: 'Empathy Mapping', description: 'User mental models' },
  { id: 'personas', icon: <UserCircle className="w-4 h-4" />, label: 'Personas', description: 'Synthetic user profiles' },
];

/** Inline tab buttons — designed to be placed inside the Header center slot */
export function SimulationToolbarTabs({
  mode,
  onModeChange,
}: {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
}) {
  return (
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
  );
}

export function SimulationToolbar({
  mode,
  onModeChange,
  onReset,
  isLoading,
  hasConversations,
  featureIdea,
  currentAgentCount,
  totalAgentCount,
}: SimulationToolbarProps) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-white/[0.02]">
      {/* Left: Feature idea label + reset */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <Brain className="w-5 h-5 text-indigo-400" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate max-w-[200px] sm:max-w-[300px]">
              {featureIdea}
            </h2>
            <p className="text-[10px] text-white/30">
              Simulation Active • <span className={currentAgentCount < totalAgentCount ? "text-indigo-400" : ""}>{currentAgentCount}/{totalAgentCount} Agents Loaded</span>
            </p>
          </div>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-white/40 hover:text-white/70 transition-colors px-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-1.5 flex-shrink-0"
          title="Start new simulation"
        >
          <RefreshCw className="w-3 h-3" />
          <span>New</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
      </div>
    </div>
  );
}
