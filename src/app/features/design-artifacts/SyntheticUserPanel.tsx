"use client";

import React from "react";
import { Persona } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import {
  Target,
  AlertCircle,
  Fingerprint,
  Zap,
  History,
  Users,
  Sparkles,
  X,
  ArrowRight,
  Briefcase,
  Trash2,
} from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { useSimulation } from "../../hooks/useSimulation";

interface SyntheticUserPanelProps {
  personas: Persona[];
  onNavigateToSegments: () => void;
  isGeneratingPersona?: boolean;
}

export function SyntheticUserPanel({
  personas,
  onNavigateToSegments,
  isGeneratingPersona,
}: SyntheticUserPanelProps) {
  const [selectedPersona, setSelectedPersona] = React.useState<Persona | null>(
    null,
  );
  
  const { deletePersona } = useSimulation();

  const synthesizedPersonas = personas.filter(
    (p) => p.role === "Synthesized Persona"
  );

  if (isGeneratingPersona) {
    return (
      <div className="p-6 h-full overflow-y-auto scrollbar-thin bg-(--color-bg) flex flex-col items-center justify-center animate-fadeIn container mx-auto">
        <LoadingSpinner size="lg" />
        <h3 className="text-lg font-bold text-(--color-text) mt-6 mb-2">Synthesizing Persona</h3>
        <p className="text-sm text-(--color-text-muted) max-w-md text-center leading-relaxed">
          The User Segments are being deeply analyzed to generate a fully grounded, highly calibrated synthetic persona...
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin bg-(--color-bg) container mx-auto">
      {synthesizedPersonas.length === 0 ? (
        /* Empty State */
        <div className="flex-1 flex flex-col items-center justify-center py-32 h-full animate-fadeIn">
          <div className="w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 bg-(--color-surface) border border-(--color-border)">
            <Users className="w-12 h-12 text-(--color-text-muted)" />
          </div>
          <h3 className="text-lg font-bold text-(--color-text) mb-2">
            No Personas Synthesized Yet
          </h3>
          <p className="text-sm text-(--color-text-muted) max-w-lg text-center leading-relaxed mb-8">
            The population synthesis engine generates highly-calibrated personas directly from grouped user segments. Head over to the Segments module to extract behavioral patterns and synthesize your personas.
          </p>

          <div className="flex flex-col items-center gap-2">
            <button
              onClick={onNavigateToSegments}
              className="px-6 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all bg-(--color-primary) text-(--color-bg) hover:opacity-90 shadow-lg shadow-(--color-primary)/20"
            >
              <Zap className="w-4 h-4" />
              <span>Go to Segments Module</span>
            </button>
          </div>
        </div>
      ) : (
        /* Grid of Synthesized Personas */
        <>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2 flex items-center gap-3">
                <Users className="w-6 h-6 text-(--color-primary)" />
                Synthesized Population
              </h2>
              <p className="text-[var(--color-text-muted)] text-sm">
                A diverse roster of AI-generated personas calibrated dynamically from extracted behavioral segments.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[10px] font-bold text-[var(--color-text-muted)]">
              <Sparkles className="w-3 h-3 text-amber-400" />
              {synthesizedPersonas.length} Personas Synthesized
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-6 pb-20">
            {synthesizedPersonas.map((persona) => (
              <GlassCard
                key={persona.id}
                className="flex flex-col border-[var(--color-border)] bg-[var(--color-card-bg)] overflow-hidden group transition-all duration-300 ring-1 ring-(--color-primary)/20 cursor-pointer hover:border-(--color-primary)/40"
                onClick={() => setSelectedPersona(persona)}
              >
                <div className="h-24 bg-[var(--color-surface)] relative border-b border-[var(--color-border)]">
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm("Are you sure you want to delete this persona?")) {
                          deletePersona(persona.id);
                        }
                      }}
                      className="p-1 rounded bg-red-500/10 text-red-500 hover:bg-red-500/20 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete Persona"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="px-2 py-1 rounded-[4px] bg-[var(--color-text)] text-[8px] font-bold text-[var(--color-bg)] shadow-md">
                      Data-Grounded
                    </div>
                  </div>
                  <div className="absolute -bottom-8 left-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.pravatar.cc/150?u=${persona.id}`}
                      alt={persona.name}
                      className="w-16 h-16 rounded-[6px] object-cover border-[3px] border-[var(--color-card-bg)] shadow-sm transition-transform group-hover:scale-105"
                    />
                  </div>
                </div>

                <div className="pt-10 p-6 flex-1 flex flex-col">
                  <div className="mb-4">
                    <h3 className="text-lg font-bold text-[var(--color-text)] leading-tight mb-1">
                      {persona.name}
                    </h3>
                    <p className="text-[11px] text-[var(--color-text)] font-semibold mb-1">
                      {persona.archetype}
                    </p>
                  </div>

                  <p className="text-[12px] mb-6 leading-relaxed line-clamp-3 italic border-l-2 pl-3 text-[var(--color-text-secondary)] border-[var(--color-border)]">
                    {persona.personality}
                  </p>

                  <div className="space-y-4 mt-auto">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <Target className="w-3.5 h-3.5 text-teal-500" />
                        <h4 className="text-[10px] text-[var(--color-text-muted)] font-bold">
                          Goals
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(persona.goals || []).slice(0, 2).map((g, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 rounded-[4px] bg-teal-500/10 text-[10px] font-medium text-teal-600 dark:text-teal-400 border border-teal-500/20 truncate max-w-[120px]"
                          >
                            {g}
                          </span>
                        ))}
                        {(persona.goals || []).length > 2 && (
                          <span className="text-[10px] text-[var(--color-text-muted)] font-medium self-center ml-1">
                            +{(persona.goals || []).length - 2}
                          </span>
                        )}
                      </div>
                    </div>

                    <button className="w-full flex items-center justify-center gap-2 py-2 mt-2 rounded-[6px] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-primary)] hover:text-[var(--color-bg)] hover:border-[var(--color-primary)] transition-all">
                      View Profile <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </>
      )}

      {/* ===================== PERSONA DETAIL MODAL ===================== */}
      {selectedPersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.pravatar.cc/150?u=${selectedPersona.id}`}
                  className="w-12 h-12 rounded-[6px] object-cover"
                  alt=""
                />
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {selectedPersona.name}
                  </h3>
                  <p className="text-xs text-(--color-primary) font-sans mb-1">
                    {selectedPersona.archetype}
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] text-white/40">
                    <Briefcase className="w-3 h-3" />
                    {selectedPersona.role}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedPersona(null)}
                className="p-2 rounded-[6px] hover:bg-white/5 text-white/40 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-thin">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                      <Fingerprint className="w-3 h-3" /> Core Profile
                    </h4>
                    <p className="text-sm text-white/70 leading-relaxed italic border-l-2 border-(--color-primary)/30 pl-4">
                      &quot;{selectedPersona.personality}&quot;
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                      <Target className="w-3 h-3 text-emerald-400" /> Strategic
                      Goals
                    </h4>
                    <ul className="space-y-2">
                      {(selectedPersona.goals || []).map((g, i) => (
                        <li
                          key={i}
                          className="text-xs text-white/60 flex items-start gap-2"
                        >
                          <span className="w-1 h-1 rounded-full bg-emerald-500 mt-1.5" />{" "}
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                      <History className="w-3 h-3 text-(--color-primary)" /> Detailed
                      Background
                    </h4>
                    <p className="text-xs text-white/50 leading-relaxed">
                      {selectedPersona.background}
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                      <AlertCircle className="w-3 h-3 text-pink-400" /> Pain
                      Points
                    </h4>
                    <ul className="space-y-2">
                      {(selectedPersona.frustrations || []).map((f, i) => (
                        <li
                          key={i}
                          className="text-xs text-white/60 flex items-start gap-2"
                        >
                          <span className="w-1 h-1 rounded-full bg-pink-500 mt-1.5" />{" "}
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
