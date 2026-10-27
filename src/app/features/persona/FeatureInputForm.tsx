"use client";

import { useState } from "react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  ArrowRight,
  Activity,
  MessageSquare,
  Brain,
  Users,
  Sparkles,
  Compass,
  RefreshCw,
  Workflow,
  Wand2,
  FileUp,
} from "lucide-react";

interface FeatureInputFormProps {
  onSubmit: (data: {
    idea: string;
    targetAudience?: string;
    platform?: string;
    pricing?: string;
    agentCount?: number;
    realitySeeds?: string[];
  }) => Promise<void> | void;
  onDataDirectSubmit?: (data: { idea: string }) => Promise<void> | void;
  isLoading: boolean;
}

const AGENT_TIERS = [
  { id: "10", label: "Quick", agents: 10 },
  { id: "20", label: "Standard", agents: 20 },
  { id: "50", label: "Deep", agents: 50 },
  { id: "75", label: "Extensive", agents: 75 },
  { id: "100", label: "Massive", agents: 100 },
] as const;

const SIMULATION_SEQUENCE = [
  {
    num: "01",
    title: "Network",
    icon: Activity,
    desc: "Agent relationships, tensions, and behavioral dynamics.",
  },
  {
    num: "02",
    title: "User Interview",
    icon: MessageSquare,
    desc: "1:1 probing to uncover genuine motivations and pain points.",
  },
  {
    num: "03",
    title: "Empathy Mapping",
    icon: Brain,
    desc: "Decode user thoughts, feelings, sayings, and actions.",
  },
  {
    num: "04",
    title: "Personas",
    icon: Users,
    desc: "Realistic synthetic profiles with distinct goals and biases.",
  },
  {
    num: "05",
    title: "Problem & Strategy",
    icon: Compass,
    desc: "Define the core problem statement and strategic direction.",
  },
  {
    num: "06",
    title: "User Flow",
    icon: RefreshCw,
    desc: "Step-by-step user journey mapping with branch decisions.",
  },
  {
    num: "07",
    title: "Structure",
    icon: Workflow,
    desc: "Information architecture and structural navigation maps.",
  },
  {
    num: "08",
    title: "Design Prompts",
    icon: Wand2,
    desc: "Ready-to-use UI generation briefs for Stitch, Figma, v0.",
  },
];

export function FeatureInputForm({
  onSubmit,
  onDataDirectSubmit,
  isLoading,
}: FeatureInputFormProps) {
  const [idea, setIdea] = useState("");
  const [agentTier, setAgentTier] = useState<string>("10");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDataSubmitting, setIsDataSubmitting] = useState(false);

  // Track loading and validation
  const showLoading = isSubmitting || isDataSubmitting || isLoading;
  const isFormValid = idea.trim().length > 0 && !!agentTier;
  const canSubmit = isFormValid && !showLoading;

  const handleDataDirectClick = async () => {
    if (showLoading) return;
    setIsDataSubmitting(true);
    try {
      if (onDataDirectSubmit) {
        await onDataDirectSubmit({ idea: idea.trim() });
      }
    } catch (err) {
      console.error("Data direct error:", err);
    } finally {
      setIsDataSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    try {
      const selectedTier =
        AGENT_TIERS.find((t) => t.id === agentTier) || AGENT_TIERS[0];

      await onSubmit({
        idea: idea.trim(),
        agentCount: selectedTier.agents,
        realitySeeds: [],
      });
    } catch (err) {
      console.error("Submission error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 font-sans relative z-10">
      <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">

        {/* ==================== LEFT SIDE: SIMULATION SEQUENCE (2-COLUMN CARDS) ==================== */}
        <div className="w-full lg:w-[460px] xl:w-[500px] shrink-0 shadow-xs flex flex-col">
          <div className="mb-4 pb-3">
            <div className="flex items-center gap-2 text-(--color-primary) mb-1">
              <Workflow className="w-4 h-4" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-(--color-text-muted)">
                Simulation Sequence
              </h3>
            </div>
            <p className="text-[12px] text-(--color-text-secondary) leading-relaxed">
              The 8-phase pipeline generated through multi-agent interactions:
            </p>
          </div>

          {/* 2-Column Grid for Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SIMULATION_SEQUENCE.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="group relative flex flex-col justify-between p-3 rounded-[6px] border border-(--color-border)/70 bg-(--color-surface)/60 hover:bg-(--color-surface) hover:border-(--color-primary)/30 transition-all shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <div className="w-7 h-7 rounded-[5px] bg-(--color-primary)/10 border border-(--color-primary)/20 flex items-center justify-center text-(--color-primary) shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[10px] font-mono text-(--color-text-muted) px-1.5 py-0.5 rounded bg-(--color-border)/40">
                        {step.num}
                      </span>
                    </div>
                    <h4 className="text-[13px] font-semibold text-(--color-text) mb-1 leading-tight">
                      {step.title}
                    </h4>
                    <p className="text-[11px] text-(--color-text-muted) leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ==================== RIGHT SIDE: ENGINE CONSOLE ==================== */}
        <div className="flex-1 min-w-0 w-full bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-6 sm:p-8 flex flex-col shadow-sm">
          {/* Header (Sample Product button moved below textarea) */}
          <div className="mb-6">
            <h3 className="text-[13px] font-sans text-(--color-text-muted) mb-1">
              Engine Console
            </h3>
            <h2 className="text-xl font-semibold text-(--color-text)">
              Prompt the simulation
            </h2>
            <p className="text-[13px] text-(--color-text-secondary) mt-1">
              Describe your product details, what it is, and the research scenario. The engine synthesizes all agents and artifacts from your prompt alone.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col space-y-6">
            {/* Section 01: Product Details & Simulation Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[13px] font-sans font-medium text-(--color-text-muted)">
                  01 / Product Details & Simulation Prompt
                </h4>
                <span className="text-[12px] text-(--color-text-muted)">
                  {idea.length} characters
                </span>
              </div>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Describe your product, service, or feature in detail (what it does, target users, core capabilities) and define the simulation scenario (user dilemmas, tensions, friction points, or research questions for the agents)..."
                className="w-full min-h-[180px] sm:min-h-[220px] rounded-[6px] border border-(--color-border) bg-(--color-surface) p-4 text-sm text-(--color-text) placeholder-(--color-text-muted) focus:border-(--color-primary) focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 resize-none transition-colors leading-relaxed shadow-none"
                style={{ outline: "none", boxShadow: "none" }}
                disabled={showLoading}
              />
              {/* Use Sample Product — positioned BELOW textarea */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <p className="text-[12px] text-(--color-text-muted)">
                  Be detailed about product features, target audience, and research goals.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIdea(
                      "Product: Synex AI — An enterprise UX research synthesis platform that transforms raw customer interview transcripts into actionable empathy maps, user journey flows, and problem briefs. Target audience includes Senior UX Researchers, Product Managers, and Design Directors who currently spend 15+ hours per sprint manually tagging quotes in spreadsheets. Simulate how these diverse product stakeholders evaluate our automated synthesis, their skepticism regarding AI accuracy, and their critical adoption friction points."
                    );
                  }}
                  className="inline-flex items-center gap-1.5 text-[12px] font-sans font-medium text-(--color-primary) hover:opacity-80 transition-opacity underline underline-offset-4 cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Use Sample Product</span>
                </button>
              </div>
            </div>

            {/* Section 02: Number of Agents (10, 20, 50, 75, 100) */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[13px] font-sans font-medium text-(--color-text-muted)">
                  02 / Number of Agents
                </h4>
                <span className="text-[12px] text-(--color-text-muted)">
                  Select target cohort density
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {AGENT_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setAgentTier(tier.id)}
                    disabled={showLoading}
                    className={`relative flex flex-col items-center py-3.5 px-3 rounded-[6px] border transition-all duration-200 cursor-pointer ${agentTier === tier.id
                        ? "border-(--color-primary)/50 bg-(--color-primary)/10 text-(--color-text) shadow-xs"
                        : "border-(--color-border) bg-(--color-surface) text-(--color-text-muted) hover:bg-(--color-surface)/80 hover:border-(--color-border)/80"
                      }`}
                  >
                    <span
                      className={`text-xl font-semibold font-sans flex items-center gap-1 ${agentTier === tier.id
                          ? "text-(--color-primary)"
                          : "text-(--color-text-muted) opacity-50"
                        }`}
                    >
                      {tier.agents}
                    </span>
                    <span className="text-[13px] font-semibold mt-0.5">
                      {tier.label}
                    </span>
                    {agentTier === tier.id && (
                      <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-(--color-primary)" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons: Start Simulation + I have data */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="submit"
                disabled={!canSubmit}
                className={`w-full py-4 rounded-[6px] font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer ${
                  canSubmit ? "btn-experience-primary" : "btn-experience-disabled"
                }`}
              >
                {showLoading && !isDataSubmitting ? (
                  <div className="flex items-center gap-3">
                    <LoadingSpinner size="sm" />
                    <span>Generating agents...</span>
                  </div>
                ) : (
                  <>
                    <span>Start Simulation</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDataDirectClick}
                disabled={showLoading}
                className="w-full py-4 px-4 rounded-[6px] font-semibold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer border border-(--color-primary)/40 bg-(--color-primary)/10 hover:bg-(--color-primary)/20 text-(--color-text) hover:border-(--color-primary)/60 shadow-xs active:scale-[0.99] disabled:opacity-50"
                title="Upload research documents directly (PDF, Word, Markdown) to synthesize Empathy Maps without synthetic agents"
              >
                {isDataSubmitting ? (
                  <div className="flex items-center gap-2.5">
                    <LoadingSpinner size="sm" />
                    <span>Opening Empathy Mapping...</span>
                  </div>
                ) : (
                  <>
                    <FileUp className="w-4 h-4 text-(--color-primary)" />
                    <span>I have data</span>
                    <span className="text-[11px] font-mono text-(--color-text-muted) px-1.5 py-0.5 rounded bg-(--color-surface) border border-(--color-border) ml-1 hidden lg:inline">
                      Direct Upload
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
