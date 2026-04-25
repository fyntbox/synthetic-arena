/**
 * LoadingSpinner - Animated loading indicator with optional text
 * Uses gradient ring animation for a premium feel
 */

'use client';

import React from 'react';

interface LoadingSpinnerProps {
  text?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingSpinner({ text, size = 'md' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="inline-flex flex-col items-center justify-center gap-2">
      {/* Spinning ring — uses inline styles because Tailwind v4 can't apply
          opacity modifiers to currentColor */}
      <div
        className={`${sizeClasses[size]} rounded-full border-2 animate-spin`}
        style={{
          borderColor: 'color-mix(in srgb, currentColor 20%, transparent)',
          borderTopColor: 'currentColor',
        }}
      />
      {text && (
        <p className="text-xs opacity-70 animate-pulse font-medium">{text}</p>
      )}
    </div>
  );
}

/**
 * FullPageLoader - Full-screen loading state with animated dots
 * Used during persona generation and initial simulation setup
 */
export function FullPageLoader({ message = 'Generating...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a1a]/80 backdrop-blur-md">
      <div className="flex flex-col items-center gap-6">
        {/* Animated brain icon */}
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-4xl animate-pulse shadow-[0_0_40px_rgba(99,102,241,0.4)]">
            🧠
          </div>
          {/* Orbiting dots */}
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s' }}>
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-cyan-400" />
          </div>
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s', animationDirection: 'reverse' }}>
            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-pink-400" />
          </div>
        </div>
        {/* Message with animated dots */}
        <div className="text-center">
          <p className="text-lg font-medium text-white/90">{message}</p>
          <div className="flex gap-1 justify-center mt-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-2 h-2 rounded-full bg-pink-400 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
