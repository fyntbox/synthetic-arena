/**
 * PersonaNode - Custom React Flow node for displaying a persona in the graph
 *
 * Shows the persona's avatar, name, archetype, tech comfort level, and key traits.
 * Click to select and open chat. Glows with persona-specific color.
 */

"use client";

import React, { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import { NodeState } from "../../lib/types";

export const ENTITY_COLORS: Record<string, string> = {
  persona: "var(--color-text)",
  expert: "var(--color-text-secondary)",
  product: "var(--color-primary)",
  company: "var(--color-text-muted)",
  signal: "var(--color-border)",
  default: "var(--color-border)",
};

interface GraphNodeData {
  id: string;
  label: string;
  type: "persona" | "expert" | "product" | "company" | "signal" | "default";
  state?: NodeState;
  relevanceScore?: number;
  isSelected?: boolean;
  color?: string;
}

interface PersonaNodeProps {
  data: GraphNodeData;
}

function PersonaNodeComponent({ data }: PersonaNodeProps) {
  const {
    id,
    label,
    type,
    state = "candidate",
    isSelected,
    color: dataColor,
  } = data;
  const color = dataColor || ENTITY_COLORS[type] || ENTITY_COLORS.default;

  const isInactive = state === "inactive";
  const isSpeaking = state === "speaking";
  const isActive = state === "active" || isSelected;

  return (
    <div className="flex flex-col items-center justify-center pointer-events-none group relative">
      <div
        className={`flex flex-col items-center justify-center rounded-full bg-(--color-surface) backdrop-blur-md overflow-hidden border-2 transition-all duration-300 group-hover:scale-110 pointer-events-auto cursor-pointer ${isSpeaking ? "animate-pulse" : ""}`}
        style={{
          width: 35,
          height: 35,
          borderColor: color,
          opacity: isInactive ? 0.3 : 1,
        }}
      >
        <img
          src={`https://i.pravatar.cc/150?u=${id}`}
          alt=""
          className="w-full h-full object-cover"
        />

        {/* Tooltip on hover */}
        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-(--color-card-bg) border border-(--color-border) shadow-xl px-2 py-1 rounded text-[13px] text-(--color-text) whitespace-nowrap z-50">
          {label}
        </div>

        {/* Handles for edges - Centered inside the circle so lines point exactly to it */}
        <Handle
          type="target"
          position={Position.Top}
          style={{
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            opacity: 0,
            width: 1,
            height: 1,
            border: 0,
          }}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          style={{
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            opacity: 0,
            width: 1,
            height: 1,
            border: 0,
          }}
        />
      </div>
      {/* Label - only shown when selected */}
      {isSelected && (
        <div className="mt-2 px-2 py-0.5 rounded-md bg-(--color-surface) border border-(--color-border) text-[13px] text-(--color-text) font-semibold whitespace-nowrap text-center max-w-[100px] truncate shadow-lg animate-fadeIn">
          {label}
        </div>
      )}
    </div>
  );
}

export const PersonaNode = memo(PersonaNodeComponent);
