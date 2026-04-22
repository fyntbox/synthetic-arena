/**
 * PersonaNode - Custom React Flow node for displaying a persona in the graph
 * 
 * Shows the persona's avatar, name, archetype, tech comfort level, and key traits.
 * Click to select and open chat. Glows with persona-specific color.
 */

'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Persona } from '../../lib/types';
import { PERSONA_COLORS } from '../../lib/constants';

interface PersonaNodeProps {
  data: {
    persona: Persona;
    index: number;
    isSelected: boolean;
    onClick: (id: string) => void;
  };
}

/**
 * Custom node component rendered inside the React Flow graph
 * Each persona appears as a card with their key attributes
 */
function PersonaNodeComponent({ data }: PersonaNodeProps) {
  const { persona, index, isSelected, onClick } = data;
  const color = PERSONA_COLORS[index % PERSONA_COLORS.length];

  return (
    <>
      {/* Connection handles for edges between personas */}
      <Handle type="target" position={Position.Left} className="!bg-white/20 !border-0 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!bg-white/20 !border-0 !w-2 !h-2" />

      <div
        onClick={() => onClick(persona.id)}
        className={`
          group cursor-pointer rounded-2xl border p-4 w-[220px]
          backdrop-blur-xl transition-all duration-300
          ${isSelected
            ? 'border-white/30 bg-white/15 scale-105'
            : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
          }
        `}
        style={{
          boxShadow: isSelected
            ? `0 0 40px ${color.glow}, 0 8px 32px rgba(0,0,0,0.4)`
            : `0 4px 20px rgba(0,0,0,0.3)`,
        }}
      >
        {/* Avatar and name section */}
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-lg"
            style={{ background: `linear-gradient(135deg, ${color.bg}, ${color.bg}cc)` }}
          >
            {persona.avatar}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{persona.name}</h3>
            <p className="text-xs text-white/40">{persona.age}y · {persona.archetype}</p>
          </div>
        </div>

        {/* Tech comfort bar */}
        <div className="mb-3">
          <div className="flex justify-between text-[10px] text-white/30 mb-1">
            <span>Tech Comfort</span>
            <span>{persona.techComfort}/10</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${persona.techComfort * 10}%`,
                background: `linear-gradient(90deg, ${color.bg}, ${color.bg}88)`,
              }}
            />
          </div>
        </div>

        {/* Goals preview */}
        <div className="space-y-1">
          {persona.goals.slice(0, 2).map((goal, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <span className="text-[10px] mt-0.5" style={{ color: color.bg }}>●</span>
              <span className="text-[11px] text-white/50 leading-tight line-clamp-1">{goal}</span>
            </div>
          ))}
        </div>

        {/* Click hint */}
        <div className={`
          mt-3 text-center text-[10px] font-medium transition-all duration-200
          ${isSelected ? 'text-white/50' : 'text-white/0 group-hover:text-white/30'}
        `}>
          Click to chat →
        </div>
      </div>
    </>
  );
}

export const PersonaNode = memo(PersonaNodeComponent);
