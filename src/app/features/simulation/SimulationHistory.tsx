"use client";

import React from "react";
import { Simulation } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import {
  History,
  Trash2,
  ArrowRight,
  Users,
  Calendar,
  MessageSquare,
  Sparkles,
  Clock,
  MoreHorizontal,
  Dumbbell,
  Wallet,
  PawPrint,
  ChevronDown,
  Filter,
  Search,
  Check,
  BookOpen,
} from "lucide-react";

import { ConfirmDialog } from "../../components/ui/ConfirmDialog";

interface SimulationHistoryProps {
  simulations: Simulation[];
  onSelect: (simulation: Simulation) => void;
  onDelete: (id: string) => void;
}

export function SimulationHistory({
  simulations,
  onSelect,
  onDelete,
}: SimulationHistoryProps) {
  const [mounted, setMounted] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"newest" | "oldest">("newest");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isSortOpen, setIsSortOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; title: string } | null>(null);
  const sortRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMounted(true);

    // Close dropdown on outside click
    function handleClickOutside(e: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!mounted) return null;

  // Process simulations: Filter by search, then Sort, then prepend to Dummy
  const realSims = simulations || [];
  const filteredSims = realSims.filter((sim) => {
    const query = searchQuery.toLowerCase();
    const ideaMatch =
      sim.featureInput?.idea?.toLowerCase().includes(query) ?? false;
    const personaMatch =
      sim.personas?.some((p) => p.name.toLowerCase().includes(query)) ?? false;
    return ideaMatch || personaMatch;
  });

  const sortedSims = [...filteredSims].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return sortBy === "newest" ? dateB - dateA : dateA - dateB;
  });

  const displaySims = sortedSims;

  if (realSims.length === 0) {
    return (
      <div
        id="recent-simulations"
        className="w-full max-w-7xl mx-auto mt-6 mb-20 animate-fadeIn px-4 sm:px-6"
      >
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-(--color-text)">
            Generated UX Case Studies
          </h2>
          <p className="text-[13px] text-(--color-text-muted) mt-1 font-medium">
            Revisit, explore, and analyze your synthesized multi-agent research sessions
          </p>
        </div>

        <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-8 sm:p-12 text-center flex flex-col items-center justify-center shadow-xs">
          <div className="w-12 h-12 rounded-[8px] bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center text-(--color-primary) mb-3">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-(--color-text) mb-1">
            No Generated UX Case Studies Yet
          </h3>
          <p className="text-sm text-(--color-text-muted) max-w-md">
            Launch a simulation above with your product prompt. Your synthetic cohorts, 1:1 user interviews, and empathy maps will be archived here as interactive case studies.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      id="recent-simulations"
      className="w-full max-w-7xl mx-auto mt-16 mb-20 animate-fadeIn px-4 sm:px-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-xl font-semibold text-(--color-text)">
            Generated UX Case Studies
          </h2>
          <p className="text-[13px] text-(--color-text-muted) mt-1 font-medium">
            Revisit, explore, and analyze your synthesized multi-agent research sessions
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search Bar */}
          <div className="relative group flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-(--color-text-muted) group-focus-within:text-(--color-primary) transition-colors" />
            <input
              type="text"
              placeholder="Search research..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-(--color-surface) border border-(--color-border) rounded-[6px] text-[13px] text-(--color-text) placeholder-(--color-text-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/10 focus:border-(--color-primary)/30 w-full sm:w-64 transition-all"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="flex items-center gap-2 px-4 py-2 bg-(--color-surface) border border-(--color-border) rounded-[6px] text-[13px] font-semibold text-(--color-text) hover:bg-(--color-surface)/80 transition-all active:scale-95"
            >
              <Filter className="w-3.5 h-3.5 text-(--color-text-muted)" />
              <span>Sort: {sortBy === "newest" ? "Newest" : "Oldest"}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-(--color-text-muted) transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isSortOpen && (
              <div className="absolute right-0 top-full mt-2 w-40 bg-(--color-card-bg) border border-(--color-border) rounded-[6px] z-50 overflow-hidden animate-slideDown">
                <button
                  onClick={() => {
                    setSortBy("newest");
                    setIsSortOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 text-[13px] font-semibold transition-colors flex items-center justify-between ${sortBy === "newest" ? "bg-(--color-primary) text-(--color-bg)" : "text-(--color-text) hover:bg-(--color-surface)"}`}
                >
                  <span>Newest First</span>
                  {sortBy === "newest" && <Check className="w-3 h-3" />}
                </button>
                <div className="h-px bg-(--color-border) opacity-50" />
                <button
                  onClick={() => {
                    setSortBy("oldest");
                    setIsSortOpen(false);
                  }}
                  className={`w-full text-left px-4 py-3 text-[13px] font-semibold transition-colors flex items-center justify-between ${sortBy === "oldest" ? "bg-(--color-primary) text-(--color-bg)" : "text-(--color-text) hover:bg-(--color-surface)"}`}
                >
                  <span>Oldest First</span>
                  {sortBy === "oldest" && <Check className="w-3 h-3" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {displaySims.map((sim, idx) => {
          const date = new Date(sim.createdAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          });

          const personaCount = sim.personas.length;
          const targetCount = sim.featureInput.agentCount || 10;
          const isGenerating = sim.status === "generating";

          // Dynamic icon selection for real cards
          const getIcon = () => {
            const idea = sim.featureInput.idea.toLowerCase();
            if (idea.includes("health") || idea.includes("fit"))
              return Dumbbell;
            if (
              idea.includes("money") ||
              idea.includes("finance") ||
              idea.includes("budget")
            )
              return Wallet;
            if (idea.includes("pet") || idea.includes("animal"))
              return PawPrint;
            if (idea.includes("social") || idea.includes("app")) return Users;
            if (idea.includes("ai") || idea.includes("smart")) return Sparkles;
            return History;
          };

          const Icon = getIcon();

          return (
            <GlassCard
              key={sim.id}
              className="group relative flex flex-col transition-all duration-500 overflow-y-hidden cursor-pointer rounded-[6px] h-full hover:border-(--color-primary)/30"
              onClick={() => onSelect(sim)}
            >
              <div className="p-8 flex flex-col h-full relative z-10">
                {/* Header: Icon & Status */}
                <div className="flex items-center justify-between mb-6">
                  <div
                    className={`w-10 h-10 rounded-[6px] flex items-center justify-center transition-colors bg-(--color-surface) border border-(--color-border) text-(--color-text-secondary) group-hover:bg-(--color-primary) group-hover:!text-(--color-bg)`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div
                    className={`px-2.5 py-1 rounded-full text-[13px] font-semibold flex items-center gap-1.5 ${
                      isGenerating
                        ? "bg-(--color-primary)/10 text-(--color-primary)"
                        : "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${isGenerating ? "bg-(--color-primary) animate-pulse" : "bg-emerald-500"}`}
                    />
                    {isGenerating ? "Running" : "Completed"}
                  </div>
                </div>

                <div className="mb-6 flex-1">
                  <h4 className="text-lg font-semibold text-(--color-text) mb-4 group-hover:text-(--color-primary) transition-colors line-clamp-2 min-h-[2.5em] ] overflow-hidden">
                    {sim.featureInput.idea}
                  </h4>
                  <p className="text-[13px] text-(--color-text-muted) line-clamp-2">
                    Synthetic research session for "{sim.featureInput.idea}".
                    Interact with {personaCount} personas to validate your
                    product thesis.
                  </p>
                </div>

                {/* Progress Bar (if generating) */}
                {isGenerating && (
                  <div className="mb-8">
                    <div className="h-1.5 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-(--color-primary) transition-all duration-1000"
                        style={{
                          width: `${Math.max(20, (personaCount / targetCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Footer: Stats & Actions */}
                <div className="mt-auto pt-6 flex items-center justify-between">
                  <div className="flex items-center gap-5">
                    <div className="flex items-center gap-2 text-(--color-text-muted)">
                      <Users className="w-3.5 h-3.5" />
                      <span className="text-[13px] font-semibold">
                        {personaCount} agents
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-(--color-text-muted)">
                      <Calendar className="w-3.5 h-3.5" />
                      <span className="text-[13px] font-semibold">{date}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget({
                        id: sim.id,
                        title: sim.featureInput?.idea || "UX Case Study",
                      });
                    }}
                    className="p-1 hover:bg-red-500/10 rounded-[6px] transition-colors text-(--color-text-muted) hover:text-red-500 cursor-pointer"
                    title="Delete Case Study"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Confirmation Modal Popup */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete UX Case Study"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? All personas, interview transcripts, and empathy maps associated with this session will be permanently removed.`}
        confirmText="Delete Case Study"
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
