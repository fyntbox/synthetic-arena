"use client";

import React from 'react';
import { Lock, Zap, ArrowRight, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export function UpgradeModal({ isOpen, onClose, message = "Upgrade to unlock deeper simulations and advanced features." }: UpgradeModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-(--color-card-bg) border border-(--color-border) rounded-xl shadow-2xl max-w-md w-full overflow-hidden relative">
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-md text-(--color-text-muted) hover:text-(--color-text) hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="p-8 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mb-6">
            <Lock className="w-8 h-8 text-indigo-500" />
          </div>
          
          <h2 className="text-2xl font-bold text-(--color-text) mb-3">Feature Locked</h2>
          
          <p className="text-(--color-text-secondary) mb-8">
            {message}
          </p>
          
          <div className="w-full flex flex-col gap-3">
            <button 
              onClick={() => {
                onClose();
                router.push('/pricing');
              }}
              className="w-full py-3.5 bg-(--color-primary) text-(--color-bg) rounded-lg font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Zap className="w-4 h-4" />
              <span>Upgrade Now</span>
            </button>
            
            <button 
              onClick={() => {
                onClose();
                router.push('/pricing');
              }}
              className="w-full py-3.5 bg-transparent text-(--color-text) border border-(--color-border) rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <span>View Plans</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
