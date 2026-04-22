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

interface InsightsPanelProps {
  insights: InsightData | null;
  isLoading: boolean;
  onGenerate: () => void;
  hasConversations: boolean;
}

export function InsightsPanel({ insights, isLoading, onGenerate, hasConversations }: InsightsPanelProps) {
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
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center text-4xl mb-4">
          📊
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
    <div className="h-full overflow-y-auto px-4 py-5 space-y-5 scrollbar-thin animate-fadeIn">
      {/* Overall Confidence Banner */}
      <GlassCard className="p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-white/70">Overall Confidence</h3>
          <span className="text-xs text-white/30">
            ⚠️ Directional insights — not factual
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
      <GlassCard className="p-4">
        <h3 className="text-sm font-semibold text-white/70 mb-3">😊 Sentiment Summary</h3>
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
        <div className="flex justify-between text-xs text-white/40 mb-3">
          <span>😊 Positive {insights.sentimentSummary.positive}%</span>
          <span>😐 Neutral {insights.sentimentSummary.neutral}%</span>
          <span>😟 Negative {insights.sentimentSummary.negative}%</span>
        </div>
        {/* Highlights */}
        {insights.sentimentSummary.highlights.length > 0 && (
          <div className="space-y-1.5">
            {insights.sentimentSummary.highlights.map((highlight, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-white/50">
                <span className="text-amber-400 mt-0.5">💡</span>
                {highlight}
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Pain Points */}
      {insights.painPoints.length > 0 && (
        <InsightSection
          title="🔥 Pain Points"
          items={insights.painPoints}
        />
      )}

      {/* Feature Requests */}
      {insights.featureRequests.length > 0 && (
        <InsightSection
          title="💡 Feature Requests"
          items={insights.featureRequests}
        />
      )}

      {/* Key Objections */}
      {insights.keyObjections.length > 0 && (
        <InsightSection
          title="⚡ Key Objections"
          items={insights.keyObjections}
        />
      )}

      {/* Regenerate button */}
      <div className="text-center pb-4">
        <button
          onClick={onGenerate}
          className="text-xs text-white/30 hover:text-white/50 transition-colors"
        >
          ↻ Regenerate Insights
        </button>
      </div>
    </div>
  );
}

/**
 * InsightSection - Reusable section for displaying a list of insight items
 * Shows title, description, confidence bar, severity badge, and source persona
 */
function InsightSection({ title, items }: { title: string; items: InsightItem[] }) {
  return (
    <GlassCard className="p-4">
      <h3 className="text-sm font-semibold text-white/70 mb-3">{title}</h3>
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
