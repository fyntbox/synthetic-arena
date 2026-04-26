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
        relative rounded-[6px] border border-[var(--color-border)]
        bg-[var(--color-card-bg)] backdrop-blur-xl
        ${hoverable ? 'cursor-pointer transition-all duration-300 hover:border-(--color-primary)/30 hover:bg-[var(--color-surface)]' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
