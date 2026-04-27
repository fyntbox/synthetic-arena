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
  ArrowLeft,
  RefreshCw,
  Sparkles,
  Search,
  Compass
} from 'lucide-react';
import { motion } from 'framer-motion';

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
  { id: 'empathy-mapping', icon: <Brain className="w-4 h-4" />, label: 'Empathy Map', description: 'User mental models' },
  { id: 'clusters', icon: <Search className="w-4 h-4" />, label: 'User Segments', description: 'Insights and Groups' },
  { id: 'personas', icon: <UserCircle className="w-4 h-4" />, label: 'Personas', description: 'Synthetic user profiles' },
  { id: 'strategy', icon: <Compass className="w-4 h-4" />, label: 'Problem & Strategy', description: 'Problem statement and product direction' },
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
    <div className="flex items-center gap-1 bg-(--color-surface) rounded-[6px] p-1 border border-(--color-border) relative">
      {MODES.map((m) => (
        <button
          key={m.id}
          onClick={() => onModeChange(m.id)}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors duration-300 z-10
            ${mode === m.id
              ? 'text-(--color-bg)'
              : 'text-(--color-text-muted) hover:text-(--color-text)'
            }
          `}
          title={m.description}
        >
          {mode === m.id && (
            <motion.div
              layoutId="active-pill"
              className="absolute inset-0 bg-(--color-primary) rounded-[4px]"
              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
            />
          )}
          <span className="relative z-10 flex items-center gap-1.5">
            {m.icon}
            <span className="hidden sm:inline">{m.label}</span>
          </span>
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
    <div className="flex items-center justify-between px-4 py-3 border-b border-(--color-border) bg-(--color-bg)">
      {/* Left: Feature idea label + reset */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onReset}
          className="text-xs text-(--color-text-muted) hover:text-(--color-text) transition-all px-3 py-1.5 rounded-[6px] hover:bg-(--color-surface) border border-(--color-border) flex items-center gap-2 shrink-0 font-bold"
          title="Return to landing page"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2 min-w-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-(--color-text) truncate max-w-[200px] sm:max-w-[300px]">
              {featureIdea}
            </h2>
            <p className="text-[10px] text-(--color-text-muted) font-medium">
              Simulation Active • <span className={currentAgentCount < totalAgentCount ? "text-(--color-primary) font-bold" : ""}>{currentAgentCount}/{totalAgentCount} Agents Loaded</span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
      </div>
    </div>
  );
}
