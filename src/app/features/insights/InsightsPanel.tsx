/**
 * InsightsPanel - Structured UX insights display
 * 
 * Renders the analyzed insights from conversation data including:
 * - Pain Points with severity indicators
 * - Feature Requests with confidence scores
 * - Sentiment Summary with visual breakdown
 * - Key Objections
 * - Overall Confidence Level
 * 
 * Each insight shows confidence levels as required by constraints.
 */

'use client';

import React from 'react';
import { InsightData, InsightItem } from '../../lib/types';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { SEVERITY_COLORS } from '../../lib/constants';
import { 
  BarChart3, 
  Smile, 
  AlertCircle, 
  Sparkles, 
  Zap, 
  Lightbulb, 
  ShieldAlert,
  RefreshCw,
  Brain
} from 'lucide-react';

interface InsightsPanelProps {
  insights: InsightData | null;
  isLoading: boolean;
  onGenerate: () => void;
  hasConversations: boolean;
  commonMap: any | null;
}

export function InsightsPanel({ insights, isLoading, onGenerate, hasConversations, commonMap }: InsightsPanelProps) {
  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner text="Analyzing conversations..." size="lg" />
      </div>
    );
  }

  // No insights yet — prompt user to generate
  if (!insights) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-4 animate-fadeIn">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center mb-4">
          <BarChart3 className="w-10 h-10 text-amber-500" />
        </div>
        <h3 className="text-lg font-semibold text-white/80 mb-2">No Insights Yet</h3>
        <p className="text-sm text-white/40 max-w-md mb-6">
          {hasConversations
            ? 'You have conversation data ready for analysis. Generate insights to see pain points, feature requests, and sentiment analysis.'
            : 'Chat with personas or run a focus group first, then generate insights from the conversation data.'
          }
        </p>
        {hasConversations && (
          <button
            onClick={onGenerate}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold shadow-[0_4px_20px_rgba(245,158,11,0.3)] hover:scale-105 transition-all"
          >
            ✨ Generate Insights
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin animate-fadeIn">
      <div className="max-w-[950px] mx-auto w-full px-4 py-8 space-y-6">
      {/* Overall Confidence Banner */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-white/40" />
            <h3 className="text-sm font-semibold text-white/70">Overall Confidence</h3>
          </div>
          <span className="text-xs text-white/30 flex items-center gap-1.5">
            <AlertCircle className="w-3 h-3" />
            Directional insights — not factual
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16">
            {/* Circular progress ring for confidence */}
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
              <circle
                cx="32" cy="32" r="28"
                fill="none"
                stroke={insights.overallConfidence > 60 ? '#10b981' : insights.overallConfidence > 30 ? '#f59e0b' : '#ef4444'}
                strokeWidth="4"
                strokeDasharray={`${(insights.overallConfidence / 100) * 175.9} 175.9`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-sm font-bold text-white">{insights.overallConfidence}%</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-xs text-white/50 leading-relaxed">
              Based on available conversation data. More interviews and focus group discussions increase confidence.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Sentiment Summary */}
      <GlassCard className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Smile className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest">Sentiment Summary</h3>
        </div>
        {/* Sentiment bar */}
        <div className="flex h-3 rounded-full overflow-hidden mb-3">
          <div
            className="bg-emerald-500 transition-all duration-700"
            style={{ width: `${insights.sentimentSummary.positive}%` }}
            title={`Positive: ${insights.sentimentSummary.positive}%`}
          />
          <div
            className="bg-white/20 transition-all duration-700"
            style={{ width: `${insights.sentimentSummary.neutral}%` }}
            title={`Neutral: ${insights.sentimentSummary.neutral}%`}
          />
          <div
            className="bg-red-500 transition-all duration-700"
            style={{ width: `${insights.sentimentSummary.negative}%` }}
            title={`Negative: ${insights.sentimentSummary.negative}%`}
          />
        </div>
        {/* Labels */}
        <div className="flex justify-between text-[10px] uppercase tracking-wider font-bold text-white/30 mb-4">
          <span className="text-emerald-400/70">Positive {insights.sentimentSummary.positive}%</span>
          <span>Neutral {insights.sentimentSummary.neutral}%</span>
          <span className="text-red-400/70">Negative {insights.sentimentSummary.negative}%</span>
        </div>
        {/* Highlights */}
        {insights.sentimentSummary.highlights.length > 0 && (
          <div className="space-y-1.5">
            {insights.sentimentSummary.highlights.map((highlight, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-white/50 bg-white/5 p-3 rounded-lg border border-white/5">
                <Lightbulb className="w-3 h-3 text-amber-400 mt-0.5 shrink-0" />
                {highlight}
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Pain Points */}
      {(insights.painPoints.length > 0 || commonMap?.pains) && (
        <div className="space-y-6">
          <InsightSection
            title="Critical Pain Points"
            icon={<Zap className="w-4 h-4 text-pink-400" />}
            items={insights.painPoints}
            accentColor="pink"
          />
          
          {commonMap?.pains && (
            <GlassCard className="p-6 border-indigo-500/20 bg-indigo-500/[0.02]">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-4 h-4 text-indigo-400" />
                <h4 className="text-[10px] uppercase tracking-widest text-indigo-400 font-bold">Cross-Agent Research Signal</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h5 className="text-[10px] text-white/30 font-bold uppercase tracking-tighter">Common Pains</h5>
                  <div className="space-y-2">
                    {commonMap.pains.slice(0, 3).map((pain: string, i: number) => (
                      <div key={i} className="text-xs text-white/60 flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                        {pain}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <h5 className="text-[10px] text-white/30 font-bold uppercase tracking-tighter">Validated Needs</h5>
                  <div className="space-y-2">
                    {commonMap.gains.slice(0, 3).map((need: string, i: number) => (
                      <div key={i} className="text-xs text-white/60 flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        {need}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      )}

      {/* Feature Requests */}
      {insights.featureRequests.length > 0 && (
        <InsightSection
          title="Proposed Features"
          icon={<Sparkles className="w-4 h-4 text-emerald-400" />}
          items={insights.featureRequests}
          accentColor="emerald"
        />
      )}

      {/* Key Objections */}
      {insights.keyObjections.length > 0 && (
        <InsightSection
          title="Key Objections"
          icon={<ShieldAlert className="w-4 h-4 text-amber-400" />}
          items={insights.keyObjections}
          accentColor="amber"
        />
      )}

      {/* Regenerate button */}
      <div className="text-center pt-4 pb-12">
        <button
          onClick={onGenerate}
          className="flex items-center gap-2 mx-auto text-[10px] uppercase tracking-widest font-bold text-white/20 hover:text-white/40 transition-colors"
        >
          <RefreshCw className="w-3 h-3" />
          Regenerate Insights
        </button>
      </div>
    </div>
    </div>
  );
}

/**
 * InsightSection - Reusable section for displaying a list of insight items
 * Shows title, description, confidence bar, severity badge, and source persona
 */
function InsightSection({ title, icon, items, accentColor }: { title: string; icon: React.ReactNode; items: InsightItem[]; accentColor: string }) {
  return (
    <GlassCard className="p-6">
      <div className="flex items-center gap-2 mb-6">
        {icon}
        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest">{title}</h3>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => {
          const severityStyle = SEVERITY_COLORS[item.severity] || SEVERITY_COLORS.medium;
          return (
            <div
              key={i}
              className={`rounded-xl border ${severityStyle.border} ${severityStyle.bg} p-3`}
            >
              <div className="flex items-start justify-between mb-1.5">
                <h4 className="text-sm font-medium text-white/80">{item.title}</h4>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${severityStyle.bg} ${severityStyle.text} border ${severityStyle.border}`}>
                  {item.severity}
                </span>
              </div>
              <p className="text-xs text-white/50 leading-relaxed mb-2">{item.description}</p>
              <div className="flex items-center justify-between">
                {/* Confidence bar */}
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[10px] text-white/30">Confidence:</span>
                  <div className="flex-1 max-w-[100px] h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                      style={{ width: `${item.confidence}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-white/40 font-mono">{item.confidence}%</span>
                </div>
                {/* Source persona */}
                <span className="text-[10px] text-white/25 ml-2">
                  via {item.source}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
