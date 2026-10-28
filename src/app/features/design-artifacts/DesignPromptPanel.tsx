"use client";

import React, { useState, useEffect } from "react";
import { GlassCard } from "../../components/ui/GlassCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Palette,
  Layers,
  FileText,
  FileJson,
  Download,
  Grid,
  Type,
  ExternalLink,
  Loader2,
  Square,
  AlertTriangle,
} from "lucide-react";
import { PrereqItem } from "../../components/ui/PrereqItem";
import { sanitizeErrorMessage } from "../../lib/errors";

interface DesignPromptPanelProps {
  simulationId: string;
}

interface DesignBrief {
  overview?: string;
  global_style?: {
    typography?: string;
    colors?: string;
    spacing?: string;
    component_style?: string;
    border_radius?: string;
  };
  final_prompt?: string;
}

type TabKey = "prompt" | "typography" | "colors" | "spacing" | "radius" | "components";

function cleanStr(val: unknown): string {
  if (typeof val === "string") {
    return val
      .replace(/\*\*/g, "")
      .replace(/[\u2014\u2013]|--/g, ", ")
      .replace(/\s*,\s*,+/g, ", ")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }
  if (Array.isArray(val)) return val.map(cleanStr).join(", ");
  if (val && typeof val === "object") {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${cleanStr(v)}`)
      .join(" · ");
  }
  return "";
}

export function DesignPromptPanel({ simulationId }: DesignPromptPanelProps) {
  const [brief, setBrief] = useState<DesignBrief | null>(null);
  const [record, setRecord] = useState<any>(null);
  const [hasIA, setHasIA] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedAllColors, setCopiedAllColors] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("prompt");

  useEffect(() => {
    let isMounted = true;
    async function load() {
      if (!simulationId || simulationId === "undefined" || simulationId === "null") {
        if (isMounted) setLoading(false);
        return;
      }
      try {
        const [res, flowsRes] = await Promise.all([
          fetch(`/api/design-prompts/${simulationId}`),
          fetch(`/api/flows/${simulationId}`),
        ]);

        if (flowsRes.ok) {
          const flowsData = await flowsRes.json();
          const iaExists = Boolean(flowsData && flowsData.iaNodes && flowsData.iaNodes.length > 0);
          if (isMounted) setHasIA(iaExists);
        } else {
          if (isMounted) setHasIA(false);
        }

        if (!res.ok) {
          if (isMounted) {
            setRecord(null);
            setBrief(null);
          }
          return;
        }
        const data = await res.json();
        if (!isMounted) return;
        const recordObj = data.record || (data.prompts && data.prompts[data.prompts.length - 1]) || null;
        if (recordObj && recordObj.finalPrompt) {
          setRecord(recordObj);
          if (recordObj.metadata && typeof recordObj.metadata === "object") {
            setBrief(recordObj.metadata as DesignBrief);
          } else {
            setBrief({
              overview: recordObj.context,
              global_style: {
                typography: recordObj.userGoal,
                colors: recordObj.designStyle?.split("|")[0]?.trim(),
                component_style: recordObj.designStyle?.split("|")[1]?.trim(),
                spacing: "8pt baseline grid with 4px subgrid; 12-column responsive layout",
              },
              final_prompt: recordObj.finalPrompt,
            });
          }
        } else {
          setRecord(null);
          setBrief(null);
        }
      } catch (e: any) {
        console.warn("Failed to load design prompt or IA:", e);
        if (isMounted) {
          setRecord(null);
          setBrief(null);
          setHasIA(false);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, [simulationId]);

  const handleGenerate = async () => {
    if (!hasIA) return;
    try {
      setGenerating(true);
      setError(null);
      const res = await fetch("/api/design-prompts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Generation failed");
      }
      const data = await res.json();
      setRecord(data.record);
      setBrief(data.brief);
    } catch (e: any) {
      setError(sanitizeErrorMessage(e, "Failed to generate design prompt"));
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    const textToCopy = cleanStr(record?.finalPrompt || brief?.final_prompt || "");
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1800);
  };

  const handleCopyAllColors = () => {
    const formatted = colorSwatches
      .map((s) => `${s.name}: ${s.hex} (${s.role})`)
      .join("\n");
    navigator.clipboard.writeText(formatted);
    setCopiedAllColors(true);
    setTimeout(() => setCopiedAllColors(false), 2000);
  };

  const handleExportJSON = () => {
    const dataToExport = record?.metadata || brief || {};
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `design-system-${simulationId.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportText = () => {
    const textToExport = cleanStr(record?.finalPrompt || brief?.final_prompt || "");
    const blob = new Blob([textToExport], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `design-system-${simulationId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-[13px] font-medium text-(--color-text-muted) animate-pulse">
          Loading Design System...
        </p>
      </div>
    );
  }

  const hasContent = Boolean(record?.finalPrompt || brief?.final_prompt);

  if (!hasContent) {
    const canGenerate = hasIA;
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        {/* Icon */}
        <div
          className={`w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 border transition-colors ${
            canGenerate
              ? "bg-(--color-primary)/10 border-(--color-primary)/20"
              : "bg-red-500/10 border-red-500/20"
          }`}
        >
          {canGenerate ? (
            <Palette className="w-12 h-12 text-(--color-primary)/50" />
          ) : (
            <AlertTriangle className="w-12 h-12 text-red-400/50" />
          )}
        </div>

        <h3 className="text-xl font-semibold text-(--color-text) mb-2">
          {canGenerate ? "Ready to Generate Design & Prompt" : "Prerequisites Missing"}
        </h3>

        <p className="text-sm text-(--color-text-muted) max-w-md text-center mb-8">
          {canGenerate
            ? "Synthesize strategic UX research, User Flows, and Information Architecture into production design tokens and an AI UI master prompt for Figma AI, Google Stitch, or v0."
            : "To generate design prompts you need: Information Architecture (Structure module). Complete that first."}
        </p>

        {/* Prereq checklist */}
        <div className="flex flex-col gap-2 mb-8 w-full max-w-sm">
          <PrereqItem label="Information Architecture created" met={hasIA} />
        </div>

        {error && (
          <p className="text-[13px] text-red-400 mb-4 max-w-md text-center">
            {sanitizeErrorMessage(error)}
          </p>
        )}

        {canGenerate && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className={`px-8 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all cursor-pointer ${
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
              {generating ? "Generating Design & Prompt..." : "Generate Design & Prompt"}
            </span>
          </button>
        )}
      </div>
    );
  }

  // Visual Palette Swatches
  const colorSwatches = [
    { name: "Primary Brand", hex: "#FFFFFF", role: "High-contrast text, primary action foreground, core emphasis", bgClass: "bg-white", textClass: "text-black" },
    { name: "Obsidian Base", hex: "#0A0A0A", role: "Root canvas background, depth grounding, viewport canvas", bgClass: "bg-[#0A0A0A] border border-white/20", textClass: "text-white" },
    { name: "Surface Glass", hex: "rgba(255,255,255,0.04)", role: "Card backgrounds, panel containers, subtle translucent depth", bgClass: "bg-white/10 border border-white/15", textClass: "text-white" },
    { name: "Border Highlight", hex: "rgba(255,255,255,0.09)", role: "1px structural dividers, card perimeter outlines, subtle contrast", bgClass: "bg-white/20", textClass: "text-white" },
    { name: "Indigo Accent", hex: "#6366F1", role: "Active state indicators, primary focus highlights, IA module pills", bgClass: "bg-[#6366F1]", textClass: "text-white" },
    { name: "Cyan Accent", hex: "#06B6D4", role: "Data streams, secondary focus, telemetry status rings", bgClass: "bg-[#06B6D4]", textClass: "text-black" },
    { name: "Emerald Success", hex: "#10B981", role: "Validated workflows, high-confidence scores, audit confirmations", bgClass: "bg-[#10B981]", textClass: "text-black" },
    { name: "Amber Warning", hex: "#F59E0B", role: "Stage badges, attention required indicators, threshold warnings", bgClass: "bg-[#F59E0B]", textClass: "text-black" },
    { name: "Rose Danger", hex: "#EF4444", role: "Fallback triggers, critical conflict tags, destructive dialogs", bgClass: "bg-[#EF4444]", textClass: "text-white" },
  ];

  // Visual Spacing Scale
  const spacingScale = [
    { label: "4px", name: "Subgrid / Compact Padding", width: "w-4", usage: "Badge padding, tight icon gaps, micro margins" },
    { label: "8px", name: "Base Grid Unit", width: "w-8", usage: "Element spacing, button horizontal gaps, form field spacing" },
    { label: "16px", name: "Standard Container Padding", width: "w-16", usage: "Card interior padding, stack gaps, list item padding" },
    { label: "24px", name: "Section Gutter", width: "w-24", usage: "Multi-column layout gutters, major card spacing" },
    { label: "32px", name: "Panel Padding", width: "w-32", usage: "Top-level panel padding, dashboard section offsets" },
    { label: "48px", name: "Structural Layout Margin", width: "w-48", usage: "Hero section offsets, major view dividers" },
  ];

  // Visual Border Radius Scale
  const borderRadiusScale = [
    { label: "0px", token: "--radius-none", name: "Sharp / Flat", radiusClass: "rounded-none", usage: "Full-bleed data tables, structural dividers, split panels" },
    { label: "4px", token: "--radius-sm", name: "Subtle / Micro", radiusClass: "rounded-[4px]", usage: "Tooltips, micro tags, status dots, inline chips" },
    { label: "6px", token: "--radius-base", name: "Standard Control", radiusClass: "rounded-[6px]", usage: "Primary buttons, form text inputs, select dropdowns" },
    { label: "8px", token: "--radius-md", name: "Surface Card", radiusClass: "rounded-[8px]", usage: "Default glass cards, navigation menus, modal popovers" },
    { label: "12px", token: "--radius-lg", name: "Elevated Container", radiusClass: "rounded-[12px]", usage: "Interactive dashboards, decision nodes, strategy cards" },
    { label: "16px", token: "--radius-xl", name: "Feature Panel", radiusClass: "rounded-[16px]", usage: "Hero containers, modal bottom sheets, floating dialogs" },
    { label: "9999px", token: "--radius-full", name: "Pill / Circular", radiusClass: "rounded-full", usage: "Persona avatars, category filter pills, toggle sliders" },
  ];

  // Tabs navigation definition
  const tabList = [
    { id: "prompt" as TabKey, label: "Production Prompt", icon: Sparkles, desc: "AI master prompt for Figma AI, Stitch, v0" },
    { id: "typography" as TabKey, label: "Typography System", icon: Type, desc: "Scale, weights, line-heights, tracking" },
    { id: "colors" as TabKey, label: "Color Palette", icon: Palette, desc: "Curated HSL tokens, swatches & hex codes" },
    { id: "spacing" as TabKey, label: "Spacing & Grid", icon: Grid, desc: "8pt spatial rhythm & 12-column layout" },
    { id: "radius" as TabKey, label: "Border Radius", icon: Square, desc: "Corner curvature scale, tactile sharpness & tokens" },
    { id: "components" as TabKey, label: "Components", icon: Layers, desc: "Card anatomy, buttons, input bars, badges" },
  ];

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-thin bg-(--color-bg) font-sans animate-fadeIn">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 pb-20">

        {/* ─── TOP SECTION: Strategic Product UI Context ───────────────── */}
        <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <FileText className="w-4 h-4 text-(--color-primary)" />
                <h3 className="text-xl font-semibold text-(--color-text)">
                  Strategic Product UI Context
                </h3>
                <span className="text-[10px] font-medium px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full">
                  Synthesized
                </span>
              </div>
              <p className="text-[13px] text-(--color-text-secondary) leading-relaxed max-w-4xl">
                {cleanStr(brief?.overview) || "Enterprise UX interface calibrated for high-confidence user decision making and multi-agent synthesis."}
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex bg-(--color-bg) border border-(--color-border) rounded-lg p-1">
                <button
                  onClick={handleExportJSON}
                  title="Export JSON"
                  className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) hover:text-(--color-text) transition-colors cursor-pointer"
                >
                  <FileJson className="w-4 h-4" />
                </button>
                <button
                  onClick={handleExportText}
                  title="Export as Text"
                  className="p-1.5 hover:bg-(--color-surface) rounded-md text-(--color-text-muted) hover:text-(--color-text) transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="flex items-center gap-2 px-3.5 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-[13px] font-semibold text-(--color-text) cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-(--color-primary)" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </GlassCard>

        {/* ─── BELOW SECTION: Master-Detail Tabs Layout ────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

          {/* Left Column: Vertical Tabs */}
          <div className="md:col-span-4 lg:col-span-3 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-(--color-text-muted) font-semibold px-2 mb-2">
              Specification Tabs
            </p>
            {tabList.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${isActive
                      ? "bg-(--color-surface) border-(--color-primary) text-(--color-text) shadow-sm"
                      : "bg-(--color-card-bg) border-(--color-border) text-(--color-text-muted) hover:text-(--color-text) hover:border-(--color-border)/80"
                    }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 mt-0.5 ${isActive
                        ? "bg-(--color-primary) text-(--color-bg)"
                        : "bg-(--color-surface) text-(--color-text-muted)"
                      }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[13px] font-semibold leading-tight ${isActive ? "text-(--color-text)" : "text-(--color-text-secondary)"}`}>
                      {tab.label}
                    </p>
                    <p className="text-[11px] text-(--color-text-muted) mt-0.5 truncate">
                      {tab.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Tab Content Showcase */}
          <div className="md:col-span-8 lg:col-span-9">

            {/* 1. Production Prompt Tab */}
            {activeTab === "prompt" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-(--color-primary)" />
                    <h4 className="text-[14px] font-semibold text-(--color-text)">
                      Master Generative AI Prompt
                    </h4>
                    <span className="text-[10px] font-medium px-2 py-0.5 bg-(--color-primary)/10 text-(--color-primary) rounded-full">
                      Figma AI · Stitch · v0
                    </span>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-4 py-2 bg-(--color-primary) text-(--color-bg) rounded-lg hover:opacity-90 transition-all text-[12px] font-semibold cursor-pointer shadow-xs active:scale-95"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied Prompt!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Prompt</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="relative">
                  <div className="absolute top-0 left-0 w-1 h-full bg-(--color-primary) rounded-l-md" />
                  <pre className="pl-5 text-[12px] text-(--color-text) whitespace-pre-wrap font-mono leading-relaxed bg-(--color-surface) rounded-md p-4 border border-(--color-border) max-h-[65vh] overflow-y-auto scrollbar-thin">
                    {cleanStr(record?.finalPrompt || brief?.final_prompt)}
                  </pre>
                </div>
              </GlassCard>
            )}

            {/* 2. Typography System Tab (With Live Type Examples) */}
            {activeTab === "typography" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-6 animate-fadeIn">
                <div className="pb-3">
                  <div className="flex items-center gap-2">
                    <Type className="w-4 h-4 text-blue-400" />
                    <h4 className="text-[14px] font-semibold text-(--color-text)">
                      Typography System & Type Scale
                    </h4>
                  </div>
                  <p className="text-[12px] text-(--color-text-muted) mt-1">
                    {cleanStr(brief?.global_style?.typography) || "Inter sans-serif with geometric hierarchy, -0.01em tracking, and proportional line-heights."}
                  </p>
                </div>

                {/* Live Typographic Specimens */}
                <div className="space-y-5">
                  {/* Display Specimen */}
                  <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                    <div className="flex items-center justify-between text-[11px] font-mono text-(--color-text-muted) mb-2">
                      <span>DISPLAY · 20PX / SEMIBOLD 600</span>
                      <span>tracking: -0.01em · line-height: 28px</span>
                    </div>
                    <p className="text-[20px] font-semibold text-(--color-text) leading-tight">
                      The quick brown fox jumps over the lazy dog
                    </p>
                  </div>

                  {/* Heading 1 Specimen */}
                  <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                    <div className="flex items-center justify-between text-[11px] font-mono text-(--color-text-muted) mb-2">
                      <span>HEADING 1 · 16PX / SEMIBOLD 600</span>
                      <span>tracking: -0.005em · line-height: 24px</span>
                    </div>
                    <p className="text-[16px] font-semibold text-(--color-text) leading-snug">
                      Strategic Architecture & Multi-Agent Telemetry View
                    </p>
                  </div>

                  {/* Subheading Specimen */}
                  <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                    <div className="flex items-center justify-between text-[11px] font-mono text-(--color-text-muted) mb-2">
                      <span>SUBHEADING · 14PX / MEDIUM 500</span>
                      <span>tracking: normal · line-height: 20px</span>
                    </div>
                    <p className="text-[14px] font-medium text-(--color-text-secondary) leading-normal">
                      Deep behavioral segmentation extracted from participant interview transcripts
                    </p>
                  </div>

                  {/* Body Text Specimen */}
                  <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                    <div className="flex items-center justify-between text-[11px] font-mono text-(--color-text-muted) mb-2">
                      <span>BODY TEXT · 13PX / REGULAR 400</span>
                      <span>line-height: 20px leading-relaxed</span>
                    </div>
                    <p className="text-[13px] text-(--color-text-secondary) leading-relaxed">
                      Every insight is linked directly to source interview quotes, enabling researchers and engineers to verify synthesized models with complete provenance and confidence scoring.
                    </p>
                  </div>

                  {/* Monospace Caption Specimen */}
                  <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                    <div className="flex items-center justify-between text-[11px] font-mono text-(--color-text-muted) mb-2">
                      <span>MONOSPACE & CODE · 11PX / MEDIUM 500</span>
                      <span>letter-spacing: 0.02em</span>
                    </div>
                    <p className="text-[11px] font-mono text-(--color-primary) bg-(--color-bg) px-3 py-2 rounded-md border border-(--color-border) inline-block">
                      TOKEN_TYPOGRAPHY_FONT_FAMILY = &quot;Inter&quot;, sans-serif;
                    </p>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* 3. Color Palette Tab (With Live Color Swatches) */}
            {activeTab === "colors" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-6 animate-fadeIn">
                <div className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-400" />
                      <h4 className="text-[14px] font-semibold text-(--color-text)">
                        Curated Dark Mode Color Palette & Tokens
                      </h4>
                    </div>
                    <p className="text-[12px] text-(--color-text-muted) mt-1">
                      {cleanStr(brief?.global_style?.colors) || "Curated tokens optimized for high contrast, dark-mode readability, and accessible WCAG ratios."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAllColors}
                    className="self-start sm:self-auto shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-semibold border border-(--color-border) bg-(--color-surface) hover:bg-(--color-surface)/80 text-(--color-text) cursor-pointer transition-colors shadow-2xs"
                    title="Copy full color palette"
                  >
                    {copiedAllColors ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">Palette Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 opacity-70" />
                        <span>Copy Palette</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Swatches Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {colorSwatches.map((swatch, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border) flex flex-col justify-between hover:border-(--color-primary)/30 transition-colors shadow-2xs group/card"
                    >
                      <div>
                        {/* Live Color Block with 1-click copy */}
                        <div
                          onClick={() => handleCopyHex(swatch.hex)}
                          title={`Click to copy ${swatch.hex}`}
                          className={`w-full h-14 rounded-lg ${swatch.bgClass} flex items-center justify-center font-mono text-[11px] font-semibold mb-3 shadow-inner cursor-pointer transition-transform hover:scale-[1.01]`}
                        >
                          <span className={`${swatch.textClass} flex items-center gap-1.5`}>
                            {copiedHex === swatch.hex ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3 opacity-60 group-hover/card:opacity-100 transition-opacity" />
                                <span>{swatch.hex}</span>
                              </>
                            )}
                          </span>
                        </div>
                        <h5 className="text-[13px] font-semibold text-(--color-text) mb-1">
                          {swatch.name}
                        </h5>
                        <p className="text-[11px] text-(--color-text-muted) leading-relaxed mb-3">
                          {swatch.role}
                        </p>
                      </div>

                      <div className="pt-2 flex items-center justify-between border-t border-(--color-border)/40">
                        <code className="text-[11px] font-mono text-(--color-text-secondary)">
                          {swatch.hex}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyHex(swatch.hex)}
                          className="text-[11px] font-semibold text-(--color-primary) hover:underline flex items-center gap-1.5 px-2 py-1 rounded-[4px] hover:bg-(--color-card-bg) transition-colors cursor-pointer"
                          title={`Copy ${swatch.hex}`}
                        >
                          {copiedHex === swatch.hex ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Hex</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* 4. Spacing & Grid Tab (With Live Scale Bars) */}
            {activeTab === "spacing" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-6 animate-fadeIn">
                <div className="pb-3">
                  <div className="flex items-center gap-2">
                    <Grid className="w-4 h-4 text-amber-400" />
                    <h4 className="text-[14px] font-semibold text-(--color-text)">
                      8pt Baseline Spatial System & Grid
                    </h4>
                  </div>
                  <p className="text-[12px] text-(--color-text-muted) mt-1">
                    {cleanStr(brief?.global_style?.spacing) || "Mathematical 8pt spatial grid with 4px compact subgrid for predictable layout alignment."}
                  </p>
                </div>

                {/* Spacing Bars */}
                <div className="space-y-4">
                  {spacingScale.map((space, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border) flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] font-bold text-amber-400 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                            {space.label}
                          </span>
                          <span className="text-[13px] font-semibold text-(--color-text)">
                            {space.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-(--color-text-muted) mt-1">
                          {space.usage}
                        </p>
                      </div>

                      {/* Visual Spacer Bar */}
                      <div className="h-4 bg-amber-500/20 border border-amber-500/40 rounded-sm shrink-0" style={{ width: `${Math.max(16, (idx + 1) * 32)}px` }} />
                    </div>
                  ))}
                </div>

                {/* 12-Column Responsive Guide */}
                <div className="p-4 rounded-xl bg-(--color-surface) border border-(--color-border)">
                  <h5 className="text-[13px] font-semibold text-(--color-text) mb-2">
                    12-Column Responsive Layout Guidelines
                  </h5>
                  <div className="grid grid-cols-12 gap-2 text-center text-[10px] font-mono text-(--color-text-muted) my-3">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div key={i} className="py-2 rounded-sm bg-white/5 border border-white/10">
                        col
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-(--color-text-muted) mt-2">
                    Standard gutters: 24px · Horizontal page padding: 32px · Max content container: 1280px (max-w-7xl) centered.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* 5. Border Radius Tab */}
            {activeTab === "radius" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-6 animate-fadeIn">
                <div className="pb-3">
                  <div className="flex items-center gap-2">
                    <Square className="w-4 h-4 text-indigo-400" />
                    <h4 className="text-[14px] font-semibold text-(--color-text)">
                      Border Radius & Corner Curvature System
                    </h4>
                  </div>
                  <p className="text-[12px] text-(--color-text-muted) mt-1">
                    {cleanStr(brief?.global_style?.border_radius) || "Calibrated geometric corner curvature providing visual hierarchy from crisp micro-controls to floating glass cards."}
                  </p>
                </div>

                {/* Token Scale List with live shape specimens */}
                <div className="space-y-3">
                  <h5 className="text-[12px] font-semibold uppercase tracking-wider text-(--color-text-muted)">
                    Corner Curvature Token Scale
                  </h5>
                  <div className="grid grid-cols-1 gap-2.5">
                    {borderRadiusScale.map((r, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-(--color-surface) border border-(--color-border) flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Live Visual Shape Preview */}
                          <div
                            className={`w-10 h-10 shrink-0 bg-indigo-500/20 border-2 border-indigo-400 flex items-center justify-center text-[10px] font-mono font-bold text-indigo-300 ${r.radiusClass}`}
                          >
                            {r.label === "9999px" ? "pill" : r.label}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-semibold text-(--color-text)">
                                {r.name}
                              </span>
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-indigo-400">
                                {r.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-(--color-text-muted) mt-0.5">
                              {r.usage}
                            </p>
                          </div>
                        </div>

                        {/* Token name badge with 1-click copy */}
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`var(${r.token})`);
                            setCopiedHex(r.token);
                            setTimeout(() => setCopiedHex(null), 1200);
                          }}
                          className="px-2.5 py-1 rounded-md bg-black/20 hover:bg-black/40 border border-white/10 text-[11px] font-mono text-(--color-text-secondary) hover:text-white transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
                          title="Copy CSS variable"
                        >
                          {copiedHex === r.token ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 opacity-60" />
                          )}
                          <span>{r.token}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactive Specimens */}
                <div className="space-y-3 pt-2">
                  <h5 className="text-[12px] font-semibold uppercase tracking-wider text-(--color-text-muted)">
                    Component Curvature in Practice
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Micro Sharp 4px */}
                    <div className="p-4 rounded-[4px] bg-(--color-surface) border border-indigo-500/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold">
                          Sharp / 4px
                        </span>
                        <span className="text-[10px] text-(--color-text-muted)">sm</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-[4px] bg-indigo-500/10 border border-indigo-500/30 text-[11px] font-medium text-indigo-300">
                          Data Tag
                        </span>
                        <input
                          type="text"
                          readOnly
                          value="Sharp input box"
                          className="px-2.5 py-1 rounded-[4px] bg-(--color-bg) border border-(--color-border) text-[11px] text-(--color-text) flex-1"
                        />
                      </div>
                    </div>

                    {/* Surface Card 8px */}
                    <div className="p-4 rounded-[8px] bg-(--color-surface) border border-emerald-500/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                          Surface / 8px
                        </span>
                        <span className="text-[10px] text-(--color-text-muted)">md</span>
                      </div>
                      <div className="p-2.5 rounded-[8px] bg-(--color-card-bg) border border-(--color-border)">
                        <p className="text-[11px] text-(--color-text) font-medium">Standard Glass Card</p>
                        <p className="text-[10px] text-(--color-text-muted)">Default radius for panels and modals.</p>
                      </div>
                    </div>

                    {/* Elevated Widget 12px */}
                    <div className="p-4 rounded-[12px] bg-(--color-surface) border border-amber-500/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                          Elevated / 12px
                        </span>
                        <span className="text-[10px] text-(--color-text-muted)">lg</span>
                      </div>
                      <div className="p-2.5 rounded-[12px] bg-amber-500/10 border border-amber-500/20">
                        <p className="text-[11px] text-(--color-text) font-semibold">Decision Container</p>
                        <p className="text-[10px] text-(--color-text-muted)">High-visibility interactive nodes.</p>
                      </div>
                    </div>

                    {/* Pill Shape 9999px */}
                    <div className="p-4 rounded-full bg-(--color-surface) border border-purple-500/30 flex items-center justify-between px-5">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-purple-400 font-bold block">
                          Pill Full
                        </span>
                        <span className="text-[11px] text-(--color-text) font-semibold">Category Pill & Avatar</span>
                      </div>
                      <button className="px-3.5 py-1.5 rounded-full bg-purple-500 text-white text-[11px] font-bold shadow-xs">
                        Action
                      </button>
                    </div>
                  </div>
                </div>

                {/* CSS Tokens Copy Box */}
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-(--color-text-muted)">CSS Border Radius Tokens</span>
                    <button
                      type="button"
                      onClick={() => {
                        const tokens = `:root {\n  --radius-none: 0px;\n  --radius-sm: 4px;\n  --radius-base: 6px;\n  --radius-md: 8px;\n  --radius-lg: 12px;\n  --radius-xl: 16px;\n  --radius-full: 9999px;\n}`;
                        navigator.clipboard.writeText(tokens);
                        setCopiedHex("all-radius");
                        setTimeout(() => setCopiedHex(null), 1200);
                      }}
                      className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedHex === "all-radius" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedHex === "all-radius" ? "Copied" : "Copy CSS"}</span>
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono text-indigo-300 leading-relaxed overflow-x-auto">
{`:root {
  --radius-none: 0px;       /* flat edges & tabular grids */
  --radius-sm: 4px;         /* micro tags & tooltips */
  --radius-base: 6px;       /* buttons & input fields */
  --radius-md: 8px;         /* cards & modal popovers */
  --radius-lg: 12px;        /* dashboard widgets & decision cards */
  --radius-xl: 16px;        /* hero panels & bottom sheets */
  --radius-full: 9999px;    /* badges & persona avatars */
}`}
                  </pre>
                </div>
              </GlassCard>
            )}

            {/* 6. Components Tab (With Live Specimens) */}
            {activeTab === "components" && (
              <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg) shadow-xs space-y-6 animate-fadeIn">
                <div className="pb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-[14px] font-semibold text-(--color-text)">
                      Component Anatomy & UI Specimens
                    </h4>
                  </div>
                  <p className="text-[12px] text-(--color-text-muted) mt-1">
                    {cleanStr(brief?.global_style?.component_style) || "Minimalist dark glass cards with 8px radius, 1px highlight stroke, and refined tactile controls."}
                  </p>
                </div>

                {/* Live Component Specimens */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  {/* Specimen 1: Glass Card */}
                  <div className="p-5 rounded-xl bg-(--color-surface) border border-(--color-border) space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold block">
                      Specimen · Glass Card Container
                    </span>
                    <div className="p-4 rounded-lg bg-(--color-card-bg) border border-(--color-border) shadow-xs">
                      <h6 className="text-[13px] font-semibold text-(--color-text) mb-1">
                        Synthesized Cluster Card
                      </h6>
                      <p className="text-[11px] text-(--color-text-muted)">
                        1px crisp translucent border with backdrop-filter blur(12px) and 8px border radius.
                      </p>
                    </div>
                  </div>

                  {/* Specimen 2: Buttons */}
                  <div className="p-5 rounded-xl bg-(--color-surface) border border-(--color-border) space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 font-bold block">
                      Specimen · Action Buttons
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button className="px-4 py-2 rounded-lg bg-(--color-primary) text-(--color-bg) text-[12px] font-semibold shadow-xs hover:opacity-90 transition-all cursor-pointer">
                        Primary Action
                      </button>
                      <button className="px-4 py-2 rounded-lg bg-(--color-surface) border border-(--color-border) text-[12px] font-semibold text-(--color-text) hover:bg-white/10 transition-all cursor-pointer">
                        Secondary
                      </button>
                      <button className="px-3.5 py-1.5 rounded-full bg-amber-500 text-black text-[11px] font-semibold shadow-xs">
                        Pill Action
                      </button>
                    </div>
                  </div>

                  {/* Specimen 3: Input Field */}
                  <div className="p-5 rounded-xl bg-(--color-surface) border border-(--color-border) space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold block">
                      Specimen · Docked Input Bar
                    </span>
                    <div className="relative">
                      <input
                        type="text"
                        readOnly
                        value="Search telemetry personas..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-[12px] text-(--color-text) focus:outline-none focus:border-indigo-500/50"
                      />
                    </div>
                  </div>

                  {/* Specimen 4: Badges */}
                  <div className="p-5 rounded-xl bg-(--color-surface) border border-(--color-border) space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 font-bold block">
                      Specimen · Status Badges & Pills
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                        ● Verified High
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        Stage 1/5
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        Navigation Module
                      </span>
                    </div>
                  </div>

                </div>
              </GlassCard>
            )}

          </div>
        </div>

        {error && (
          <p className="text-[13px] text-red-400 px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20">
            {sanitizeErrorMessage(error)}
          </p>
        )}

      </div>
    </div>
  );
}
