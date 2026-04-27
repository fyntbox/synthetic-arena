"use client";

import React, { useState, useEffect } from "react";
import { Cluster, Persona } from "../../lib/types";
import { GlassCard } from "../../components/ui/GlassCard";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Search,
  Brain,
  MessageSquare,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Zap,
  Users,
  AlertTriangle
} from "lucide-react";

interface ClusterModulePanelProps {
  simulationId: string;
  personas: Persona[];
  chatHistories: Record<string, any[]>;
  onGeneratePersona: (segment: Cluster) => void;
}

export function ClusterModulePanel({ simulationId, chatHistories, onGeneratePersona }: Omit<ClusterModulePanelProps, 'personas'>) {
  const [segments, setSegments] = useState<Cluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);

  // Count how many personas have at least one message exchange (interviewed)
  const interviewedCount = Object.values(chatHistories || {}).filter(history => history.length >= 2).length;
  const hasEnoughInterviews = interviewedCount >= 5;

  const loadSegments = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/simulations/${simulationId}/clusters`);
      if (res.ok) {
        const data = await res.json();
        setSegments(data.clusters || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [simulationId]);

  // Load segments on mount
  useEffect(() => {
    loadSegments();
  }, [loadSegments]);

  const handleGenerateSegments = async () => {
    if (!hasEnoughInterviews) return;
    
    setGenerating(true);
    try {
      const res = await fetch(`/api/simulations/${simulationId}/clusters`, {
        method: "POST"
      });
      const data = await res.json();
      if (res.ok) {
        setSegments(data.clusters || []);
      } else {
        alert(data.error || "Failed to generate segments.");
      }
    } catch (e) {
      console.error(e);
      alert("An unexpected error occurred while generating segments.");
    } finally {
      setGenerating(false);
    }
  };



  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full container mx-auto animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm font-medium text-[var(--color-text-muted)] animate-pulse">Loading User Segments...</p>
      </div>
    );
  }

  if (segments.length === 0) {

    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn container mx-auto">
        <div className={`w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 transition-colors ${hasEnoughInterviews ? 'bg-(--color-primary)/10 border-(--color-primary)/20' : 'bg-red-500/10 border-red-500/20'} border`}>
          {hasEnoughInterviews ? (
             <Search className="w-12 h-12 text-(--color-primary)/50" />
          ) : (
             <AlertTriangle className="w-12 h-12 text-red-400/50" />
          )}
        </div>
        <h3 className="text-lg font-bold text-(--color-text) mb-2">
          {hasEnoughInterviews ? "User Segments Ready" : "Insufficient Data for Segmentation"}
        </h3>
        <p className="text-sm text-(--color-text-muted) max-w-md text-center mb-8 leading-relaxed">
          {hasEnoughInterviews 
            ? "The Segment Module groups your users into meaningul segments. It strictly analyzes interview responses from your simulation and extracts meaning. Click below to generate segments from your data."
            : "You must conduct at least 5 detailed user interviews (1:1 chat) to generate meaningful and strictly grounded segments. Avoids hallucinations by relying only on real conversation."}
        </p>
        
        {!hasEnoughInterviews && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/5 border border-red-500/10 mb-8">
            <span className="text-[12px] font-bold text-red-400">{interviewedCount} / 5 Interviews Completed</span>
          </div>
        )}

        {hasEnoughInterviews && (
          <button
            onClick={handleGenerateSegments}
            disabled={generating}
            className={`px-8 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all ${
              !generating 
                ? "bg-(--color-primary) text-(--color-bg) hover:opacity-90 shadow-lg shadow-(--color-primary)/20" 
                : "bg-(--color-surface) text-(--color-text-muted) cursor-not-allowed opacity-50"
            }`}
          >
            {generating ? <LoadingSpinner size="sm" /> : <Sparkles className="w-4 h-4" />}
            <span>{generating ? "Extracting Meaning..." : "Generate Segments"}</span>
          </button>
        )}
      </div>
    );
  }

  const selectedSegment = selectedSegmentId ? segments.find(c => c.id === selectedSegmentId) : null;

  if (selectedSegment) {
    return (
      <div className="flex-1 overflow-y-auto p-6 h-full bg-transparent scrollbar-thin animate-fadeIn container mx-auto">
        <button
          onClick={() => setSelectedSegmentId(null)}
          className="flex items-center gap-2 text-xs font-semibold text-(--color-text-muted) hover:text-(--color-text) transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Segments</span>
        </button>

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <GlassCard className="p-8 border-(--color-border) bg-(--color-card-bg)">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-(--color-text) mb-2">{selectedSegment.title}</h2>
                <p className="text-sm text-(--color-text-muted) leading-relaxed">
                  {selectedSegment.summary}
                </p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border bg-indigo-500/10 border-indigo-500/20 text-indigo-400">
                <Users className="w-3 h-3" />
                <span className="text-[10px] font-bold">{selectedSegment.size} Agents</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {Object.entries(selectedSegment.emotionalTone || {}).map(([emotion, value]: [string, number], i) => (
                <div key={i} className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-md text-[10px] font-medium text-amber-500 capitalize">
                  {emotion} ({Math.round(value * 100)}%)
                </div>
              ))}
            </div>
          </GlassCard>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Key Patterns */}
            <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-(--color-text)">Key Patterns</h3>
              </div>
              <ul className="space-y-3">
                {selectedSegment.keyPatterns?.map((pattern, i) => (
                  <li key={i} className="text-xs text-(--color-text-secondary) leading-relaxed border-l-2 border-emerald-500/20 pl-3">
                    {pattern}
                  </li>
                ))}
              </ul>
            </GlassCard>

            {/* Conflicts */}
            <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-bold text-(--color-text)">Conflicts & Tensions</h3>
              </div>
              <ul className="space-y-3">
                {selectedSegment.conflicts?.map((conflict, i) => (
                  <li key={i} className="text-xs text-(--color-text-secondary) leading-relaxed border-l-2 border-red-500/20 pl-3">
                    {conflict}
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>

          {/* Quotes */}
          <GlassCard className="p-6 border-(--color-border) bg-(--color-card-bg)">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold text-(--color-text)">Representative Quotes</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {selectedSegment.quotes?.slice(0, 4).map((q, i) => (
                <div key={i} className="p-4 bg-(--color-surface) rounded-[6px] border border-(--color-border)">
                  <p className="text-xs text-(--color-text-secondary) italic">&quot;{q.quote}&quot;</p>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Actions */}
          <div className="flex justify-end gap-4 mt-8">
            <button
              onClick={() => onGeneratePersona(selectedSegment)}
              className="btn-experience-primary px-6 py-2.5 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Synthesized Persona</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="flex-1 overflow-y-auto p-6 h-full bg-transparent scrollbar-thin animate-fadeIn container mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-(--color-text) mb-2">User Segments</h2>
          <p className="text-(--color-text-muted) text-sm max-w-3xl text-balance">
            Behavioral signals from your multi-agent simulation have been extracted and meaningfully segmented based purely on interview data. Select a segment to view insights or generate a synthesized persona.
          </p>
        </div>
        <button
          onClick={handleGenerateSegments}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-xs font-semibold hover:bg-(--color-surface-raised) transition-all disabled:opacity-50"
        >
          {generating ? <LoadingSpinner size="sm" /> : <Sparkles className="w-3.5 h-3.5 text-(--color-primary)" />}
          <span>{generating ? "Regenerating..." : "Regenerate"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {segments.map((segment) => (
          <GlassCard key={segment.id} className="p-6 border-(--color-border) bg-(--color-card-bg) flex flex-col hover:border-(--color-primary)/30 transition-colors">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-(--color-text) text-sm leading-tight line-clamp-1">{segment.title}</h3>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-(--color-primary)/10 text-(--color-primary) shrink-0">
                <Users className="w-3 h-3" />
                <span className="text-[10px] font-bold">{segment.size}</span>
              </div>
            </div>
            <p className="text-xs text-(--color-text-muted) mb-4 line-clamp-2 flex-1">
              {segment.summary}
            </p>
            
            {/* Emotional Tags */}
            <div className="flex flex-wrap gap-1.5 mb-6">
              {Object.entries(segment.emotionalTone || {}).slice(0, 3).map(([emotion], i) => (
                <span key={i} className="px-2 py-0.5 bg-(--color-surface) border border-(--color-border) rounded-sm text-[9px] font-medium text-(--color-text-secondary) capitalize">
                  {emotion}
                </span>
              ))}
            </div>

            <button
              onClick={() => setSelectedSegmentId(segment.id)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-xs font-semibold text-(--color-text) hover:bg-(--color-primary) hover:text-(--color-bg) hover:border-(--color-primary) transition-all"
            >
              View Insights
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
