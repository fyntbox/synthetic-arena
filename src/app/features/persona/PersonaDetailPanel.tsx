/**
 * PersonaDetailPanel - Expanded detail view for a selected persona
 *
 * Shows full persona information including goals, frustrations,
 * behavioral biases, and background. Appears as a slide-in panel.
 */

"use client";

import React from "react";
import { Persona } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import { PERSONA_COLORS } from "../../lib/constants";
import {
  Briefcase,
  ListChecks,
  Terminal,
  Target,
  AlertCircle,
  Brain,
  History,
  Network,
  MessageSquare,
} from "lucide-react";

interface PersonaDetailPanelProps {
  persona: Persona;
  index: number;
  onChat: () => void;
  onClose: () => void;
  onGenerateMap?: (id: string) => void;
  edges?: any[];
  allPersonas?: Persona[];
}

export function PersonaDetailPanel({
  persona,
  index,
  onChat,
  onClose,
  onGenerateMap,
  edges,
  allPersonas,
}: PersonaDetailPanelProps) {
  const color = PERSONA_COLORS[index % PERSONA_COLORS.length];

  const relevantEdges =
    edges?.filter(
      (e: any) =>
        (e.source === persona.id || e.target === persona.id) &&
        e.source !== "feature-center" &&
        e.target !== "feature-center",
    ) || [];

  const relations = relevantEdges.map((e: any) => {
    const isSource = e.source === persona.id;
    const otherId = isSource ? e.target : e.source;
    const otherPersona = allPersonas?.find((p) => p.id === otherId);
    return {
      type: e.data?.label || "Connected",
      with: otherPersona?.name || "Unknown",
      direction: isSource ? "outgoing" : "incoming",
    };
  });

  return (
    <div className="animate-slideLeft">
      <GlassCard className="p-5" glow={color.glow}>
        {/* Header with close button */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-16 h-16 rounded-[6px] flex items-center justify-center overflow-hidden border-2"
              style={{ borderColor: color.bg }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://i.pravatar.cc/150?u=${persona.id}`}
                alt={persona.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-text)]">
                {persona.name}
              </h3>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">
                {persona.age} · {persona.archetype}
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-indigo-500 font-bold">
                <Briefcase className="w-3 h-3" />
                {persona.role}
              </div>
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

        {/* Full Content State */}
        <>
          {/* Background */}
          <p className="text-sm text-[var(--color-text-secondary)] mb-6 leading-relaxed">
            {persona.background}
          </p>

          {/* Tech Comfort */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-[var(--color-text-muted)] mb-1.5">
              <span>Tech Comfort</span>
              <span className="font-sans font-bold text-[var(--color-text)]">
                {persona.techComfort}/10
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--color-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${(persona.techComfort || 5) * 10}%`,
                  background: `linear-gradient(90deg, ${color.bg}, ${color.bg}88)`,
                }}
              />
            </div>
          </div>

          {/* Goals */}
          <div className="mb-6">
            <h4 className="text-xs font-bold text-[var(--color-text-muted)]  tracking-wider mb-3 flex items-center gap-2">
              <Target className="w-3.5 h-3.5 text-indigo-500" /> Goals
            </h4>
            <div className="space-y-2">
              {(persona.goals || []).map((goal, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]"
                >
                  <span
                    className="mt-1.5 w-1 h-1 rounded-full shrink-0"
                    style={{ backgroundColor: color.bg }}
                  />
                  {goal}
                </div>
              ))}
            </div>
          </div>

          {/* Frustrations */}
          <div className="mb-6">
            <h4 className="text-xs font-bold text-[var(--color-text-muted)]  tracking-wider mb-3 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-red-500" /> Frustrations
            </h4>
            <div className="space-y-2">
              {(persona.frustrations || []).map((frustration, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-sm text-red-500/80"
                >
                  <span className="mt-1.5 w-1 h-1 rounded-full bg-red-500 shrink-0" />
                  {frustration}
                </div>
              ))}
            </div>
          </div>

          {/* Responsibilities */}
          {persona.responsibilities.length > 0 && (
            <div className="mb-4">
              <h4 className="text-[10px] font-bold text-white/30  mb-2 flex items-center gap-2">
                <ListChecks className="w-3 h-3 text-indigo-400" />{" "}
                Responsibilities
              </h4>
              <div className="space-y-1.5">
                {persona.responsibilities.map((item, i) => (
                  <div
                    key={i}
                    className="text-xs text-white/60 leading-relaxed border-l border-indigo-500/20 pl-3"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technical Interests */}
          {persona.technicalInterests.length > 0 && (
            <div className="mb-5">
              <h4 className="text-[10px] font-bold text-white/30  mb-2 flex items-center gap-2">
                <Terminal className="w-3 h-3 text-emerald-400" /> Technical
                Interests
              </h4>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {persona.technicalInterests.map((interest, i) => (
                  <span
                    key={i}
                    className="inline-block rounded-[6px] border border-emerald-500/10 bg-emerald-500/5 px-2.5 py-1 text-[10px] text-emerald-400/70"
                  >
                    {interest}
                  </span>
                ))}
              </div>
              {onGenerateMap && (
                <button
                  onClick={() => onGenerateMap(persona.id)}
                  className="btn-experience-primary px-4 py-2 text-xs"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>Generate Map</span>
                </button>
              )}
            </div>
          )}

          {/* Behavioral Biases */}
          <div className="mb-6">
            <h4 className="text-[10px] font-bold text-[var(--color-text-muted)]  mb-3 flex items-center gap-2">
              <Brain className="w-3 h-3 text-violet-500" /> Behavioral Biases
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {(persona.behavioralBiases || []).map((bias, i) => (
                <span
                  key={i}
                  className="inline-block rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[10px] text-[var(--color-text-secondary)] font-medium"
                >
                  {bias}
                </span>
              ))}
            </div>
          </div>

          {/* Relationships */}
          {relations.length > 0 && (
            <div className="mb-6">
              <h4 className="text-[10px] font-bold text-[var(--color-text-muted)]  mb-4 flex items-center gap-2">
                <Network className="w-3 h-3 text-[var(--color-text-muted)]" />{" "}
                Network & Relations
              </h4>
              <div className="space-y-2">
                {relations.map((rel, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 text-xs bg-[var(--color-surface)] rounded-[6px] p-3 border border-[var(--color-border)]"
                  >
                    <div className="flex-1">
                      <span className="text-[var(--color-text-muted)] text-[10px] mr-2">
                        {rel.direction === "outgoing" ? "→" : "←"}
                      </span>
                      <span className="text-[var(--color-text-secondary)] font-bold capitalize">
                        {rel.type.replace(/-/g, " ")}
                      </span>
                    </div>
                    <div className="text-[var(--color-text-muted)] text-[10px] font-sans">
                      {rel.with}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>

        {/* Chat button */}
        <button
          onClick={onChat}
          className="btn-experience-primary w-full py-2.5 text-[13px]"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Start Interview</span>
        </button>
      </GlassCard>
    </div>
  );
}
