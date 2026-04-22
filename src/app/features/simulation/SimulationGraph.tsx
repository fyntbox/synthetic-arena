/**
 * SimulationGraph - Node-based graph view of personas using React Flow
 * 
 * Displays personas as interactive nodes with connections showing influence.
 * Users can click nodes to view details and start chats.
 * The central node represents the product/feature idea.
 */

'use client';

import React, { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Persona } from '../../lib/types';
import { PersonaNode } from '../persona/PersonaNode';
import { PERSONA_COLORS } from '../../lib/constants';

interface SimulationGraphProps {
  personas: Persona[];
  selectedPersonaId: string | null;
  onSelectPersona: (personaId: string) => void;
  featureIdea: string;
}

/** Register custom node types for React Flow */
const nodeTypes = {
  persona: PersonaNode,
};

export function SimulationGraph({
  personas,
  selectedPersonaId,
  onSelectPersona,
  featureIdea,
}: SimulationGraphProps) {
  /** Build the node positions in a radial layout around the center feature node */
  const nodes = useMemo<Node[]>(() => {
    const centerX = 400;
    const centerY = 300;
    const radius = 280;

    // Central node: the product/feature idea
    const featureNode: Node = {
      id: 'feature-center',
      type: 'default',
      position: { x: centerX - 80, y: centerY - 30 },
      data: {
        label: (
          <div className="text-center px-2">
            <div className="text-xl mb-1">💡</div>
            <div className="text-xs font-medium text-white/80 line-clamp-2 max-w-[140px]">
              {featureIdea.slice(0, 60)}{featureIdea.length > 60 ? '...' : ''}
            </div>
          </div>
        ),
      },
      style: {
        background: 'rgba(255,255,255,0.08)',
        border: '1px solid rgba(255,255,255,0.15)',
        borderRadius: '16px',
        backdropFilter: 'blur(20px)',
        width: 160,
        padding: '12px',
      },
      draggable: true,
    };

    // Persona nodes arranged in a circle around the center
    const personaNodes: Node[] = personas.map((persona, index) => {
      const angle = (index * (2 * Math.PI)) / personas.length - Math.PI / 2;
      const x = centerX + radius * Math.cos(angle) - 110;
      const y = centerY + radius * Math.sin(angle) - 60;

      return {
        id: persona.id,
        type: 'persona',
        position: { x, y },
        data: {
          persona,
          index,
          isSelected: persona.id === selectedPersonaId,
          onClick: onSelectPersona,
        },
        draggable: true,
      };
    });

    return [featureNode, ...personaNodes];
  }, [personas, selectedPersonaId, onSelectPersona, featureIdea]);

  /** Create edges connecting each persona to the center feature node */
  const edges = useMemo<Edge[]>(() => {
    const personaEdges: Edge[] = personas.map((persona, index) => {
      const color = PERSONA_COLORS[index % PERSONA_COLORS.length];
      return {
        id: `edge-${persona.id}`,
        source: 'feature-center',
        target: persona.id,
        style: {
          stroke: color.bg,
          strokeWidth: 2,
          opacity: persona.id === selectedPersonaId ? 0.8 : 0.3,
        },
        animated: persona.id === selectedPersonaId,
      };
    });

    // Add cross-connections between personas to show influence
    const crossEdges: Edge[] = [];
    for (let i = 0; i < personas.length; i++) {
      for (let j = i + 1; j < personas.length; j++) {
        crossEdges.push({
          id: `cross-${personas[i].id}-${personas[j].id}`,
          source: personas[i].id,
          target: personas[j].id,
          style: {
            stroke: 'rgba(255,255,255,0.08)',
            strokeWidth: 1,
            strokeDasharray: '5,5',
          },
        });
      }
    }

    return [...personaEdges, ...crossEdges];
  }, [personas, selectedPersonaId]);

  /** Handle node clicks to select persona */
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    if (node.id !== 'feature-center') {
      onSelectPersona(node.id);
    }
  }, [onSelectPersona]);

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-white/5">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.5}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
        className="bg-transparent"
      >
        {/* Dot grid background */}
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="rgba(255,255,255,0.05)"
        />
        {/* Zoom/pan controls */}
        <Controls
          className="!bg-white/5 !border-white/10 !rounded-xl !shadow-lg [&>button]:!bg-white/5 [&>button]:!border-white/10 [&>button]:!text-white/50 [&>button:hover]:!bg-white/10"
        />
      </ReactFlow>
    </div>
  );
}
