/**
 * Allows switching between Graph view, Solo Chat, and Empathy Mapping.
 * Also provides Reset action.
 */

"use client";

import React from "react";
import { SimulationMode } from "../../lib/types";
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
  Compass,
  Workflow,
  FileBarChart,
  Wand2,
} from "lucide-react";
import { motion } from "framer-motion";

interface SimulationToolbarProps {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  onReset: () => void;
  isLoading: boolean;
  hasConversations: boolean;
  featureIdea: string;
  currentAgentCount: number;
  totalAgentCount: number;
  isDirectData?: boolean;
}

/** Mode configuration with icons and descriptions */
const MODES: Array<{
  id: SimulationMode;
  icon: React.ReactNode;
  label: string;
  description: string;
}> = [
  {
    id: "graph",
    icon: <Activity className="w-4 h-4" />,
    label: "Network",
    description: "Network visualization",
  },
  {
    id: "solo-chat",
    icon: <MessageSquare className="w-4 h-4" />,
    label: "User Interview",
    description: "1:1 research",
  },
  {
    id: "empathy-mapping",
    icon: <Brain className="w-4 h-4" />,
    label: "Empathy Map",
    description: "User mental models",
  },
  {
    id: "clusters",
    icon: <Search className="w-4 h-4" />,
    label: "User Segments",
    description: "Insights and Groups",
  },
  {
    id: "personas",
    icon: <UserCircle className="w-4 h-4" />,
    label: "Personas",
    description: "Synthetic user profiles",
  },
  {
    id: "strategy",
    icon: <Compass className="w-4 h-4" />,
    label: "Problem & Strategy",
    description: "Problem statement and product direction",
  },
  {
    id: "flows",
    icon: <RefreshCw className="w-4 h-4" />,
    label: "User Flow",
    description: "Logical User Journeys",
  },
  {
    id: "ia",
    icon: <Workflow className="w-4 h-4" />,
    label: "Structure",
    description: "Visual Structure",
  },
  {
    id: "design-prompts",
    icon: <Wand2 className="w-4 h-4" />,
    label: "Design Prompts",
    description: "AI-ready design briefs for Stitch, Figma, v0",
  },
];

/** Inline tab buttons — placed inside the Header center slot on desktop, or rendered in the mobile nav sheet */
export function SimulationToolbarTabs({
  mode,
  onModeChange,
  isDirectData = false,
}: {
  mode: SimulationMode;
  onModeChange: (mode: SimulationMode) => void;
  isDirectData?: boolean;
}) {
  const visibleModes = isDirectData
    ? MODES.filter((m) => m.id !== "graph" && m.id !== "solo-chat")
    : MODES;

  return (
    <div className="tabs-scroll bg-(--color-surface) rounded-[6px] p-1 border border-(--color-border) relative w-fit max-w-full">
      {visibleModes.map((m) => (
        <button
          key={m.id}
          onClick={() => onModeChange(m.id)}
          className={`
            relative flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-semibold transition-colors duration-300 z-10
            ${mode === m.id ? "text-(--color-bg)" : "text-(--color-text-muted) hover:text-(--color-text)"}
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
            {m.label}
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
  isDirectData = false,
}: SimulationToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-3 border-b border-(--color-border) bg-(--color-bg)">
      {/* Left: Back button + truncated feature idea */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <button
          onClick={onReset}
          className="text-[13px] text-(--color-text-muted) hover:text-(--color-text) transition-all px-2 sm:px-3 py-1.5 rounded-[6px] hover:bg-(--color-surface) border border-(--color-border) flex items-center gap-1.5 sm:gap-2 shrink-0 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Back</span>
        </button>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-(--color-text) truncate max-w-[130px] sm:max-w-[240px] md:max-w-[360px]">
            {featureIdea}
          </h2>
        </div>
      </div>

      {/* Right: Simulation active badge */}
      {isDirectData ? (
        <p className="text-[11px] sm:text-[12px] text-(--color-text-muted) font-medium flex items-center gap-1.5 sm:gap-2 bg-(--color-surface) px-2.5 sm:px-3 py-1.5 rounded-full border border-(--color-border) shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">Research Active • </span>
          <span className="font-semibold text-(--color-primary)">Direct Document Mode</span>
        </p>
      ) : (
        <p className="text-[11px] sm:text-[12px] text-(--color-text-muted) font-medium flex items-center gap-1.5 sm:gap-2 bg-(--color-surface) px-2.5 sm:px-3 py-1.5 rounded-full border border-(--color-border) shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">Simulation Active •{" "}</span>
          <span
            className={
              currentAgentCount < totalAgentCount
                ? "text-(--color-primary) font-semibold"
                : "font-semibold text-(--color-text)"
            }
          >
            {currentAgentCount}/{totalAgentCount} Agents
          </span>
        </p>
      )}
    </div>
  );
}
