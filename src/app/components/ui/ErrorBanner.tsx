/**
 * ErrorBanner - Dismissible error notification toast
 * Positioned in the bottom right corner with smooth styling and backdrop blur
 */

'use client';

import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-6 right-6 z-50 max-w-sm sm:max-w-md w-[calc(100vw-3rem)] flex items-start gap-3 rounded-[8px] border border-red-500/30 bg-[#160d0d]/95 text-red-200 px-4 py-3.5 shadow-2xl backdrop-blur-md transition-all duration-300"
    >
      <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <h5 className="text-[13px] font-semibold uppercase tracking-wider text-red-400 mb-0.5">
          System Alert
        </h5>
        <p className="text-xs sm:text-sm text-red-200/90 leading-relaxed break-words">
          {message}
        </p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-red-400/70 hover:text-red-200 p-1 -mr-1 -mt-1 rounded-[4px] hover:bg-red-500/10 transition-colors cursor-pointer"
          aria-label="Dismiss error"
          title="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
