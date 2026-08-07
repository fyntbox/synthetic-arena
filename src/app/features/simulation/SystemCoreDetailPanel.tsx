import React from "react";
import {
  X,
  Cpu,
  Database,
  MessageSquare,
  Zap,
  Target,
  Layers,
  Eye,
  FileText,
} from "lucide-react";
import { FeatureInput } from "../../lib/types";
import { motion, AnimatePresence } from "framer-motion";

interface SystemCoreDetailPanelProps {
  featureInput: FeatureInput;
  agentCount: number;
  onClose: () => void;
}

export function SystemCoreDetailPanel({
  featureInput,
  agentCount,
  onClose,
}: SystemCoreDetailPanelProps) {
  const [previewSeed, setPreviewSeed] = React.useState<string | null>(null);

  return (
    <div className="h-full animate-in slide-in-from-right duration-300">
      <div className="h-full flex flex-col bg-(--color-surface) border border-(--color-border) rounded-[6px] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-(--color-border) bg-black/[0.02] dark:bg-white/[0.02] relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4 text-(--color-text-muted)" />
          </button>

          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-[6px] bg-black/5 dark:bg-white/5 border border-(--color-border) flex items-center justify-center">
              <Cpu className="w-6 h-6 text-(--color-text)" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-(--color-primary) mb-1">
                System Core
              </h2>
              <p className="text-[13px] text-(--color-text-muted) font-semibold">
                Simulation Intelligence
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1">
            <div className="bg-black/5 dark:bg-white/5 p-3 rounded-[6px] border border-(--color-border) flex items-center justify-between">
              <div className="flex items-center gap-2 text-(--color-text-muted)">
                <Target className="w-3 h-3" />
                <span className="text-[13px] font-semibold">Active Agents</span>
              </div>
              <p className="text-xl font-semibold text-(--color-text)">
                {agentCount}
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-thin bg-(--color-bg)">
          {/* Section: Reality Seeds */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-4 h-4 text-(--color-primary)" />
              <h3 className="text-[13px] font-semibold text-(--color-text-muted)">
                Reality Seeds
              </h3>
            </div>
            <div className="space-y-3">
              {(featureInput.realitySeeds || []).map((seed, i) => (
                <div
                  key={i}
                  className="p-3 bg-white dark:bg-white/5 rounded-[6px] border border-(--color-border) group hover:border-(--color-primary) transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-(--color-text-muted) font-mono text-[13px]">
                      0{i + 1}
                    </span>
                    <p className="text-sm text-(--color-text) font-medium">
                      {seed}
                    </p>
                  </div>
                  <button
                    onClick={() => setPreviewSeed(seed)}
                    className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-(--color-text-muted) hover:text-(--color-primary) transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {(!featureInput.realitySeeds ||
                featureInput.realitySeeds.length === 0) && (
                <p className="text-sm text-(--color-text-muted) italic">
                  No context seeds provided for this session.
                </p>
              )}
            </div>
          </div>

          {/* Section: Simulation Prompt */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="w-4 h-4 text-(--color-primary)" />
              <h3 className="text-[13px] font-semibold text-(--color-text-muted)">
                Simulation Prompt
              </h3>
            </div>
            <div className="p-4 bg-white dark:bg-white/5 rounded-[6px] border border-(--color-border) relative">
              <div className="absolute top-0 left-0 w-1 h-full bg-(--color-primary)" />
              <p className="text-sm text-(--color-text) whitespace-pre-wrap">
                {featureInput.idea}
              </p>
            </div>
          </div>

          {/* Section: Infrastructure Details */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4 text-amber-500" />
              <h3 className="text-[13px] font-semibold text-(--color-text-muted)">
                Environment Config
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <div className="flex justify-between items-center py-2 border-b border-(--color-border)">
                <span className="text-[13px] text-(--color-text-muted)">
                  Synthesis Precision
                </span>
                <span className="text-[13px] font-semibold text-(--color-text)">
                  High Fidelity
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-(--color-border)">
                <span className="text-[13px] text-(--color-text-muted)">
                  Behavioral Consistency
                </span>
                <span className="text-[13px] font-semibold text-(--color-text)">
                  Strict
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-(--color-border)">
                <span className="text-[13px] text-(--color-text-muted)">
                  Memory State
                </span>
                <span className="text-[13px] font-semibold text-(--color-text)">
                  Persistent
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-black/5 dark:bg-white/5 border-t border-(--color-border)">
          <div className="flex items-center gap-3 text-(--color-text-muted)">
            <Zap className="w-4 h-4 animate-pulse" />
            <p className="text-[13px] font-medium ">
              System functioning within normal parameters
            </p>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      <AnimatePresence>
        {previewSeed && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewSeed(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl max-h-[80vh] bg-(--color-card-bg) border border-(--color-border) rounded-[12px] flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-(--color-border) flex items-center justify-between bg-black/5 dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-(--color-primary)/10 rounded-[6px]">
                    <FileText className="w-5 h-5 text-(--color-primary)" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-(--color-text)">
                      {previewSeed}
                    </h3>
                    <p className="text-[13px] text-(--color-text-muted) font-semibold">
                      Reality Seed Content
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewSeed(null)}
                  className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5 text-(--color-text-muted)" />
                </button>
              </div>
              <div className="p-8 overflow-y-auto text-sm text-(--color-text) font-mono whitespace-pre-wrap bg-(--color-bg)">
                {/* Simulated content preview */}
                <span className="text-(--color-primary) opacity-40 font-semibold block mb-4">
                  // Source Context Extracted
                </span>
                This document serves as a "Reality Seed" for the current
                synthetic simulation. It provides the grounding ontology and
                contextual constraints that the agents use to generate their
                responses and behaviors.
                {"\n\n"}
                By injecting this seed into the simulation core, we ensure that
                the synthetic user base is operating with the same information
                set and narrative pressures as your real-world target audience.
                {"\n\n"}
                <div className="p-4 bg-black/5 dark:bg-white/5 rounded-[6px] border border-(--color-border) mt-4">
                  <span className="text-[13px] font-semibold text-(--color-text-muted) mb-2 block">
                    Extracted Meta-Signals
                  </span>
                  <ul className="space-y-2 list-disc list-inside">
                    <li>
                      Primary Domain: {featureInput.platform || "General"}
                    </li>
                    <li>Context Grounding: High</li>
                    <li>Ontology Version: v4.2</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
