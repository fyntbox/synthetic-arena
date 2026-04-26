"use client";

import React, { useState } from "react";
import { Persona } from "../../lib/types";
import { useSimulation } from "../../hooks/useSimulation";

export function AgentSelectionPanel({
  personas,
  simulationId,
}: {
  personas: Persona[];
  simulationId: string;
}) {
  const { setMode } = useSimulation();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      if (newSet.size >= 12) {
        alert("Maximum 12 agents allowed.");
        return;
      }
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const saveSelection = async () => {
    if (selectedIds.size === 0) {
      alert("Please select at least 1 agent.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/simulation/select-agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simulation_id: simulationId,
          active_agent_ids: Array.from(selectedIds),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save agent selection");
      }

      setMode("graph"); // Go to network visualization after selection
    } catch (err) {
      console.error(err);
      alert("Failed to save selection.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-(--color-bg) p-8 overflow-y-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-black dark:text-white mb-2">
            Select Active Agents
          </h2>
          <p className="text-black/50 dark:text-white/60">
            Choose between 1 and 12 agents to participate in the simulation. (
            {selectedIds.size}/12 selected)
          </p>
        </div>
        <button
          onClick={saveSelection}
          disabled={selectedIds.size === 0 || isSaving}
          className={`px-6 py-2 rounded-[6px] font-bold text-sm shadow-lg ${
            selectedIds.size > 0 && !isSaving
              ? "btn-experience-primary"
              : "btn-experience-disabled"
          }`}
        >
          {isSaving ? "Saving..." : "Start Simulation"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
        {personas.map((persona) => {
          const isSelected = selectedIds.has(persona.id);
          return (
            <button
              key={persona.id}
              onClick={() => toggleSelection(persona.id)}
              className={`flex flex-col items-start p-4 rounded-[6px] border text-left transition-all ${
                isSelected
                  ? "bg-indigo-500/10 dark:bg-indigo-900/40 border-indigo-500"
                  : "bg-black/5 dark:bg-white/5 border-black/5 dark:border-white/10 hover:bg-black/10 dark:hover:bg-white/10"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">{persona.avatar}</span>
                <div>
                  <h3 className="text-sm font-semibold text-black dark:text-white">
                    {persona.name}
                  </h3>
                  <span className="text-[10px]  tracking-wider text-indigo-500 dark:text-indigo-300 font-medium">
                    {persona.archetype}
                  </span>
                </div>
              </div>
              <p className="text-xs text-black/50 dark:text-white/60 mb-3 line-clamp-2">
                {persona.background}
              </p>
              <div className="mt-auto flex flex-wrap gap-1.5">
                {persona.behavioralBiases.slice(0, 2).map((bias, i) => (
                  <span
                    key={i}
                    className="text-[9px] px-1.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-black/60 dark:text-white/70"
                  >
                    {bias}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
