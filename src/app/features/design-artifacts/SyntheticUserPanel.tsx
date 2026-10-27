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
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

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
  const [personaToDelete, setPersonaToDelete] = React.useState<Persona | null>(
    null,
  );

  const { deletePersona } = useSimulation();

  const synthesizedPersonas = personas.filter(
    (p) => p.role === "Synthesized Persona",
  );

  if (isGeneratingPersona) {
    return (
      <div className="p-6 h-full overflow-y-auto scrollbar-thin bg-(--color-bg) flex flex-col items-center justify-center animate-fadeIn ">
        <LoadingSpinner size="lg" />
        <h3 className="text-xl font-semibold text-(--color-text) mt-6 mb-2">
          Synthesizing Persona
        </h3>
        <p className="text-sm text-(--color-text-muted) max-w-md text-center ">
          The User Segments are being deeply analyzed to generate a fully
          grounded, highly calibrated synthetic persona...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-thin bg-(--color-bg) font-sans">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
        {synthesizedPersonas.length === 0 ? (
        /* Empty State */
        <div className="flex-1 flex flex-col items-center justify-center py-32 h-full animate-fadeIn">
          <div className="w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 bg-(--color-surface) border border-(--color-border)">
            <Users className="w-12 h-12 text-(--color-text-muted)" />
          </div>
          <h3 className="text-xl font-semibold text-(--color-text) mb-2">
            No Personas Synthesized Yet
          </h3>
          <p className="text-sm text-(--color-text-muted) max-w-lg text-center mb-8">
            The population synthesis engine generates highly-calibrated personas
            directly from grouped user segments. Head over to the Segments
            module to extract behavioral patterns and synthesize your personas.
          </p>

          <div className="flex flex-col items-center gap-2">
            <button
              onClick={onNavigateToSegments}
              className="px-6 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all bg-(--color-primary) text-(--color-bg) hover:opacity-90"
            >
              <Zap className="w-4 h-4" />
              <span>Go to Segments Module</span>
            </button>
          </div>
        </div>
      ) : (
        /* Grid of Synthesized Personas */
        <>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2">
                Synthesized Population
                <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) rounded-full border border-(--color-border) text-(--color-text-muted)">
                  <Users className="w-3 h-3 text-(--color-primary)" />{" "}
                  {synthesizedPersonas.length} Archetypes
                </span>
              </h2>
              <p className="text-[13px] text-(--color-text-muted) mt-1">
                Dynamic AI personas calibrated from extracted behavioral
                signals.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-[13px] font-semibold text-(--color-text-muted)">
              <Sparkles className="w-3 h-3 text-amber-400" />
              {synthesizedPersonas.length} Personas Synthesized
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-3 gap-6 pb-20">
            {synthesizedPersonas.map((persona) => (
              <GlassCard
                key={persona.id}
                className="flex flex-col border-(--color-border) bg-(--color-card-bg) overflow-hidden group transition-all duration-300 ring-1 ring-(--color-primary)/20 cursor-pointer hover:border-(--color-primary)/40"
                onClick={() => setSelectedPersona(persona)}
              >
                <div className="h-24 bg-(--color-surface) relative border-b border-(--color-border)">
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPersonaToDelete(persona);
                      }}
                      className="p-1 rounded bg-red-500/10 text-red-500 hover:bg-red-500/20 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Delete Persona"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="px-2 py-1 rounded-[4px] bg-(--color-text) text-[13px] font-semibold text-(--color-bg)">
                      Data-Grounded
                    </div>
                  </div>
                  <div className="absolute -bottom-8 left-6">
                    {}
                    <img
                      src={`https://i.pravatar.cc/150?u=${persona.id}`}
                      alt={persona.name}
                      className="w-16 h-16 rounded-[6px] object-cover border-[3px] border-(--color-card-bg) transition-transform group-hover:scale-105"
                    />
                  </div>
                </div>

                <div className="pt-10 p-6 flex-1 flex flex-col">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-(--color-text) mb-1">
                      {persona.name}
                    </h3>
                    <p className="text-[13px] text-(--color-text) font-semibold mb-1">
                      {persona.archetype}
                    </p>
                  </div>

                  <p className="text-[13px] mb-6 line-clamp-3 italic border-l-2 pl-3 text-(--color-text-secondary) border-(--color-border)">
                    {persona.personality}
                  </p>

                  <div className="space-y-4 mt-auto">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <Target className="w-3.5 h-3.5 text-teal-500" />
                        <h4 className="text-[13px] text-(--color-text-muted) font-semibold">
                          Goals
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(persona.goals || []).slice(0, 2).map((g, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 rounded-[4px] bg-teal-500/10 text-[13px] font-medium text-teal-600 dark:text-teal-400 border border-teal-500/20 truncate max-w-[120px]"
                          >
                            {g}
                          </span>
                        ))}
                        {(persona.goals || []).length > 2 && (
                          <span className="text-[13px] text-(--color-text-muted) font-medium self-center ml-1">
                            +{(persona.goals || []).length - 2}
                          </span>
                        )}
                      </div>
                    </div>

                    <button className="w-full flex items-center justify-center gap-2 py-2 mt-2 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-[13px] font-semibold text-(--color-text) hover:bg-(--color-primary) hover:text-(--color-bg) hover:border-(--color-primary) transition-all">
                      View Profile <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </>
      )}
      </div>

      {/* ===================== PERSONA DETAIL MODAL ===================== */}
      {selectedPersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-4">
                {}
                <img
                  src={`https://i.pravatar.cc/150?u=${selectedPersona.id}`}
                  className="w-12 h-12 rounded-[6px] object-cover"
                  alt=""
                />
                <div>
                  <h3 className="text-xl font-semibold text-white">
                    {selectedPersona.name}
                  </h3>
                  <p className="text-[13px] text-(--color-primary) font-sans mb-1">
                    {selectedPersona.archetype}
                  </p>
                  <div className="flex items-center gap-1.5 text-[13px] text-white/40">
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
                    <h4 className="flex items-center gap-2 text-[13px] text-white/30 font-semibold mb-4">
                      <Fingerprint className="w-3 h-3" /> Core Profile
                    </h4>
                    <p className="text-sm text-white/70 italic border-l-2 border-(--color-primary)/30 pl-4">
                      &quot;{selectedPersona.personality}&quot;
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[13px] text-white/30 font-semibold mb-4">
                      <Target className="w-3 h-3 text-emerald-400" /> Strategic
                      Goals
                    </h4>
                    <ul className="space-y-2">
                      {(selectedPersona.goals || []).map((g, i) => (
                        <li
                          key={i}
                          className="text-[13px] text-white/60 flex items-start gap-2"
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
                    <h4 className="flex items-center gap-2 text-[13px] text-white/30 font-semibold mb-4">
                      <History className="w-3 h-3 text-(--color-primary)" />{" "}
                      Detailed Background
                    </h4>
                    <p className="text-[13px] text-white/50 ">
                      {selectedPersona.background}
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[13px] text-white/30 font-semibold mb-4">
                      <AlertCircle className="w-3 h-3 text-pink-400" /> Pain
                      Points
                    </h4>
                    <ul className="space-y-2">
                      {(selectedPersona.frustrations || []).map((f, i) => (
                        <li
                          key={i}
                          className="text-[13px] text-white/60 flex items-start gap-2"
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

      {/* Delete Persona Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!personaToDelete}
        title="Delete Synthesized Persona"
        description={`Are you sure you want to delete "${personaToDelete?.name}" (${personaToDelete?.archetype})? This archetype will be permanently removed from your population.`}
        confirmText="Delete Persona"
        onConfirm={() => {
          if (personaToDelete) {
            deletePersona(personaToDelete.id);
            setPersonaToDelete(null);
            if (selectedPersona?.id === personaToDelete.id) {
              setSelectedPersona(null);
            }
          }
        }}
        onClose={() => setPersonaToDelete(null)}
      />
    </div>
  );
}
