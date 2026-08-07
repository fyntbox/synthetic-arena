"use client";

import { useRef, useState } from "react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Upload,
  Check,
  Play,
  ArrowRight,
  FileText,
  Activity,
  MessageSquare,
  Brain,
  Users,
  Sparkles,
  Compass,
  RefreshCw,
  Workflow,
  Wand2,
  Lock,
} from "lucide-react";
import { useSubscription } from "../../hooks/useSubscription";
import { PLAN_LIMITS, PlanType } from "../../lib/subscription";
import { UpgradeModal } from "../../components/ui/UpgradeModal";

interface FeatureInputFormProps {
  onSubmit: (data: {
    idea: string;
    targetAudience?: string;
    platform?: string;
    pricing?: string;
    agentCount?: number;
    realitySeeds?: string[];
  }) => Promise<void> | void;
  isLoading: boolean;
}

const AGENT_TIERS = [
  { id: "quick", label: "Quick", agents: 10 },
  { id: "balanced", label: "Balanced", agents: 15 },
  { id: "deep", label: "Deep", agents: 25 },
  { id: "extensive", label: "Extensive", agents: 50 },
] as const;

export function FeatureInputForm({
  onSubmit,
  isLoading,
}: FeatureInputFormProps) {
  const [idea, setIdea] = useState("");
  const [seedContent, setSeedContent] = useState("");
  const [fileName, setFileName] = useState("");
  const [isUploadingSeed, setIsUploadingSeed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [agentTier, setAgentTier] = useState<string>("quick");
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { subscription, loading: subLoading } = useSubscription();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const planLimits = subscription?.plan ? PLAN_LIMITS[subscription.plan as PlanType] : PLAN_LIMITS['free'];


  // Track loading and validation
  const showLoading = isSubmitting || isLoading;
  const isFormValid =
    idea.trim().length > 0 &&
    (seedContent.length > 0 || fileName.length > 0) &&
    !!agentTier;
  const canSubmit = isFormValid && !showLoading;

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
        realitySeeds: fileName
          ? [fileName]
          : seedContent
            ? ["Manual Input Content"]
            : [],
      });
    } catch (err) {
      console.error("Submission error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingSeed(true);
    try {
      const text = await file.text();
      setSeedContent(text);
      setFileName(file.name);

      // Upload to Reality Seeds API automatically
      await fetch("/api/seeds/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: file.name,
          content: text,
        }),
      });

      // Extract Seeds
      await fetch("/api/seeds/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: file.name,
          content: text,
          domain: "general",
        }),
      });
    } catch (error) {
      console.error("File read/upload error:", error);
    } finally {
      setIsUploadingSeed(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 font-sans relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 lg:gap-16 items-stretch">
        {/* Left Panel: SYSTEM STATUS */}
        <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[6px] p-6 sm:p-8 flex flex-col">
          <div className="mb-8">
            <h3 className="text-[13px] font-sans text-(--color-text-muted) mb-4">
              System Status
            </h3>
            <h1 className="text-3xl font-semibold mb-3 text-(--color-text)">
              Engine Standing By
            </h1>
            <p className="text-(--color-text-secondary) text-sm ">
              Upload narrative seeds, analytical reports, policy drafts, or
              story fragments. The network, interviews, empathy maps, and
              synthetic personas will be generated from one console.
            </p>
          </div>

          <div className="flex-1">
            <h3 className="text-[13px] font-sans text-(--color-text-muted) mb-6">
              Sequence
            </h3>

            <div className="space-y-6">
              {[
                {
                  num: "01",
                  title: "Network",
                  icon: <Activity className="w-3.5 h-3.5" />,
                  desc: "Explore agent relationships, tensions, and behavioral patterns.",
                },
                {
                  num: "02",
                  title: "User Interview",
                  icon: <MessageSquare className="w-3.5 h-3.5" />,
                  desc: "Interview agents to uncover real motivations and pain points.",
                },
                {
                  num: "03",
                  title: "Empathy Mapping",
                  icon: <Brain className="w-3.5 h-3.5" />,
                  desc: "Decode user thoughts, feelings, and actions from interactions.",
                },
                {
                  num: "04",
                  title: "Personas",
                  icon: <Users className="w-3.5 h-3.5" />,
                  desc: "Generate realistic user profiles with goals and behaviors.",
                },
                {
                  num: "05",
                  title: "Problem & Strategy",
                  icon: <Compass className="w-3.5 h-3.5" />,
                  desc: "Define the core problem and product direction.",
                },
                {
                  num: "06",
                  title: "User Flow",
                  icon: <RefreshCw className="w-3.5 h-3.5" />,
                  desc: "Map clear, optimized user journeys.",
                },
                {
                  num: "07",
                  title: "Structure",
                  icon: <Workflow className="w-3.5 h-3.5" />,
                  desc: "Design the product’s information architecture.",
                },
                {
                  num: "08",
                  title: "Design Prompts",
                  icon: <Wand2 className="w-3.5 h-3.5" />,
                  desc: "Create ready-to-use UI prompts for design tools.",
                },
              ].map((step, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="w-10 h-10 rounded-[6px] bg-(--color-primary)/5 border border-(--color-primary)/10 flex items-center justify-center shrink-0 text-(--color-primary)">
                    {step.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-1 text-(--color-text) opacity-90">
                      {step.title}
                    </h4>
                    <p className="text-[13px] text-(--color-text-muted) ">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: ENGINE CONSOLE */}
        <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[6px] p-6 sm:p-8 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-[13px] font-sans text-(--color-text-muted) mb-2">
                Engine Console
              </h3>
              <h2 className="text-3xl font-semibold text-(--color-text)">
                Seed the simulation
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setIdea(
                  "A futuristic urban simulation where multiple factions compete for control of a decentralized AI node. One faction values stability and order, while another advocates for radical openness and emergent chaos. Simulate their interactions and the resulting societal shifts.",
                );
                setSeedContent(
                  "Faction A: The Order of the Grid. Faction B: The Flux Nomads. Tension Point: The Core Nexus.",
                );
                setFileName("sample_scenario.txt");
              }}
              className="text-[13px] font-sans text-(--color-primary) hover:opacity-80 transition-opacity underline underline-offset-4"
            >
              Use Sample Scenario
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col flex-1 space-y-8"
          >
            {/* Section 01: Reality Seeds */}
            <div className="space-y-3">
              <h4 className="text-[13px] font-sans text-(--color-text-muted) ">
                01 / Reality Seeds
              </h4>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-40 rounded-[6px] border border-dashed border-(--color-border) bg-(--color-surface) hover:bg-(--color-surface)/80 transition-colors flex flex-col items-center justify-center cursor-pointer p-6 text-center group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".txt,.md,.json"
                  onChange={handleFileUpload}
                />
                {isUploadingSeed ? (
                  <div className="flex flex-col items-center">
                    <LoadingSpinner size="sm" />
                    <p className="text-sm font-medium mt-3 text-(--color-text)">
                      Processing Seed...
                    </p>
                  </div>
                ) : seedContent ? (
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-[6px] bg-green-500/20 text-green-500 flex items-center justify-center mb-3">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-(--color-text)">
                      Seed Uploaded & Processed
                    </p>
                    <p className="text-[13px] text-(--color-text-muted) mt-1">
                      {seedContent.length} characters
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-[6px] bg-(--color-primary)/10 text-(--color-primary) flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-(--color-text) mb-2">
                      Drag files here or click to browse
                    </p>
                    <p className="text-[13px] text-(--color-text-muted) max-w-sm mx-auto ">
                      Upload the source material that should drive ontology
                      extraction, graph construction, and the downstream
                      simulation.
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Section 02: Simulation Prompt */}
            <div className="space-y-3 flex-1 flex flex-col">
              <h4 className="text-[13px] font-sans text-(--color-text-muted) ">
                02 / Simulation Prompt
              </h4>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Forecast how the uploaded material evolves once agents begin reacting across public platforms, memory layers, and narrative pressure surfaces."
                className="w-full min-h-[160px] sm:min-h-[200px] flex-1 rounded-[6px] border border-(--color-border) bg-(--color-surface) p-4 text-sm text-(--color-text) placeholder-(--color-text-muted) focus:border-(--color-primary)/50 focus:outline-none resize-none transition-colors"
                disabled={showLoading}
              />
            </div>

            {/* Section 03: Number of Agents */}
            <div className="space-y-3">
              <h4 className="text-[13px] font-sans text-(--color-text-muted) ">
                03 / Number of Agents
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AGENT_TIERS.map((tier) => {
                  const isLocked = !subLoading && (tier.agents > (planLimits?.agents || 10));
                  
                  return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => {
                      if (isLocked) {
                        setShowUpgradeModal(true);
                      } else {
                        setAgentTier(tier.id);
                      }
                    }}
                    disabled={showLoading}
                    className={`relative flex flex-col items-center py-3 px-2 rounded-[6px] border transition-all duration-200 ${
                      agentTier === tier.id && !isLocked
                        ? "border-(--color-primary)/50 bg-(--color-primary)/10 text-(--color-text)"
                        : isLocked 
                          ? "border-(--color-border)/30 bg-(--color-surface)/30 text-(--color-text-muted) opacity-50 cursor-not-allowed"
                          : "border-(--color-border) bg-(--color-surface) text-(--color-text-muted) hover:bg-(--color-surface)/80 hover:border-(--color-border)/80"
                    }`}
                  >
                    <span
                      className={`text-lg font-semibold font-sans flex items-center gap-1 ${
                        agentTier === tier.id && !isLocked
                          ? "text-(--color-primary)"
                          : "text-(--color-text-muted)"
                      } ${!isLocked && agentTier !== tier.id ? "opacity-50" : ""}`}
                    >
                      {tier.agents}
                      {isLocked && <Lock className="w-3.5 h-3.5 ml-0.5" />}
                    </span>
                    <span className="text-[13px] font-semibold mt-0.5">
                      {tier.label}
                    </span>
                    {agentTier === tier.id && !isLocked && (
                      <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-(--color-primary)" />
                    )}
                  </button>
                )})}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full py-4 rounded-[6px] font-semibold text-sm flex items-center justify-center gap-3 mt-auto ${
                canSubmit ? "btn-experience-primary" : "btn-experience-disabled"
              }`}
            >
              {showLoading ? (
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
          </form>
        </div>
      </div>
      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)} 
        message="Upgrade to unlock more agents and deeper simulations."
      />
    </div>
  );
}
