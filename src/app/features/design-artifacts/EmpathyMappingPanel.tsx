/**
 * EmpathyMappingPanel - Displays empathy maps for the synthetic users
 */

'use client';

import React from 'react';
import { Persona } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { 
  Brain, 
  Dna, 
  MessageSquare, 
  Zap, 
  Search, 
  Heart,
  Quote,
  Target,
  Smile,
  MousePointer2,
  ShieldAlert,
  Sparkles
} from 'lucide-react';

interface EmpathyMappingPanelProps {
  personas: Persona[];
  commonMap: any | null;
  onCommonMapGenerated: (map: any) => void;
}

export function EmpathyMappingPanel({ personas, commonMap, onCommonMapGenerated }: EmpathyMappingPanelProps) {
  const [isGenerating, setIsGenerating] = React.useState(false);
  const handleGenerateCommon = () => {
    setIsGenerating(true);
    setTimeout(() => {
      onCommonMapGenerated({
        says: [
          "Frictionless automation is non-negotiable for our daily operations.",
          "We need absolute transparency regarding data residency and security.",
          "How deeply does this integrate with our existing Slack and Jira workflows?",
          "The ROI must be evident within the first 30 days of implementation.",
          "We are looking for a platform that grows with our organization's scale."
        ],
        thinks: [
          "Will this AI actually reduce my workload or just add another layer of review?",
          "Is the learning curve shallow enough for the entire team to adopt it?",
          "How much manual oversight will be required to maintain output quality?",
          "Are we putting too much trust in a single automated solution?",
          "Is this the most cost-effective way to solve our current bottlenecks?"
        ],
        does: [
          "Benchmarking performance against current manual processing speeds.",
          "Extensively reviewing security documentation and compliance certificates.",
          "Seeking social proof through case studies from similar tech companies.",
          "Testing multi-platform accessibility and mobile responsiveness.",
          "Iterating on trial environments to validate 'must-have' features."
        ],
        feels: [
          "High optimism for the potential to eliminate repetitive, low-value tasks.",
          "Lingering skepticism about the reliability of AI-generated insights.",
          "Stress regarding the logistics of data migration and system downtime.",
          "Relief that a solution finally addresses our specific core pain points.",
          "Caution about long-term vendor lock-in and pricing predictability."
        ],
        pains: [
          "Manual data entry takes up 40% of the daily workflow.",
          "Inconsistent results from current semi-automated tools.",
          "Lack of a centralized source of truth for team-wide insights.",
          "Steep learning curves for high-powered analytical software.",
          "High risk of data silos across different departments."
        ],
        gains: [
          "Automated insight generation with traceable sources.",
          "Unified dashboard for cross-functional team collaboration.",
          "Significant reduction in time-to-market for research findings.",
          "User-friendly interface that requires minimal technical training.",
          "Robust data security and compliance transparency."
        ]
      });
      setIsGenerating(false);
    }, 1800);
  };

  return (
    <div className="p-6 h-full overflow-y-auto scrollbar-thin">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Empathy Mapping</h2>
          <p className="text-white/40 text-sm text-balance">Deep dive into the mental models, fears, and aspirations of your synthetic users.</p>
        </div>
        
        <button
          onClick={handleGenerateCommon}
          disabled={isGenerating || !!commonMap}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {isGenerating ? (
            <>
              <LoadingSpinner size="sm" />
              <span>Analyzing Cluster...</span>
            </>
          ) : (
            <>
              <Dna className="w-4 h-4" />
              <span>Create Empathy Map</span>
            </>
          )}
        </button>
      </div>

      {/* Common Map Highlight */}
      {commonMap && (
        <div className="mb-12 animate-fadeIn">
          <GlassCard className="p-8 border-indigo-500/30 bg-indigo-500/[0.03] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 bg-indigo-500/10 rounded-bl-xl text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
              Cluster Synthesis
            </div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                <Dna className="w-6 h-6 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Consolidated Empathy Map</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-indigo-400 font-bold">Says</h4>
                </div>
                <ul className="space-y-2">
                  {commonMap.says.map((point: string, i: number) => (
                    <li key={i} className="text-xs text-white/60 leading-relaxed italic border-l border-indigo-500/20 pl-3">"{point}"</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-violet-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-violet-400 font-bold">Thinks</h4>
                </div>
                <ul className="space-y-2">
                  {commonMap.thinks.map((point: string, i: number) => (
                    <li key={i} className="text-xs text-white/60 leading-relaxed border-l border-violet-500/20 pl-3">{point}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-pink-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-pink-400 font-bold">Does</h4>
                </div>
                <ul className="space-y-2">
                  {commonMap.does.map((point: string, i: number) => (
                    <li key={i} className="text-xs text-white/60 leading-relaxed border-l border-pink-500/20 pl-3">{point}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-amber-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-amber-400 font-bold">Feels</h4>
                </div>
                <ul className="space-y-2">
                  {commonMap.feels.map((point: string, i: number) => (
                    <li key={i} className="text-xs text-white/60 leading-relaxed border-l border-amber-500/20 pl-3">{point}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-red-400 font-bold">Critical Pains</h4>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {commonMap.pains.map((point: string, i: number) => (
                    <div key={i} className="px-4 py-3 rounded-xl bg-red-500/5 border border-red-500/10 text-xs text-white/70 leading-relaxed">
                      {point}
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-bold">Strategic Needs (Gains)</h4>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {commonMap.gains.map((point: string, i: number) => (
                    <div key={i} className="px-4 py-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10 text-xs text-white/70 leading-relaxed">
                      {point}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 pb-20">
        {personas.map((persona) => (
          <GlassCard key={persona.id} className="p-6 border-white/5 bg-[#0d0d0d]">
            <div className="flex items-center gap-4 mb-6 pb-4 border-b border-white/5">
              <img 
                src={`https://i.pravatar.cc/150?u=${persona.id}`} 
                alt={persona.name} 
                className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/30" 
              />
              <div>
                <h3 className="font-semibold text-white">{persona.name}</h3>
                <p className="text-xs text-white/40">{persona.archetype}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MessageSquare className="w-3 h-3 text-indigo-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">Says</h4>
                  </div>
                  <p className="text-xs text-white/60 italic">"{persona.personality.slice(0, 100)}..."</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="w-3 h-3 text-violet-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-violet-400 font-bold">Thinks</h4>
                  </div>
                  <p className="text-xs text-white/60">Focuses on {persona.goals[0]?.toLowerCase()} and long-term value.</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MousePointer2 className="w-3 h-3 text-pink-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-pink-400 font-bold">Does</h4>
                  </div>
                  <p className="text-xs text-white/60">Typically {persona.archetype.toLowerCase()} behaviors in digital environments.</p>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="w-3 h-3 text-amber-400" />
                    <h4 className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">Feels</h4>
                  </div>
                  <p className="text-xs text-white/60">Frustrated by {persona.frustrations[0]?.toLowerCase()}.</p>
                </div>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
