'use client';

import React, { useState, useEffect } from 'react';
import { Check, Loader2, X, Users, Brain, Zap, Sparkles } from 'lucide-react';
import { GlassCard } from './GlassCard';

interface GenerationModalProps {
  isOpen: boolean;
  onCancel?: () => void;
  title?: string;
  description?: string;
}

const STEPS = [
  { id: 'personas', label: 'Generating personas', icon: Users },
  { id: 'behaviors', label: 'Assigning behaviors', icon: Brain },
  { id: 'simulation', label: 'Preparing simulation', icon: Zap },
];

export function GenerationModal({ 
  isOpen, 
  onCancel, 
  title = "Creating synthetic users...",
  description = "This process uses high-fidelity modeling to ensure behavioral accuracy within your arena."
}: GenerationModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0);
      setProgress(0);
      return;
    }

    // Simulate progress and step transitions
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) return 100;
        const increment = Math.random() * 2;
        const next = prev + increment;
        
        // Advance steps based on progress
        if (next > 33 && currentStep === 0) setCurrentStep(1);
        if (next > 66 && currentStep === 1) setCurrentStep(2);
        
        return next;
      });
    }, 100);

    return () => clearInterval(progressInterval);
  }, [isOpen, currentStep]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn pointer-events-auto">
      <GlassCard className="w-full max-w-md overflow-hidden bg-white dark:bg-[#0d0d0d] border-none shadow-2xl transition-colors duration-300">
        <div className="p-8 flex flex-col items-center text-center">
          {/* Avatar Cluster Animation */}
          <div className="relative w-32 h-32 mb-8">
            {/* Center Icon */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center animate-pulse">
                <Users className="w-8 h-8 text-indigo-500" />
              </div>
            </div>
            
            {/* Orbiting Avatars */}
            {[...Array(4)].map((_, i) => (
              <div 
                key={i}
                className="absolute w-10 h-10 rounded-full border-2 border-white dark:border-[#0d0d0d] overflow-hidden shadow-lg animate-float"
                style={{
                  top: `${50 + 40 * Math.sin((i * 90 * Math.PI) / 180)}%`,
                  left: `${50 + 40 * Math.cos((i * 90 * Math.PI) / 180)}%`,
                  transform: 'translate(-50%, -50%)',
                  animationDelay: `${i * 0.5}s`,
                  zIndex: 10
                }}
              >
                <img 
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i + 42}`} 
                  alt="" 
                  className="w-full h-full object-cover bg-indigo-100"
                />
              </div>
            ))}
            
            {/* Background Glow */}
            <div className="absolute inset-0 bg-indigo-500/5 blur-2xl rounded-full" />
          </div>

          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {title}
          </h3>
          <p className="text-sm text-gray-500 dark:text-white/40 max-w-[280px] leading-relaxed mb-8">
            {description}
          </p>

          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden mb-8">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Steps List */}
          <div className="w-full space-y-4 mb-8">
            {STEPS.map((step, idx) => {
              const isCompleted = idx < currentStep;
              const isActive = idx === currentStep;
              
              return (
                <div 
                  key={step.id}
                  className={`flex items-center gap-3 transition-colors duration-300 ${
                    isCompleted || isActive ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-white/20'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                    isCompleted 
                      ? 'bg-emerald-500 text-white' 
                      : isActive 
                        ? 'bg-indigo-500/10 text-indigo-500' 
                        : 'bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-white/10'
                  }`}>
                    {isCompleted ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : isActive ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <div className="w-1 h-1 rounded-full bg-current" />
                    )}
                  </div>
                  <span className={`text-xs font-semibold ${isActive ? 'text-indigo-500' : ''}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Action */}
        <div className="p-4 bg-gray-50 dark:bg-white/[0.02] border-t border-gray-100 dark:border-white/5">
          <button
            onClick={onCancel}
            className="w-full py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-white/30 hover:text-gray-600 dark:hover:text-white/50 transition-colors"
          >
            Cancel Generation
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
