/**
 * FeatureInputForm - Main input form for creating a new simulation
 * 
 * Collects the product/feature idea and optional context (target audience,
 * platform, pricing). Features expandable "Advanced Options" section
 * and animated submit button.
 */

'use client';

import React, { useState } from 'react';
import { GlassCard } from '../../components/ui/GlassCard';

interface FeatureInputFormProps {
  onSubmit: (data: {
    idea: string;
    targetAudience?: string;
    platform?: string;
    pricing?: string;
  }) => void;
  isLoading: boolean;
}

export function FeatureInputForm({ onSubmit, isLoading }: FeatureInputFormProps) {
  const [idea, setIdea] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [targetAudience, setTargetAudience] = useState('');
  const [platform, setPlatform] = useState('');
  const [pricing, setPricing] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    onSubmit({
      idea: idea.trim(),
      targetAudience: targetAudience.trim() || undefined,
      platform: platform.trim() || undefined,
      pricing: pricing.trim() || undefined,
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-2xl animate-fadeIn">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-3xl mb-4 shadow-[0_0_40px_rgba(99,102,241,0.3)]">
            🧠
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-indigo-200 to-violet-200 bg-clip-text text-transparent">
            Synthetic Arena
          </h1>
          <p className="text-white/50 mt-2 text-lg">
            Multi-Agent UX Simulator
          </p>
          <p className="text-white/30 mt-1 text-sm max-w-md mx-auto">
            Describe your product or feature idea and we&apos;ll generate AI personas to interview, debate, and provide UX insights.
          </p>
        </div>

        {/* Input Form */}
        <GlassCard className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Main idea input */}
            <div>
              <label htmlFor="feature-idea" className="block text-sm font-medium text-white/70 mb-2">
                What&apos;s your product or feature idea? *
              </label>
              <textarea
                id="feature-idea"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g., A mobile app that helps freelancers track time and automatically generate invoices..."
                rows={4}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-white/25 focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 transition-all resize-none"
                disabled={isLoading}
              />
            </div>

            {/* Advanced options toggle */}
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-sm text-white/40 hover:text-white/60 transition-colors"
            >
              <span className={`transition-transform duration-200 ${showAdvanced ? 'rotate-90' : ''}`}>
                ▶
              </span>
              Advanced Options
            </button>

            {/* Collapsible advanced fields */}
            {showAdvanced && (
              <div className="space-y-4 animate-slideDown">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Target Audience */}
                  <div>
                    <label htmlFor="target-audience" className="block text-xs font-medium text-white/50 mb-1.5">
                      Target Audience
                    </label>
                    <input
                      id="target-audience"
                      type="text"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="e.g., Freelancers"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/20 focus:border-indigo-500/50 focus:outline-none transition-all"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Platform */}
                  <div>
                    <label htmlFor="platform" className="block text-xs font-medium text-white/50 mb-1.5">
                      Platform
                    </label>
                    <input
                      id="platform"
                      type="text"
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value)}
                      placeholder="e.g., Mobile, Web"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/20 focus:border-indigo-500/50 focus:outline-none transition-all"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Pricing */}
                  <div>
                    <label htmlFor="pricing" className="block text-xs font-medium text-white/50 mb-1.5">
                      Pricing
                    </label>
                    <input
                      id="pricing"
                      type="text"
                      value={pricing}
                      onChange={(e) => setPricing(e.target.value)}
                      placeholder="e.g., $9/mo"
                      className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-white/20 focus:border-indigo-500/50 focus:outline-none transition-all"
                      disabled={isLoading}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={!idea.trim() || isLoading}
              className="w-full relative group rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_20px_rgba(99,102,241,0.3)] transition-all hover:shadow-[0_0_30px_rgba(99,102,241,0.5)] hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-[0_0_20px_rgba(99,102,241,0.3)]"
            >
              {/* Shimmer effect on hover */}
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity group-hover:animate-shimmer" />
              <span className="relative">
                {isLoading ? '⏳ Generating Personas...' : '🚀 Generate Personas'}
              </span>
            </button>
          </form>
        </GlassCard>

        {/* Disclaimer */}
        <p className="text-center text-xs text-white/20 mt-4">
          ⚠️ AI-generated insights are directional, not factual. Use for early-stage exploration only.
        </p>
      </div>
    </div>
  );
}
