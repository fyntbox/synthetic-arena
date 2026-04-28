"use client";

import React, { useState, useEffect } from "react";
import { GlassCard } from "../../components/ui/GlassCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Sparkles,
  AlertTriangle,
  Target,
  Briefcase,
  Lightbulb,
  Compass,
  TrendingUp,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  BookOpen,
  Layers,
  Star,
  FileBarChart,
  Download,
  Share2,
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────
interface StrategyGoal {
  id: string;
  type: "user" | "business";
  content: string;
}

interface StrategyOpportunity {
  id: string;
  content: string;
}

interface StrategyIdea {
  id: string;
  title: string;
  description: string;
}

interface StrategyPrinciple {
  id: string;
  content: string;
}

interface Strategy {
  id: string;
  title: string;
  problemStatement: string;
  priorities: string[];
  goals: StrategyGoal[];
  opportunities: StrategyOpportunity[];
  ideas: StrategyIdea[];
  principles: StrategyPrinciple[];
  createdAt: string;
}

interface StrategyModulePanelProps {
  simulationId: string;
  hasPersonas: boolean;
}

// ── Micro-component helpers ────────────────────────────────────────────────

function SectionHeader({
  icon,
  label,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <span className={`${accent}`}>{icon}</span>
      <h3 className="text-[13px] font-semibold text-(--color-text)">{label}</h3>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────
export function StrategyModulePanel({
  simulationId,
  hasPersonas,
}: StrategyModulePanelProps) {
  const [strategy, setStrategy] = useState<Strategy | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clusterCount, setClusterCount] = useState<number>(0);

  const loadClusterCount = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/simulations/${simulationId}/clusters`);
      if (res.ok) {
        const data = await res.json();
        setClusterCount((data.clusters ?? []).length);
      }
    } catch (e) {
      console.error(e);
    }
  }, [simulationId]);

  const loadStrategy = React.useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${simulationId}/strategy`);
      if (res.ok) {
        const data = await res.json();
        setStrategy(data.strategy ?? null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [simulationId]);

  // ── Load existing strategy + cluster count on mount ──
  useEffect(() => {
    loadStrategy();
    loadClusterCount();
  }, [loadStrategy, loadClusterCount]);

  const handleGenerate = async () => {
    if (!clusterCount) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/strategy/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setStrategy(data.strategy);
      } else {
        setError(data.error || "Failed to generate strategy.");
      }
    } catch (e) {
      console.error(e);
      setError("An unexpected error occurred.");
    } finally {
      setGenerating(false);
    }
  };

  // ── Loading skeleton ──
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm font-medium text-(--color-text-muted) animate-pulse">
          Loading Strategy...
        </p>
      </div>
    );
  }

  // ── Empty / prereq state ──
  if (!strategy) {
    const hasClusters = clusterCount > 0;
    const canGenerate = hasPersonas && hasClusters;
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn ">
        {/* Icon */}
        <div
          className={`w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 border transition-colors ${
            canGenerate
              ? "bg-(--color-primary)/10 border-(--color-primary)/20"
              : "bg-red-500/10 border-red-500/20"
          }`}
        >
          {canGenerate ? (
            <Compass className="w-12 h-12 text-(--color-primary)/50" />
          ) : (
            <AlertTriangle className="w-12 h-12 text-red-400/50" />
          )}
        </div>

        <h3 className="text-xl font-semibold text-(--color-text) mb-2">
          {canGenerate ? "Ready to Generate Strategy" : "Prerequisites Missing"}
        </h3>

        <p className="text-sm text-(--color-text-muted) max-w-md text-center mb-8 ">
          {canGenerate
            ? "The Strategy Module synthesizes user insights into a clear product direction — problem statement, goals, opportunities, solution ideas, and design principles."
            : "To generate a strategy you need: User Segments (User Segments module) and Synthesized Personas (Personas module). Complete those first."}
        </p>

        {/* Prereq checklist */}
        <div className="flex flex-col gap-2 mb-8">
          <PrereqItem label="User Segments generated" met={hasClusters} />
          <PrereqItem label="Synthesized Personas created" met={hasPersonas} />
        </div>

        {error && (
          <p className="text-[13px] text-red-400 mb-4 max-w-md text-center">
            {error}
          </p>
        )}

        {canGenerate && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className={`px-8 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all ${
              !generating
                ? "bg-(--color-primary) text-(--color-bg) hover:opacity-90"
                : "bg-(--color-surface) text-(--color-text-muted) cursor-not-allowed opacity-50"
            }`}
          >
            {generating ? (
              <LoadingSpinner size="sm" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {generating ? "Generating Strategy..." : "Generate Strategy"}
            </span>
          </button>
        )}
      </div>
    );
  }

  // ── Strategy loaded — full view ──
  const userGoals = strategy.goals.filter((g) => g.type === "user");
  const businessGoals = strategy.goals.filter((g) => g.type === "business");

  return (
    <div className="flex-1 overflow-y-auto p-6 h-full scrollbar-thin animate-fadeIn">
      <div className=" space-y-6 pb-20">
        {/* ─── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2">
              {strategy.title}
              <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) rounded-full border border-(--color-border) text-(--color-text-muted)">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" /> High
                Confidence
              </span>
            </h2>
            <p className="text-[13px] text-(--color-text-muted) mt-1">
              Streamlined reporting for confident decisions
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex bg-(--color-bg) border border-(--color-border) rounded-lg p-1">
              <button className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) transition-colors">
                <Download className="w-4 h-4" />
              </button>
              <button className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) transition-colors">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="flex items-center gap-2 px-4 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-[13px] font-semibold text-(--color-text)"
            >
              {generating ? (
                <LoadingSpinner size="sm" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Regenerate Report
            </button>
          </div>
        </div>

        {error && (
          <p className="text-[13px] text-red-400 px-3 py-2 rounded-[6px] bg-red-500/10 border border-red-500/20">
            {error}
          </p>
        )}

        {/* ─── Executive Summary / Problem Statement ───────────────────── */}
        <GlassCard className="p-8 border-(--color-border) bg-(--color-card-bg) relative overflow-hidden">
          <div className="flex flex-col gap-8 items-start">
            <div className="flex-1">
              <SectionHeader
                icon={<BookOpen className="w-4 h-4" />}
                label="Executive Summary"
                accent="text-red-400"
              />
              <blockquote className="border-l-4 border-red-400/40 pl-6 py-2">
                <p className="text-lg font-medium text-(--color-text) italic leading-relaxed">
                  &quot;{strategy.problemStatement}&quot;
                </p>
              </blockquote>
            </div>
          </div>
        </GlassCard>

        {/* ─── Row 1: Goals & Opportunities (4 Columns) ────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
            <SectionHeader
              icon={<Target className="w-4 h-4" />}
              label="User Goals"
              accent="text-teal-400"
            />
            <ul className="space-y-3">
              {userGoals.map((goal, i) => (
                <li
                  key={goal.id}
                  className="flex items-start gap-3 text-[13px] text-(--color-text-secondary) "
                >
                  <span className="shrink-0 w-5 h-5 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-[13px] font-semibold text-teal-500 mt-0.5">
                    {i + 1}
                  </span>
                  {goal.content}
                </li>
              ))}
            </ul>
          </GlassCard>
          <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
            <SectionHeader
              icon={<Briefcase className="w-4 h-4" />}
              label="Business Goals"
              accent="text-indigo-400"
            />
            <ul className="space-y-3">
              {businessGoals.map((goal, i) => (
                <li
                  key={goal.id}
                  className="flex items-start gap-3 text-[13px] text-(--color-text-secondary) "
                >
                  <span className="shrink-0 w-5 h-5 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[13px] font-semibold text-indigo-500 mt-0.5">
                    {i + 1}
                  </span>
                  {goal.content}
                </li>
              ))}
            </ul>
          </GlassCard>
          <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) lg:col-span-2">
            <SectionHeader
              icon={<TrendingUp className="w-4 h-4" />}
              label="Opportunities"
              accent="text-amber-400"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {strategy.opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="flex items-start gap-3 p-3 rounded-[6px] bg-(--color-surface) border border-(--color-border)"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[13px] text-(--color-text-secondary) ">
                    {opp.content}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>

        {/* ─── Row 2: Solution Ideas ──────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb className="w-4 h-4 text-yellow-400" />
            <h3 className="text-[13px] font-semibold text-(--color-text) ">
              Solution Ideas
            </h3>
            <span className="ml-auto text-[13px] text-(--color-text-muted) font-medium">
              {strategy.ideas.length} ideas generated
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {strategy.ideas.map((idea, i) => (
              <GlassCard
                key={idea.id}
                className="p-6 border-(--color-border) bg-(--color-card-bg) flex flex-col gap-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <span className="shrink-0 w-8 h-8 rounded-lg bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center text-[13px] font-semibold text-(--color-primary)">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-(--color-text) leading-tight">
                        {idea.title}
                      </h4>
                    </div>
                  </div>
                </div>
                <p className="text-[13px] text-(--color-text-muted) leading-relaxed">
                  {idea.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Prereq item helper ──────────────────────────────────────────────────────
function PrereqItem({ label, met }: { label: string; met: boolean }) {
  return (
    <div
      className={`flex items-center gap-2 px-4 py-2 rounded-[6px] border text-[13px] font-medium ${
        met
          ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
          : "bg-red-500/10 border-red-500/20 text-red-400"
      }`}
    >
      <CheckCircle2 className="w-3.5 h-3.5" />
      {label}
      <span className="ml-auto font-semibold">{met ? "✓" : "✗"}</span>
    </div>
  );
}
