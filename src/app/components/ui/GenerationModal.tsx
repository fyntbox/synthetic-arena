"use client";

import React from "react";
import { Check, Loader2, Users, Brain, Zap } from "lucide-react";
import { GlassCard } from "./GlassCard";

interface GenerationModalProps {
  isOpen: boolean;
  onCancel?: () => void;
  title?: string;
  description?: string;
  currentCount: number;
  totalCount: number;
}

const STEPS = [
  { id: "personas", label: "Generating personas", icon: Users },
  { id: "behaviors", label: "Assigning behaviors", icon: Brain },
  { id: "simulation", label: "Preparing simulation", icon: Zap },
];

export function GenerationModal({
  isOpen,
  onCancel,
  title = "Creating synthetic users...",
  description = "This process uses high-fidelity modeling to ensure behavioral accuracy within your experience.",
  currentCount,
  totalCount,
}: GenerationModalProps) {
  if (!isOpen) return null;

  // Calculate actual progress based on agent count
  const progress =
    totalCount > 0 ? Math.min(33 + (currentCount / totalCount) * 57, 95) : 10;

  const currentStep = progress < 33 ? 0 : progress < 90 ? 1 : 2;

  return (
    <div className="fixed inset-0 z-[1000000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fadeIn pointer-events-auto">
      <GlassCard className="w-full max-w-md overflow-hidden bg-white dark:bg-[#0d0d0d] border-none shadow-2xl transition-all duration-500">
        <div className="p-10 flex flex-col items-center text-center">
          {/* Enhanced Avatar Cluster Animation */}
          <div className="relative w-40 h-40 mb-10">
            {/* Pulsing Core */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="relative w-20 h-20 rounded-full bg-indigo-500/10 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20 animate-ping opacity-20" />
                <Users className="w-10 h-10 text-indigo-500" />
              </div>
            </div>

            {/* Orbiting Avatars - Larger Radius and Better Float */}
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="absolute w-12 h-12 rounded-full border-2 border-white dark:border-[#1a1a1a] overflow-hidden shadow-2xl animate-float"
                style={{
                  top: `${50 + 55 * Math.sin((i * 90 * Math.PI) / 180)}%`,
                  left: `${50 + 55 * Math.cos((i * 90 * Math.PI) / 180)}%`,
                  transform: "translate(-50%, -50%)",
                  animationDelay: `${i * 0.7}s`,
                  zIndex: 20,
                }}
              >
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=gen-${i * 123}`}
                  alt=""
                  className="w-full h-full object-cover bg-indigo-50/50 dark:bg-indigo-900/20"
                />
              </div>
            ))}

            {/* Dramatic Background Glows */}
            <div className="absolute inset-0 bg-indigo-500/10 blur-[40px] rounded-full scale-150 animate-pulse" />
            <div className="absolute inset-0 bg-violet-500/5 blur-[60px] rounded-full scale-125" />
          </div>

          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3 tracking-tight">
            {title}
          </h3>
          <p className="text-sm text-gray-500 dark:text-white/40 max-w-[300px] leading-relaxed mb-10">
            {description}
          </p>

          {/* Premium Progress Bar */}
          <div className="w-full space-y-3 mb-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold  text-indigo-500/80">
                Population Syncing
              </span>
              <span className="text-[10px] font-sans font-bold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                {currentCount} / {totalCount} Agents
              </span>
            </div>
            <div className="w-full h-2.5 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden p-[2px]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500 bg-[length:200%_100%] animate-shimmer rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
