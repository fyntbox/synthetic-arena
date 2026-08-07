"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Download,
  FileJson,
  RefreshCw,
  Wand2,
  Layout,
  MousePointer,
  Layers,
  Target,
  Palette,
  FileText,
  Monitor,
  Lock,
} from "lucide-react";
import { GlassCard } from "../../components/ui/GlassCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useSubscription } from "../../hooks/useSubscription";
import { PLAN_LIMITS, PlanType } from "../../lib/subscription";
import { UpgradeModal } from "../../components/ui/UpgradeModal";

interface ParsedBrief {
  overview: string;
  global_style: {
    typography: string;
    colors: string;
    spacing: string;
    component_style: string;
  };
  screens: Array<{ name: string; instruction: string }>;
  interaction_patterns: string[];
  final_prompt: string;
}

interface DesignPromptRecord {
  id: string;
  screenName: string;
  context: string;
  finalPrompt: string;
  metadata: Record<string, unknown>;
}

interface DesignPromptPanelProps {
  simulationId: string;
}

export function DesignPromptPanel({ simulationId }: DesignPromptPanelProps) {
  const [record, setRecord] = useState<DesignPromptRecord | null>(null);
  const [parsed, setParsed] = useState<ParsedBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { subscription, loading: subLoading } = useSubscription();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const planLimits = subscription?.plan ? PLAN_LIMITS[subscription.plan as PlanType] : PLAN_LIMITS['free'];
  const isLocked = !subLoading && !planLimits.advancedPrompts;

  /** Safely convert any value (including nested objects) to a display string */
  const safeStr = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    if (typeof val === "string") return val;
    if (typeof val === "number" || typeof val === "boolean") return String(val);
    if (typeof val === "object") {
      return Object.entries(val as Record<string, unknown>)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
    }
    return String(val);
  };

  const fetchPrompt = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/design-prompts/${simulationId}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      const first = data.prompts?.[0] ?? null;
      setRecord(first);
      if (first?.metadata) {
        setParsed(first.metadata as unknown as ParsedBrief);
      }
    } catch {
      setError("Failed to load design prompts");
    } finally {
      setLoading(false);
    }
  }, [simulationId]);

  useEffect(() => {
    fetchPrompt();
  }, [fetchPrompt]);

  const handleGenerate = async () => {
    if (isLocked) {
      setShowUpgradeModal(true);
      return;
    }
    try {
      setGenerating(true);
      setError(null);
      const res = await fetch("/api/design-prompts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Generation failed");
      }
      const data = await res.json();
      setRecord(data.prompt);
      setParsed(data.parsed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    const text = record?.finalPrompt || parsed?.final_prompt || "";
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(parsed, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `design-brief-${simulationId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportText = () => {
    const text = record?.finalPrompt || parsed?.final_prompt || "";
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `design-brief-${simulationId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-[13px] font-medium text-(--color-text-muted) animate-pulse">
          Loading Design Brief...
        </p>
      </div>
    );
  }

  // ── Generating ──────────────────────────────────────────────────────────
  if (generating) {
    return (
      <div className="flex flex-col items-center justify-center h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-[13px] font-medium text-(--color-text-muted) animate-pulse">
          Generating product design brief...
        </p>
        <p className="mt-2 text-[10px] text-(--color-text-muted)">
          This should complete in ~15 seconds
        </p>
      </div>
    );
  }

  // ── Empty state ──────────────────────────────────────────────────────────
  if (!record && !parsed) {
    return (
      <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center p-6">
        <div className="w-20 h-20 bg-(--color-primary)/10 rounded-2xl flex items-center justify-center mb-6 border border-(--color-primary)/20">
          <Wand2 className="w-10 h-10 text-(--color-primary)" />
        </div>
        <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2 mb-2">
          Design Prompt Generator
          <span className="text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) rounded-full border border-(--color-border) text-(--color-text-muted)">
            Stitch · Figma · v0
          </span>
        </h2>
        <p className="text-[13px] text-(--color-text-muted) mb-8 leading-relaxed">
          Generates one comprehensive, AI-ready design brief from your Personas,
          Strategy, User Flow, and all IA screens — ready to paste directly into
          Figma AI, Google Stitch, or v0.
        </p>

        <div className="grid grid-cols-3 gap-3 w-full mb-8">
          {[
            { icon: "👤", label: "Personas", desc: "Behavior + goals" },
            { icon: "🎯", label: "Strategy", desc: "Problem + priorities" },
            { icon: "🏗️", label: "All IA Screens", desc: "One unified brief" },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-lg border border-(--color-border) bg-(--color-surface) text-center"
            >
              <div className="text-xl mb-1">{item.icon}</div>
              <div className="text-[13px] font-semibold text-(--color-text)">
                {item.label}
              </div>
              <div className="text-[10px] text-(--color-text-muted)">
                {item.desc}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <p className="text-[13px] text-red-400 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 mb-4 w-full text-left">
            {error}
          </p>
        )}

        <button
          onClick={handleGenerate}
          className="bg-(--color-primary) text-(--color-bg) px-8 py-3 rounded-lg font-semibold flex items-center gap-2 hover:opacity-90 transition-all text-[13px]"
        >
          {isLocked ? <Lock className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {isLocked ? "Unlock Design Prompts" : "Generate Design Brief"}
        </button>
        <UpgradeModal 
          isOpen={showUpgradeModal} 
          onClose={() => setShowUpgradeModal(false)} 
          message="Upgrade to a paid plan to unlock AI-ready Design Prompt generation."
        />
      </div>
    );
  }

  // ── Full brief view ──────────────────────────────────────────────────────
  const brief = parsed;
  const screenCount = brief?.screens?.length ?? 0;

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin h-full bg-(--color-bg)">
      {/* ── Header bar ───────────────────────────────────────────────── */}
      <div className="px-8 py-6 flex items-center justify-between sticky top-0 bg-(--color-bg) z-10">
        <div>
          <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2">
            Design Prompt Generator
            <span className="text-[10px] font-medium px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full">
              Ready
            </span>
            {screenCount > 0 && (
              <span className="text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) border border-(--color-border) text-(--color-text-muted) rounded-full">
                {screenCount} Screens
              </span>
            )}
          </h2>
          <p className="text-[13px] text-(--color-text-muted) mt-0.5">
            Stitch · Figma AI · v0 — Full Product Prompt
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-(--color-bg) border border-(--color-border) rounded-lg p-1">
            <div className="relative group flex">
              <button
                onClick={handleExportJSON}
                className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) transition-colors"
              >
                <FileJson className="w-4 h-4" />
              </button>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-(--color-text) text-(--color-bg) text-[11px] font-medium rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                Export JSON
              </div>
            </div>
            <div className="relative group flex">
              <button
                onClick={handleExportText}
                className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-(--color-text) text-(--color-bg) text-[11px] font-medium rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                Export as text
              </div>
            </div>
          </div>
          <button
            onClick={handleGenerate}
            className="flex items-center gap-2 px-3 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-[13px] font-semibold text-(--color-text)"
          >
            {isLocked ? <Lock className="w-4 h-4 text-(--color-primary)" /> : <RefreshCw className="w-4 h-4" />}
            {isLocked ? "Locked" : "Regenerate"}
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-4 py-2 bg-(--color-primary) text-(--color-bg) rounded-lg hover:opacity-90 transition-all text-[13px] font-semibold"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" /> Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Copy Full Prompt
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Content ──────────────────────────────────────────────────── */}
      <div className="p-8 pt-0 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* ── Left Column: Overview, System, Screens ── */}
        <div className="space-y-6">
          {/* Product Overview */}
          {brief?.overview && (
            <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-blue-400" />
                <h4 className="text-[13px] font-semibold text-(--color-text)">
                  Product Overview
                </h4>
              </div>
              <p className="text-[13px] text-(--color-text-muted) leading-relaxed">
                {brief.overview}
              </p>
            </GlassCard>
          )}

          {/* Global Design Style */}
          {brief?.global_style && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-purple-400" />
                <h4 className="text-[13px] font-semibold text-(--color-text)">
                  Global Design Style
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: "Typography",
                    value: brief.global_style.typography,
                    color: "text-blue-400",
                  },
                  {
                    label: "Colors",
                    value: brief.global_style.colors,
                    color: "text-rose-400",
                  },
                  {
                    label: "Spacing",
                    value: brief.global_style.spacing,
                    color: "text-amber-400",
                  },
                  {
                    label: "Components",
                    value: brief.global_style.component_style,
                    color: "text-emerald-400",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-4 rounded-lg bg-(--color-card-bg) border border-(--color-border)"
                  >
                    <p
                      className={`text-[10px] font-semibold mb-2 ${item.color}`}
                    >
                      {item.label.toUpperCase()}
                    </p>
                    <p className="text-[13px] text-(--color-text-muted) leading-relaxed">
                      {safeStr(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Screens */}
          {brief?.screens && brief.screens.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Monitor className="w-4 h-4 text-indigo-400" />
                <h4 className="text-[13px] font-semibold text-(--color-text)">
                  Screen Instructions
                </h4>
                <span className="ml-auto text-[10px] text-(--color-text-muted)">
                  {brief.screens.length} screens
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {brief.screens.map((screen, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-3 p-4 rounded-lg bg-(--color-card-bg) border border-(--color-border)"
                  >
                    <div className="flex items-center gap-3">
                      <span className="shrink-0 w-8 h-8 rounded-lg bg-(--color-text)/5 border border-(--color-border) flex items-center justify-center text-[11px] font-semibold text-(--color-text) leading-none pt-[1px]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h5 className="text-[14px] font-semibold text-(--color-text) leading-tight">
                        {screen.name}
                      </h5>
                    </div>
                    <p className="text-[13px] text-(--color-text-muted) leading-relaxed">
                      {screen.instruction}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right Column: Final Prompt ── */}
        <div className="space-y-6 lg:sticky lg:top-24">
          {/* Final Prompt */}
          <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-(--color-primary)" />
                <h4 className="text-[13px] font-semibold text-(--color-text)">
                  Full Prompt Output
                </h4>
                <span className="text-[10px] font-medium px-2 py-0.5 bg-(--color-primary)/10 border border-(--color-primary)/20 text-(--color-primary) rounded-full">
                  Overview · Design System · Screens · Prompt
                </span>
              </div>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-(--color-text-muted) hover:text-(--color-primary) transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="relative">
              <div className="absolute top-0 left-0 w-1 h-full bg-(--color-primary) rounded-l-md" />
              <pre className="pl-5 text-[13px] text-(--color-text) whitespace-pre-wrap font-mono leading-relaxed bg-(--color-surface) rounded-md p-4 border border-(--color-border)">
                {record?.finalPrompt || brief?.final_prompt}
              </pre>
            </div>
          </GlassCard>

          {error && (
            <p className="text-[13px] text-red-400 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
              {error}
            </p>
          )}
        </div>
      </div>
      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)} 
        message="Upgrade to a paid plan to unlock AI-ready Design Prompt generation."
      />
    </div>
  );
}
