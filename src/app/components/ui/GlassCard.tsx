/**
 * GlassCard - Reusable glassmorphism card component
 * Used throughout the app for consistent elevated surfaces
 */

'use client';

import React from 'react';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
  glow?: string; // Optional glow color (e.g., 'rgba(99, 102, 241, 0.3)')
}

export function GlassCard({ children, className = '', onClick, hoverable = false, glow }: GlassCardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        relative rounded-2xl border border-white/10
        bg-white/5 backdrop-blur-xl
        shadow-[0_8px_32px_rgba(0,0,0,0.3)]
        ${hoverable ? 'cursor-pointer transition-all duration-300 hover:border-white/20 hover:bg-white/[0.08] hover:shadow-[0_8px_40px_rgba(0,0,0,0.4)] hover:-translate-y-0.5' : ''}
        ${className}
      `}
      style={glow ? { boxShadow: `0 0 30px ${glow}, 0 8px 32px rgba(0,0,0,0.3)` } : undefined}
    >
      {children}
    </div>
  );
}
