/**
 * EmpathyMappingPanel - Synthesizes and displays empathy maps from agent interviews
 * or direct user research document uploads (.pdf, .doc, .docx, .md, .txt).
 */

"use client";

import React, { useState, useRef } from "react";
import { Persona, ChatMessage } from "../../lib/types";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import {
  Brain,
  MessageSquare,
  Zap,
  Heart,
  Target,
  MousePointer2,
  ShieldAlert,
  Sparkles,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
  Users,
  Layers,
  HelpCircle,
  FileUp,
  FileText,
  FileCode,
  Upload,
  Check,
  AlertCircle,
  UserCheck,
  Search,
  BookOpen,
} from "lucide-react";

export interface GroupEmpathyMap {
  id: string;
  segmentName: string;
  description: string;
  contributingAgentNames: string[];
  contributingAgentIds: string[];
  says: string[];
  thinks: string[];
  does: string[];
  feels: string[];
  pains: string[];
  gains: string[];
}

/** Shape of a single persona's empathy map */
export interface PersonaEmpathyMap {
  says: string[];
  thinks: string[];
  does: string[];
  feels: string[];
  pains: string[];
  gains: string[];
}

export interface DocumentAnalysis {
  targetedUser: {
    title: string;
    summary: string;
    demographics: string[];
    coreNeeds: string[];
    currentFrustrations: string[];
  };
  interviewersAndParticipants: {
    interviewers: Array<{ name: string; role: string }>;
    participants: Array<{
      name: string;
      role: string;
      context?: string;
      highlightQuote?: string;
    }>;
    methodology: string;
  };
  researchScope: {
    objective: string;
    keyFindings: string[];
  };
}

interface EmpathyMappingPanelProps {
  personas: Persona[];
  chatHistories: Record<string, ChatMessage[]>;
  empathyMaps: Record<string, PersonaEmpathyMap>;
  groupEmpathyMaps?: GroupEmpathyMap[];
  onGenerateMap?: (personaId: string) => Promise<void>;
  onGenerateGroupMaps?: (mapCount?: number) => Promise<void>;
  isGeneratingGroupMaps?: boolean;
  approvedPersonaIds: Set<string>;
  generatingForPersonaId: string | null;
  onNavigateToChat: (personaId?: string) => void;
  isDirectData?: boolean;
  simulationId?: string;
  onNavigateToSegments?: () => void;
  onPersonasCreated?: (personas: Persona[]) => void;
  onGroupEmpathyMapsUpdated?: (maps: GroupEmpathyMap[]) => void;
}

const SAMPLE_INTERVIEW_TRANSCRIPT = `# Enterprise UX Research Study: Discovery Interviews
**Study Objective:** Evaluating automated qualitative research synthesis and workflow friction in enterprise teams.
**Lead Interviewer:** Elena Rostova (Staff UX Researcher)
**Secondary Interviewer:** Marcus Vance (Design Operations Lead)

---
### Interview 01: Dr. Aris Thorne (Head of Design Systems & Architecture)
- ** Elena Rostova:** What is your biggest challenge when consolidating customer research into design systems?
- **Dr. Thorne:** "We spend 20 hours every sprint manually re-reading recordings and tagging spreadsheets. It is brutally slow, and by the time we map pain points to Figma components, engineering has already sprinted ahead with untested assumptions. I don't need generic AI fluff; I need grounded traceability back to verbatim user quotes."
- ** Elena Rostova:** How do you feel about automated empathy mapping?
- **Dr. Thorne:** "I am deeply skeptical of black-box summaries. If an AI proposes an empathy quadrant, I must be able to inspect the exact timestamp or quote. Without provenance, design leads will never trust the synthesis."

---
### Interview 02: Maya Lin (Senior Product Manager, Growth & Onboarding)
- **Marcus Vance:** What metrics dictate success for your onboarding redesign?
- **Maya Lin:** "Time to first value and activation rates. Right now, qualitative feedback is scattered across Slack, Gong calls, and Zendesk tickets. We don't have a shared mental model between design, PM, and engineering. I feel constant anxiety that we are optimizing for vanity metrics instead of solving real user frustration."
- **Marcus Vance:** What would an ideal automated synthesis deliver?
- **Maya Lin:** "Give me 1-2 sharp behavioral segments with clear pain/gain tradeoffs, so I can immediately justify our roadmap priorities to the VP of Product."`;

export function EmpathyMappingPanel({
  personas,
  chatHistories,
  empathyMaps,
  groupEmpathyMaps = [],
  onGenerateGroupMaps,
  isGeneratingGroupMaps = false,
  onNavigateToChat,
  isDirectData = false,
  simulationId,
  onNavigateToSegments,
  onPersonasCreated,
  onGroupEmpathyMapsUpdated,
}: EmpathyMappingPanelProps) {
  const [selectedMapIndex, setSelectedMapIndex] = useState(0);

  // ── Document Upload State ──────────────────────────────────────────────────
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzingDoc, setIsAnalyzingDoc] = useState(false);
  const [docAnalysis, setDocAnalysis] = useState<DocumentAnalysis | null>(null);
  const [docEmpathyMaps, setDocEmpathyMaps] = useState<GroupEmpathyMap[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active display maps (either from document synthesis or cohort generation)
  const displayMaps = docEmpathyMaps.length > 0 ? docEmpathyMaps : groupEmpathyMaps;

  // Compute interview statistics for every persona (for synthetic interview mode)
  const personaStats = personas.map((p) => {
    const msgs = chatHistories[p.id] || [];
    const userCount = msgs.filter((m) => m.role === "user").length;
    const assistantCount = msgs.filter((m) => m.role === "assistant").length;
    const questionsAnswered = Math.min(userCount, assistantCount);
    const isCompleted = questionsAnswered >= 5;
    return {
      persona: p,
      questionsAnswered,
      isCompleted,
      messages: msgs,
    };
  });

  const completedInterviews = personaStats.filter((s) => s.isCompleted);
  const completedCount = completedInterviews.length;

  let unlockedMaps = 0;
  if (completedCount >= 15) {
    unlockedMaps = Math.min(5, Math.max(3, Math.floor(completedCount / 5)));
  } else if (completedCount >= 10) {
    unlockedMaps = 2;
  } else if (completedCount >= 5) {
    unlockedMaps = 1;
  }

  // ── File Selection Handler ────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setUploadError(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setUploadError(null);
    }
  };

  // ── Process & Analyze Document ───────────────────────────────────────────
  const processDocument = async (fileToProcess?: File | null, customText?: string) => {
    const file = fileToProcess !== undefined ? fileToProcess : selectedFile;
    if (!file && !customText) {
      setUploadError("Please select a document file (.pdf, .doc, .docx, .md, .txt) or use sample data.");
      return;
    }

    setIsAnalyzingDoc(true);
    setUploadError(null);

    try {
      let res: Response;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        if (simulationId) formData.append("simulationId", simulationId);
        res = await fetch("/api/empathy-map/from-document", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/empathy-map/from-document", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rawText: customText,
            fileName: "sample_interview_transcript.md",
            simulationId,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze document.");
      }

      if (data.documentAnalysis) {
        setDocAnalysis(data.documentAnalysis);
      }
      if (data.empathyMaps && Array.isArray(data.empathyMaps)) {
        setDocEmpathyMaps(data.empathyMaps);
        setSelectedMapIndex(0);
        if (onGroupEmpathyMapsUpdated) {
          onGroupEmpathyMapsUpdated(data.empathyMaps);
        }
      }
      if (data.personas && Array.isArray(data.personas) && data.personas.length > 0 && onPersonasCreated) {
        onPersonasCreated(data.personas);
      }
    } catch (err: any) {
      console.error("Document analysis error:", err);
      setUploadError(err.message || "Failed to process research document. Please check the file format.");
    } finally {
      setIsAnalyzingDoc(false);
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto scrollbar-thin font-sans bg-(--color-bg)">
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 pb-20">

        {/* ─── Top Header ─────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono text-(--color-primary) uppercase font-semibold px-2 py-0.5 rounded bg-(--color-primary)/10 border border-(--color-primary)/20">
                {isDirectData ? "Direct Data Synthesis" : "Qualitative Synthesis Engine"}
              </span>
            </div>
            <h2 className="text-xl font-semibold text-(--color-text)">
              {isDirectData ? "Document-Grounded Empathy Mapping" : "Population Empathy Mapping"}
            </h2>
            <p className="text-sm text-(--color-text-secondary) mt-1 max-w-3xl">
              {isDirectData
                ? "Upload user research transcripts or documents (.pdf, .doc, .docx, .md). The AI thoroughly analyzes targeted users and research interviewers, then synthesizes 1-2 calibrated empathy maps."
                : "Synthesize collective mental models, fears, and behaviors from 1:1 agent interviews. Each agent must answer 5 questions to qualify."}
            </p>
          </div>

          {/* Status Counter */}
          {!isDirectData && (
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="p-3.5 rounded-[6px] border border-(--color-border) bg-(--color-card-bg) flex flex-col items-center justify-center">
                <span className="text-xl font-semibold text-(--color-text)">{personas.length}</span>
                <span className="text-[11px] text-(--color-text-muted) uppercase font-medium">Total Agents</span>
              </div>
              <div className="p-3.5 rounded-[6px] border border-(--color-border) bg-(--color-card-bg) flex flex-col items-center justify-center">
                <span className={`text-xl font-semibold ${completedCount >= 5 ? "text-emerald-500" : "text-amber-500"}`}>
                  {completedCount}
                </span>
                <span className="text-[11px] text-(--color-text-muted) uppercase font-medium">Interviews (5 Qs)</span>
              </div>
              <div className="p-3.5 rounded-[6px] border border-(--color-border) bg-(--color-card-bg) flex flex-col items-center justify-center">
                <span className="text-xl font-semibold text-(--color-primary)">{unlockedMaps}</span>
                <span className="text-[11px] text-(--color-text-muted) uppercase font-medium">Maps Unlocked</span>
              </div>
            </div>
          )}
        </div>

        {/* ─── DOCUMENT UPLOAD MODULE (Shown in Direct Data Mode or optionally) ─── */}
        {(isDirectData || personas.length === 0 || docAnalysis !== null) && (
          <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-(--color-border)">
              <div>
                <h3 className="text-base font-semibold text-(--color-text) flex items-center gap-2">
                  <FileUp className="w-4 h-4 text-(--color-primary)" />
                  Upload User Research Data
                </h3>
                <p className="text-[12px] text-(--color-text-muted) mt-0.5">
                  Supported formats: PDF (.pdf), Microsoft Word (.docx, .doc), Markdown (.md), Plain Text (.txt, .json)
                </p>
              </div>

              {/* Sample Document Quick Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  processDocument(null, SAMPLE_INTERVIEW_TRANSCRIPT);
                }}
                disabled={isAnalyzingDoc}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-(--color-surface) border border-(--color-border) text-xs font-medium text-(--color-primary) hover:bg-(--color-surface)/80 transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Use Sample Research Transcript</span>
              </button>
            </div>

            {/* Drag & Drop Dropzone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-8 rounded-[8px] border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center ${
                isDragOver
                  ? "border-(--color-primary) bg-(--color-primary)/5"
                  : selectedFile
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-(--color-border) hover:border-(--color-primary)/40 hover:bg-(--color-surface)/50"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.md,.txt,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              {selectedFile ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
                    <FileText className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-(--color-text)">{selectedFile.name}</p>
                  <p className="text-xs text-(--color-text-muted)">
                    {(selectedFile.size / 1024).toFixed(1)} KB · Ready to analyze
                  </p>
                  <span className="text-[11px] text-(--color-primary) underline mt-1">Click to change file</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-(--color-surface) border border-(--color-border) flex items-center justify-center text-(--color-text-muted)">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-medium text-(--color-text)">
                    Drag and drop your research document here, or <span className="text-(--color-primary) underline">browse</span>
                  </p>
                  <p className="text-xs text-(--color-text-muted)">
                    PDF, DOC, DOCX, MD, or TXT (Max 25MB)
                  </p>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {uploadError && (
              <div className="p-3.5 rounded-[6px] bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Analyze & Generate Trigger Button */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-(--color-text-muted)">
                The AI reads all verbatim transcripts, extracts participants and target audience, and grounds empathy maps in real findings.
              </span>
              <button
                type="button"
                onClick={() => processDocument()}
                disabled={isAnalyzingDoc || (!selectedFile && !docAnalysis)}
                className="w-full sm:w-auto px-6 py-3 rounded-[6px] btn-experience-primary text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-40 shrink-0"
              >
                {isAnalyzingDoc ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Analyzing Document Thoroughly...</span>
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4" />
                    <span>{docAnalysis ? "Re-Analyze Document" : "Analyze Document & Generate Empathy Maps"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ─── AI DOCUMENT ANALYSIS RESULTS CARD ──────────────────────────── */}
        {docAnalysis && (
          <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-6 sm:p-8 space-y-6 shadow-xs animate-fadeIn">
            <div className="pb-3 border-b border-(--color-border) flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono font-semibold text-emerald-500 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Document Thoroughly Analyzed
                </span>
                <h3 className="text-xl font-semibold text-(--color-text) mt-1">
                  Research Discovery Breakdown
                </h3>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-(--color-surface) border border-(--color-border) text-(--color-text-muted)">
                {docAnalysis.interviewersAndParticipants.methodology}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Box 1: Targeted User */}
              <div className="p-5 rounded-[6px] bg-(--color-surface) border border-(--color-border) space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-(--color-primary)" />
                    <h4 className="text-sm font-semibold text-(--color-text)">Targeted User</h4>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-(--color-primary)/10 text-(--color-primary) border border-(--color-primary)/20">
                    Primary Cohort
                  </span>
                </div>
                <div>
                  <h5 className="text-[13px] font-semibold text-(--color-text)">
                    {docAnalysis.targetedUser.title}
                  </h5>
                  <p className="text-[12px] text-(--color-text-secondary) mt-1 leading-relaxed">
                    {docAnalysis.targetedUser.summary}
                  </p>
                </div>

                {/* Demographics / Attributes */}
                {docAnalysis.targetedUser.demographics.length > 0 && (
                  <div>
                    <span className="text-[11px] font-semibold text-(--color-text-muted) uppercase">Attributes:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {docAnalysis.targetedUser.demographics.map((d, i) => (
                        <span key={i} className="text-[11px] px-2 py-0.5 rounded bg-(--color-card-bg) border border-(--color-border) text-(--color-text)">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Core Needs */}
                {docAnalysis.targetedUser.coreNeeds.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <span className="text-[11px] font-semibold text-emerald-500 uppercase">Core Needs:</span>
                    <ul className="space-y-1">
                      {docAnalysis.targetedUser.coreNeeds.map((need, i) => (
                        <li key={i} className="text-[12px] text-(--color-text-secondary) flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{need}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Box 2: Interviewers & Participants */}
              <div className="p-5 rounded-[6px] bg-(--color-surface) border border-(--color-border) space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-purple-400" />
                    <h4 className="text-sm font-semibold text-(--color-text)">Interviewers & Participants</h4>
                  </div>
                  <span className="text-[10px] font-mono text-(--color-text-muted)">
                    {docAnalysis.interviewersAndParticipants.participants.length} Interviewed
                  </span>
                </div>

                {/* Interviewers Identified */}
                <div>
                  <span className="text-[11px] font-semibold text-(--color-text-muted) uppercase">Conducted By:</span>
                  <div className="space-y-1 mt-1">
                    {docAnalysis.interviewersAndParticipants.interviewers.map((inv, i) => (
                      <div key={i} className="flex items-center gap-2 text-[12px] text-(--color-text)">
                        <UserCheck className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        <span className="font-medium">{inv.name}</span>
                        <span className="text-[11px] text-(--color-text-muted)">({inv.role})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Participants List */}
                <div className="space-y-1.5 pt-2 border-t border-(--color-border)/70">
                  <span className="text-[11px] font-semibold text-(--color-text-muted) uppercase">Identified Interviewees:</span>
                  <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin pr-1">
                    {docAnalysis.interviewersAndParticipants.participants.map((p, i) => (
                      <div key={i} className="p-2 rounded bg-(--color-card-bg) border border-(--color-border) text-[11px] space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-(--color-text)">{p.name}</span>
                          <span className="text-(--color-text-muted)">{p.role}</span>
                        </div>
                        {p.highlightQuote && (
                          <p className="text-[11px] text-(--color-text-secondary) italic pt-0.5">
                            "{p.highlightQuote}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Box 3: Research Scope & Findings */}
              <div className="p-5 rounded-[6px] bg-(--color-surface) border border-(--color-border) space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <h4 className="text-sm font-semibold text-(--color-text)">Scope & Findings</h4>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-(--color-text-muted) uppercase">Research Objective:</span>
                  <p className="text-[12px] text-(--color-text-secondary) mt-1 leading-relaxed">
                    {docAnalysis.researchScope.objective}
                  </p>
                </div>

                {/* Key Findings List */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-amber-400 uppercase">Qualitative Observations:</span>
                  <ul className="space-y-1.5">
                    {docAnalysis.researchScope.keyFindings.map((finding, i) => (
                      <li key={i} className="text-[12px] text-(--color-text-secondary) flex items-start gap-1.5 leading-relaxed">
                        <span className="text-amber-500 font-bold shrink-0 text-[10px] mt-0.5">0{i + 1}</span>
                        <span>{finding}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── SYNTHESIZED EMPATHY MAPS DISPLAY (1-2 MAPS) ────────────────── */}
        {displayMaps.length > 0 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-(--color-text) flex items-center gap-2">
                  <Target className="w-5 h-5 text-(--color-primary)" />
                  Synthesized Empathy Maps ({displayMaps.length})
                </h3>
                <p className="text-[13px] text-(--color-text-muted)">
                  {isDirectData
                    ? "Grounded directly in the uploaded user interview documentation and verbatim quotes."
                    : "Qualitative mental models analyzed across the 5 interview answers of participating agents."}
                </p>
              </div>

              {/* Map Tabs if 2 maps are present */}
              {displayMaps.length > 1 && (
                <div className="flex items-center gap-1.5 p-1 rounded-[6px] bg-(--color-surface) border border-(--color-border) overflow-x-auto">
                  {displayMaps.map((map, idx) => (
                    <button
                      key={map.id || idx}
                      onClick={() => setSelectedMapIndex(idx)}
                      className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        selectedMapIndex === idx
                          ? "bg-(--color-primary) text-(--color-bg) shadow-xs"
                          : "text-(--color-text-muted) hover:text-(--color-text) hover:bg-(--color-surface)"
                      }`}
                    >
                      Map {idx + 1}: {map.segmentName.split(" ")[0]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Active Empathy Map View */}
            {(() => {
              const activeMap = displayMaps[selectedMapIndex] || displayMaps[0];
              if (!activeMap) return null;

              return (
                <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-6 sm:p-8 space-y-8 shadow-xs animate-fadeIn">
                  {/* Header with Segment Title & Contributing Participants */}
                  <div className="pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-(--color-border)">
                    <div>
                      <span className="text-[11px] font-mono font-medium text-(--color-primary) uppercase tracking-wider">
                        Cohort Map {selectedMapIndex + 1} of {displayMaps.length}
                      </span>
                      <h3 className="text-xl font-semibold text-(--color-text) mt-1">
                        {activeMap.segmentName}
                      </h3>
                      <p className="text-sm text-(--color-text-secondary) mt-1 max-w-2xl">
                        {activeMap.description}
                      </p>
                    </div>

                    {/* Contributing Agents / Participants */}
                    {activeMap.contributingAgentNames && activeMap.contributingAgentNames.length > 0 && (
                      <div className="flex flex-col items-start md:items-end">
                        <span className="text-[11px] font-semibold text-(--color-text-muted) mb-1.5 uppercase tracking-wider">
                          Analyzed Participants ({activeMap.contributingAgentNames.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-w-sm justify-start md:justify-end">
                          {activeMap.contributingAgentNames.map((name, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-full text-[12px] font-medium bg-(--color-surface) border border-(--color-border) text-(--color-text)"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 4 Quadrants: Says, Thinks, Does, Feels */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <QuadrantBox
                      title="Says (Verbatim Statements & Quotes)"
                      icon={<MessageSquare className="w-4 h-4 text-sky-500" />}
                      items={activeMap.says}
                      borderAccent="border-sky-500/30"
                      italic
                    />
                    <QuadrantBox
                      title="Thinks (Beliefs & Mental Models)"
                      icon={<Brain className="w-4 h-4 text-purple-500" />}
                      items={activeMap.thinks}
                      borderAccent="border-purple-500/30"
                    />
                    <QuadrantBox
                      title="Does (Behaviors & Workflows)"
                      icon={<MousePointer2 className="w-4 h-4 text-pink-500" />}
                      items={activeMap.does}
                      borderAccent="border-pink-500/30"
                    />
                    <QuadrantBox
                      title="Feels (Sentiments & Emotional Stakes)"
                      icon={<Heart className="w-4 h-4 text-amber-500" />}
                      items={activeMap.feels}
                      borderAccent="border-amber-500/30"
                    />
                  </div>

                  {/* Pains & Gains */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {/* Pains */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                        <h4 className="text-sm font-semibold text-red-500">
                          Pains & Systemic Obstacles
                        </h4>
                      </div>
                      <div className="space-y-2">
                        {activeMap.pains.map((pain, i) => (
                          <div
                            key={i}
                            className="px-3.5 py-2.5 rounded-[6px] bg-red-500/5 border border-red-500/10 text-sm text-(--color-text-secondary)"
                          >
                            {pain}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Gains */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-500" />
                        <h4 className="text-sm font-semibold text-emerald-500">
                          Gains & Success Metrics
                        </h4>
                      </div>
                      <div className="space-y-2">
                        {activeMap.gains.map((gain, i) => (
                          <div
                            key={i}
                            className="px-3.5 py-2.5 rounded-[6px] bg-emerald-500/5 border border-emerald-500/10 text-sm text-(--color-text-secondary)"
                          >
                            {gain}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* ─── USUAL UX FLOW CONTINUATION BUTTON ─────────────────── */}
                  {onNavigateToSegments && (
                    <div className="pt-6 border-t border-(--color-border) flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <h5 className="text-[13px] font-semibold text-(--color-text)">
                          Ready for downstream UX Architecture?
                        </h5>
                        <p className="text-[12px] text-(--color-text-muted)">
                          Continue through the UX flow: User Segments → Personas → Problem & Strategy → User Flow → Structure → Design Prompts.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onNavigateToSegments}
                        className="px-6 py-3 rounded-[6px] btn-experience-primary text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs shrink-0"
                      >
                        <span>Proceed to User Segments</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ─── SYNTHETIC INTERVIEW SECTION (Only when not in direct-data mode) ─── */}
        {!isDirectData && (
          <>
            {/* Quota Rules & Synthesis Action Banner */}
            <div className="bg-(--color-card-bg) border border-(--color-border) rounded-[8px] p-6 shadow-xs space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-(--color-text) flex items-center gap-2">
                    <Layers className="w-4 h-4 text-(--color-primary)" />
                    Synthesis Thresholds
                  </h3>
                  <p className="text-[13px] text-(--color-text-muted)">
                    Based on the number of completed user interviews (5 questions answered per agent):
                  </p>
                </div>

                {completedCount >= 5 && onGenerateGroupMaps && (
                  <button
                    onClick={() => onGenerateGroupMaps(unlockedMaps)}
                    disabled={isGeneratingGroupMaps}
                    className="px-6 py-3 rounded-[6px] btn-experience-primary text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs disabled:opacity-40 shrink-0"
                  >
                    {isGeneratingGroupMaps ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span>Synthesizing {unlockedMaps} Empathy Map(s)...</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4" />
                        <span>
                          {groupEmpathyMaps.length > 0 ? "Regenerate" : "Generate"} {unlockedMaps} Empathy Map(s)
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* 3 Threshold Tiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className={`p-3.5 rounded-[6px] border transition-all ${
                  completedCount >= 5
                    ? "border-emerald-500/30 bg-emerald-500/5 text-(--color-text)"
                    : "border-(--color-border) bg-(--color-surface) opacity-70"
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-(--color-text)">5 Interviews</span>
                    {completedCount >= 5 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className="text-sm font-medium text-(--color-text)">1 Empathy Map</p>
                  <p className="text-[11px] text-(--color-text-muted) mt-1">
                    Synthesizes baseline shared and diverging perspectives across 5 agents.
                  </p>
                </div>

                <div className={`p-3.5 rounded-[6px] border transition-all ${
                  completedCount >= 10
                    ? "border-emerald-500/30 bg-emerald-500/5 text-(--color-text)"
                    : "border-(--color-border) bg-(--color-surface) opacity-70"
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-(--color-text)">10 Interviews</span>
                    {completedCount >= 10 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className="text-sm font-medium text-(--color-text)">2 Empathy Maps</p>
                  <p className="text-[11px] text-(--color-text-muted) mt-1">
                    Segments the 10 agents into 2 distinct behavioral archetypes or factions.
                  </p>
                </div>

                <div className={`p-3.5 rounded-[6px] border transition-all ${
                  completedCount >= 15
                    ? "border-emerald-500/30 bg-emerald-500/5 text-(--color-text)"
                    : "border-(--color-border) bg-(--color-surface) opacity-70"
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-(--color-text)">15+ Interviews</span>
                    {completedCount >= 15 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className="text-sm font-medium text-(--color-text)">3 to 5 Empathy Maps</p>
                  <p className="text-[11px] text-(--color-text-muted) mt-1">
                    Deep population clustering into 3-5 comprehensive thematic maps.
                  </p>
                </div>
              </div>

              {completedCount < 5 && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-[6px] bg-amber-500/10 border border-amber-500/20 text-amber-500 text-sm">
                  <div className="flex items-center gap-2.5">
                    <HelpCircle className="w-5 h-5 shrink-0" />
                    <div>
                      <p className="font-semibold text-(--color-text)">
                        {completedCount} of 5 Completed Interviews
                      </p>
                      <p className="text-[12px] text-(--color-text-muted)">
                        Complete {5 - completedCount} more agent interviews (5 questions each) to generate your first Empathy Map.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const nextIncomplete = personaStats.find((s) => !s.isCompleted);
                      onNavigateToChat(nextIncomplete?.persona.id);
                    }}
                    className="px-4 py-2 rounded-[6px] bg-amber-500 text-black text-[13px] font-semibold hover:bg-amber-400 transition-colors shrink-0 cursor-pointer"
                  >
                    Continue Next Interview →
                  </button>
                </div>
              )}
            </div>

            {/* Agent Interview Status Roster */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-(--color-text) flex items-center gap-2">
                    <Users className="w-4 h-4 text-(--color-primary)" />
                    Agent Interview Roster ({personaStats.length})
                  </h3>
                  <p className="text-[12px] text-(--color-text-muted)">
                    Each agent must complete 5 questions to qualify. Click any agent to conduct or continue their interview.
                  </p>
                </div>
                <span className="text-xs font-semibold text-(--color-text-secondary)">
                  {completedCount} of {personaStats.length} Complete
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {personaStats.map(({ persona, questionsAnswered, isCompleted }) => (
                  <div
                    key={persona.id}
                    className={`p-4 rounded-[8px] border transition-all flex flex-col justify-between ${
                      isCompleted
                        ? "bg-(--color-card-bg) border-emerald-500/30 shadow-xs"
                        : questionsAnswered > 0
                        ? "bg-(--color-card-bg) border-amber-500/30"
                        : "bg-(--color-surface) border-(--color-border) opacity-80"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-3">
                        <img
                          src={`https://i.pravatar.cc/150?u=${persona.id}`}
                          alt={persona.name}
                          className="w-10 h-10 rounded-full object-cover border border-(--color-border) shrink-0"
                        />
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-(--color-text) truncate">
                            {persona.name}
                          </h4>
                          <p className="text-[11px] text-(--color-text-muted) truncate">
                            {persona.role || persona.archetype}
                          </p>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="space-y-1.5 mb-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-(--color-text-muted)">Interview Progress</span>
                          <span className={isCompleted ? "text-emerald-500 font-semibold" : "text-(--color-text)"}>
                            {questionsAnswered}/5 Questions
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-(--color-border) rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              isCompleted ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${Math.min(100, (questionsAnswered / 5) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      onClick={() => onNavigateToChat(persona.id)}
                      className={`w-full py-2 px-3 rounded-[6px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isCompleted
                          ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                          : questionsAnswered > 0
                          ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
                          : "bg-(--color-surface) text-(--color-text) hover:bg-(--color-surface)/80 border border-(--color-border)"
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Interview Complete</span>
                        </>
                      ) : questionsAnswered > 0 ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Continue ({questionsAnswered}/5)</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Start Interview</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

/** Reusable quadrant component */
function QuadrantBox({
  title,
  icon,
  items,
  borderAccent,
  italic = false,
}: {
  title: string;
  icon: React.ReactNode;
  items: string[];
  borderAccent: string;
  italic?: boolean;
}) {
  return (
    <div className="p-4 rounded-[6px] bg-(--color-surface) border border-(--color-border) space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h4 className="text-[13px] font-semibold text-(--color-text)">{title}</h4>
      </div>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li
            key={i}
            className={`text-[13px] text-(--color-text-secondary) pl-3 border-l-2 ${borderAccent} leading-relaxed ${
              italic ? "italic" : ""
            }`}
          >
            {italic ? `"${item.replace(/^"+|"+$/g, "")}"` : item}
          </li>
        ))}
      </ul>
    </div>
  );
}
