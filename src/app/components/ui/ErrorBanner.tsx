/**
 * ErrorBanner - Dismissible error notification
 * Displays at the top of the relevant section with smooth animation
 */

'use client';

import React from 'react';

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div className="animate-slideDown mx-4 mt-4 flex items-start gap-3 rounded-[6px] border border-red-500/20 bg-red-500/10 px-4 py-3 backdrop-blur-sm">
      {/* Error icon */}
      <span className="mt-0.5 text-red-400">⚠️</span>
      <div className="flex-1">
        <p className="text-sm text-red-300">{message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-red-400/60 hover:text-red-300 transition-colors"
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
    </div>
  );
}
