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
    <div className="w-full max-w-7xl mx-auto px-6 py-8 font-sans relative z-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
        {/* Left Panel: SYSTEM STATUS */}
        <div className="bg-[var(--color-card-bg)] border border-[var(--color-border)] rounded-[6px] p-8 flex flex-col">
          <div className="mb-8">
            <h3 className="text-xs font-sans text-[var(--color-text-muted)] tracking-widest  mb-4">
              System Status
            </h3>
            <h1 className="text-3xl font-semibold mb-3 text-[var(--color-text)]">
              Engine Standing By
            </h1>
            <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
              Upload narrative seeds, analytical reports, policy drafts, or
              story fragments. The network, interviews, empathy maps, and
              synthetic personas will be generated from one console.
            </p>
          </div>

          <div className="flex-1">
            <h3 className="text-xs font-sans text-[var(--color-text-muted)] tracking-widest  mb-6">
              Sequence
            </h3>

            <div className="space-y-6">
              {[
                {
                  num: "01",
                  title: "Network",
                  icon: <Activity className="w-3.5 h-3.5" />,
                  desc: "Visualize a living relationship graph of synthetic agents — their connections, tensions, and behavioral clusters.",
                },
                {
                  num: "02",
                  title: "User Interview",
                  icon: <MessageSquare className="w-3.5 h-3.5" />,
                  desc: "Conduct 1:1 research interviews with any agent to uncover motivations, pain points, and decision patterns.",
                },
                {
                  num: "03",
                  title: "Empathy Mapping",
                  icon: <Brain className="w-3.5 h-3.5" />,
                  desc: "Generate structured empathy maps (Says, Thinks, Does, Feels) from interview data to decode user mental models.",
                },
                {
                  num: "04",
                  title: "Personas",
                  icon: <Users className="w-3.5 h-3.5" />,
                  desc: "Unlock high-fidelity synthetic user profiles with goals, frustrations, biases, and behavioral archetypes.",
                },
              ].map((step, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="w-10 h-10 rounded-[6px] bg-(--color-primary)/5 border border-(--color-primary)/10 flex items-center justify-center shrink-0 text-(--color-primary)">
                    {step.icon}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold mb-1 text-[var(--color-text)] opacity-90">
                      {step.title}
                    </h4>
                    <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: ENGINE CONSOLE */}
        <div className="bg-[var(--color-card-bg)] border border-[var(--color-border)] rounded-[6px] p-8 flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xs font-sans text-[var(--color-text-muted)] tracking-widest  mb-2">
                Engine Console
              </h3>
              <h2 className="text-2xl font-semibold text-[var(--color-text)]">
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
              className="text-[10px] font-sans text-(--color-primary) hover:opacity-80 transition-opacity  tracking-wider underline underline-offset-4"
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
              <h4 className="text-[10px] font-sans text-[var(--color-text-muted)] tracking-widest ">
                01 / Reality Seeds
              </h4>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-40 rounded-[6px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface)]/80 transition-colors flex flex-col items-center justify-center cursor-pointer p-6 text-center group"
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
                    <p className="text-sm font-medium mt-3 text-[var(--color-text)]">
                      Processing Seed...
                    </p>
                  </div>
                ) : seedContent ? (
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-[6px] bg-green-500/20 text-green-500 flex items-center justify-center mb-3">
                      <Check className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-medium text-[var(--color-text)]">
                      Seed Uploaded & Processed
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                      {seedContent.length} characters
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-[6px] bg-(--color-primary)/10 text-(--color-primary) flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-[var(--color-text)] mb-2">
                      Drag files here or click to browse
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto leading-relaxed">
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
              <h4 className="text-[10px] font-sans text-[var(--color-text-muted)] tracking-widest ">
                02 / Simulation Prompt
              </h4>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Forecast how the uploaded material evolves once agents begin reacting across public platforms, memory layers, and narrative pressure surfaces."
                className="w-full h-[120px] flex-1 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-text)] placeholder-[var(--color-text-muted)] focus:border-(--color-primary)/50 focus:outline-none resize-none transition-colors"
                disabled={showLoading}
              />
            </div>

            {/* Section 03: Number of Agents */}
            <div className="space-y-3">
              <h4 className="text-[10px] font-sans text-[var(--color-text-muted)] tracking-widest ">
                03 / Number of Agents
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {AGENT_TIERS.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setAgentTier(tier.id)}
                    disabled={showLoading}
                    className={`relative flex flex-col items-center py-3 px-2 rounded-[6px] border transition-all duration-200 ${
                      agentTier === tier.id
                        ? "border-(--color-primary)/50 bg-(--color-primary)/10 text-[var(--color-text)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface)]/80 hover:border-[var(--color-border)]/80"
                    }`}
                  >
                    <span
                      className={`text-lg font-bold font-sans ${
                        agentTier === tier.id
                          ? "text-(--color-primary)"
                          : "text-[var(--color-text-muted)] opacity-50"
                      }`}
                    >
                      {tier.agents}
                    </span>
                    <span className="text-[10px] font-semibold mt-0.5">
                      {tier.label}
                    </span>
                    {agentTier === tier.id && (
                      <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-(--color-primary)" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full py-4 rounded-[6px] font-bold text-sm flex items-center justify-center gap-3 mt-auto ${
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
    </div>
  );
}
