/**
 * SyntheticUserPanel - Displays detailed synthetic user profiles (Personas)
 */

"use client";

import React from "react";
import { Persona } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import {
  Target,
  AlertCircle,
  Fingerprint,
  Quote,
  Zap,
  Brain,
  History,
  Users,
  Sparkles,
  X,
  UserPlus,
  ArrowRight,
  Briefcase,
  ListChecks,
  Terminal,
} from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

interface SyntheticUserPanelProps {
  personas: Persona[];
  approvedPersonaIds: Set<string>;
  onNavigateToEmpathy: () => void;
  isSynthesized: boolean;
  onSynthesize: () => void;
  empathyMapCount: number;
}

export function SyntheticUserPanel({
  personas,
  approvedPersonaIds,
  onNavigateToEmpathy,
  isSynthesized,
  onSynthesize,
  empathyMapCount,
}: SyntheticUserPanelProps) {
  const [selectedPersona, setSelectedPersona] = React.useState<Persona | null>(
    null,
  );

  const approvedPersonas = personas.filter((p) => approvedPersonaIds.has(p.id));
  const hasApprovedPersonas = approvedPersonas.length > 0;

  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin bg-[var(--color-bg)]">
      {!isSynthesized ? (
        /* Empty State: No Approved Personas */
        <div className="flex flex-col items-center justify-center py-32 animate-fadeIn">
          <div className="w-24 h-24 rounded-[6px] bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center mb-6">
            <Users className="w-12 h-12 text-(--color-primary)/50" />
          </div>
          <h3 className="text-xl font-bold text-[var(--color-text)] mb-2">
            {personas.length === 0
              ? "No Agents Generated"
              : "No Verified Agents"}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md text-center leading-relaxed">
            {personas.length === 0
              ? "Please wait for the simulation engine to finalize synthetic user profiles."
              : "Conduct at least 5 user interviews and generate their empathy maps to unlock the population synthesis engine and create high-fidelity fictional personas."}
          </p>
          {personas.length > 0 && (
            <div className="flex flex-col items-center gap-2 mt-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-(--color-primary)/5 border border-(--color-primary)/10">
                <div className="w-24 h-1.5 bg-(--color-primary)/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-(--color-primary) transition-all duration-500" 
                    style={{ width: `${Math.min(100, (empathyMapCount / 5) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-(--color-primary)">{empathyMapCount}/5 Maps</span>
              </div>
              
              {empathyMapCount >= 5 ? (
                <button
                  onClick={onSynthesize}
                  className="btn-experience-primary mt-2 px-8 py-3 text-[13px] animate-bounce"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Synthesize Research Population</span>
                </button>
              ) : (
                <button
                  onClick={onNavigateToEmpathy}
                  className="btn-experience-primary mt-2 px-6 py-3 text-[13px]"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>View Empathy Maps</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Grid of All Personas */
        <>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2 flex items-center gap-3">
                <Users className="w-6 h-6 text-(--color-primary)" />
                Synthetic Population
              </h2>
              <p className="text-[var(--color-text-muted)] text-sm">
                A diverse roster of AI-generated personas calibrated for your
                simulation logic.
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--color-surface)] border border-[var(--color-border)] text-[10px] font-bold text-[var(--color-text-muted)]">
              <Zap className="w-3 h-3 text-amber-400" />
              {personas.length} Agents Active
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 pb-20">
            {approvedPersonas.map((persona) => {
              const isApproved = true;
              return (
                <GlassCard
                  key={persona.id}
                  className={`flex flex-col border-[var(--color-border)] bg-[var(--color-card-bg)] overflow-hidden group transition-all duration-300 ${
                    isApproved
                      ? "ring-1 ring-(--color-primary)/20 cursor-pointer hover:border-(--color-primary)/40"
                      : "cursor-default grayscale-[0.5]"
                  }`}
                  onClick={() => isApproved && setSelectedPersona(persona)}
                >
                  <div className="h-24 bg-gradient-to-br from-indigo-500/10 to-violet-600/10 relative">
                    {isApproved ? (
                      <div className="absolute top-3 right-3 px-2 py-1 rounded bg-(--color-primary) text-[8px] font-bold text-(--color-bg) shadow-lg shadow-(--color-primary)/20 animate-pulse">
                        High Fidelity
                      </div>
                    ) : (
                      <div className="absolute top-3 right-3 px-2 py-1 rounded bg-white/5 border border-white/10 text-[8px] font-bold text-white/40">
                        Locked Profile
                      </div>
                    )}
                    <div className="absolute -bottom-10 left-6">
                      <img
                        src={`https://i.pravatar.cc/150?u=${persona.id}`}
                        alt={persona.name}
                        className={`w-20 h-20 rounded-[6px] object-cover border-4 border-[var(--color-card-bg)] shadow-xl transition-transform ${isApproved ? "group-hover:scale-105" : "blur-[2px]"}`}
                      />
                    </div>
                  </div>

                  <div className="pt-12 p-6 flex-1 flex flex-col">
                    <div className="mb-4">
                      <h3
                        className={`text-lg font-bold ${isApproved ? "text-[var(--color-text)]" : "text-white/20"}`}
                      >
                        {isApproved ? persona.name : "Unknown Agent"}
                      </h3>
                      <p className="text-[10px] text-(--color-primary) font-sans font-bold mb-1">
                        {isApproved
                          ? `${persona.age} · ${persona.archetype}`
                          : "?? · Undefined Archetype"}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
                        <Briefcase className="w-3 h-3" />
                        {isApproved ? persona.role : "Classified Role"}
                      </div>
                    </div>

                    <p
                      className={`text-[11px] mb-6 leading-relaxed line-clamp-3 italic border-l-2 pl-3 ${isApproved ? "text-[var(--color-text-secondary)] border-(--color-primary)/20" : "text-white/10 border-white/5 blur-[1px]"}`}
                    >
                      {isApproved
                        ? persona.personality
                        : "Detailed personality traits and behavioral patterns are locked until empathy mapping is completed."}
                    </p>

                    <div className="space-y-4 mt-auto">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Target
                            className={`w-3 h-3 ${isApproved ? "text-emerald-500" : "text-white/10"}`}
                          />
                          <h4 className="text-[9px] text-[var(--color-text-muted)] font-bold">
                            Goals
                          </h4>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {isApproved ? (
                            <>
                              {persona.goals.slice(0, 2).map((g, i) => (
                                <span
                                  key={i}
                                  className="px-1.5 py-0.5 rounded bg-emerald-500/5 text-[9px] text-emerald-500/80 border border-emerald-500/10 truncate max-w-[100px]"
                                >
                                  {g}
                                </span>
                              ))}
                              {persona.goals.length > 2 && (
                                <span className="text-[9px] text-[var(--color-text-muted)]">
                                  +{persona.goals.length - 2}
                                </span>
                              )}
                            </>
                          ) : (
                            <div className="h-4 w-24 bg-white/5 rounded animate-pulse" />
                          )}
                        </div>
                      </div>

                      {isApproved ? (
                        <button className="w-full py-2 rounded-[6px] bg-[var(--color-surface)] hover:bg-(--color-primary)/10 text-[10px] font-bold text-(--color-primary) transition-colors flex items-center justify-center gap-2">
                          View Profile <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToEmpathy();
                          }}
                          className="btn-experience-primary w-full py-2 text-[10px]"
                        >
                          <Brain className="w-3 h-3" /> Analyze Empathy Map
                        </button>
                      )}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}
      {/* ===================== PERSONA DETAIL MODAL ===================== */}
      {selectedPersona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center gap-4">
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
                      "{selectedPersona.personality}"
                    </p>
                  </div>
                  <div>
                    <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                      <Target className="w-3 h-3 text-emerald-400" /> Strategic
                      Goals
                    </h4>
                    <ul className="space-y-2">
                      {selectedPersona.goals.map((g, i) => (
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
                      {selectedPersona.frustrations.map((f, i) => (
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

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/5">
                <div className="space-y-6">
                  <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                    <ListChecks className="w-3 h-3 text-(--color-primary)" /> Key
                    Responsibilities
                  </h4>
                  <div className="space-y-3">
                    {selectedPersona.responsibilities.map((r, i) => (
                      <div
                        key={i}
                        className="text-xs text-white/60 leading-relaxed border-l border-(--color-primary)/20 pl-4"
                      >
                        {r}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                    <Terminal className="w-3 h-3 text-emerald-400" /> Technical
                    Interests
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedPersona.technicalInterests.map((t, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-[6px] bg-emerald-500/5 text-[10px] text-emerald-400/80 border border-emerald-500/10"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-white/5">
                <h4 className="flex items-center gap-2 text-[10px]  text-white/30 font-bold mb-4">
                  <Brain className="w-3 h-3 text-violet-400" /> Behavioral
                  Biases
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {selectedPersona.behavioralBiases.map((b, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-[6px] bg-white/5 border border-white/5 text-[11px] text-white/70"
                    >
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
