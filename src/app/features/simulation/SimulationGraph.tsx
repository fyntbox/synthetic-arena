/**
 * SimulationGraph - Node-based graph view of personas using React Flow
 *
 * Displays personas as interactive nodes with connections showing influence.
 * Users can click nodes to view details and start chats.
 * The central node represents the product/feature idea.
 */

"use client";

import React, { useMemo, useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  Panel,
  Handle,
  Position,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Persona, NodeState } from "../../lib/types";
import { PersonaNode, ENTITY_COLORS } from "../persona/PersonaNode";
import { useSimulation } from "../../hooks/useSimulation";
import {
  forceSimulation,
  forceManyBody,
  forceLink,
  forceCenter,
  forceCollide,
} from "d3-force";
import { Brain } from "lucide-react";

interface SimulationGraphProps {
  personas: Persona[];
  selectedPersonaId: string | null;
  onSelectPersona: (personaId: string) => void;
  featureIdea: string;
  onGraphReady?: (edges: Edge[]) => void;
}

const FeatureNodeComponent = React.memo(({ data }: { data: { isSelected?: boolean; status?: string } }) => {
  return (
    <div className="flex flex-col items-center justify-center relative">
      <div
        className={`flex items-center justify-center rounded-full backdrop-blur-md relative transition-all duration-500 cursor-pointer ${
          data.isSelected ? "scale-110" : ""
        }`}
        style={{
          width: 35,
          height: 35,
          background: "var(--color-surface)",
          border: `2px solid var(--color-primary)`,
        }}
      >
        <div className="flex items-center justify-center animate-pulse">
          <Brain className="w-5 h-5 text-(--color-primary)" />
        </div>
        <div className="absolute top-full mt-4 text-[10px] font-medium text-(--color-text-secondary) w-[140px] text-center left-1/2 -translate-x-1/2  font-sans">
          {data.status === "generating" && (
            <div className="text-[9px] text-(--color-primary) animate-pulse normal-case">
              Agents are being created...
            </div>
          )}
        </div>
        <Handle
          type="source"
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
          type="target"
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
    </div>
  );
});

/** Register custom node types for React Flow */
const nodeTypes = {
  persona: PersonaNode,
  feature: FeatureNodeComponent,
};

export function SimulationGraph({
  personas,
  selectedPersonaId,
  onSelectPersona,
  featureIdea,
  onGraphReady,
}: SimulationGraphProps) {
  const { currentSimulation } = useSimulation();

  // We use useNodesState to allow dynamic updates (e.g., relevance, speaking state)
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [showEdgeLabels, setShowEdgeLabels] = React.useState(true);

  // Use a ref for edges to avoid infinite loops in effects that need edge data
  const edgesRef = React.useRef(edges);
  React.useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  // Function to run d3-force layout
  const runLayout = useCallback(
    (initialNodes: Node[], initialEdges: Edge[]) => {
      // We map ReactFlow nodes/edges to d3 nodes/links
      const d3Nodes = initialNodes.map((n) => ({
        ...n,
        x: n.position.x,
        y: n.position.y,
      }));
      const d3Links = initialEdges.map((e) => ({
        ...e,
        source: e.source,
        target: e.target,
      }));

      const simulation = forceSimulation(d3Nodes as unknown as any)
        .force("charge", forceManyBody().strength(-300)) // Moderate repel for organic clustering
        .force(
          "link",
          forceLink(d3Links)
            .id((d: any) => d.id as string)
            .distance((d: any) => {
              // Randomize the distance to the center so nodes scatter organically instead of forming a strict ring
              if (
                d.source.id === "feature-center" ||
                d.target.id === "feature-center"
              ) {
                return 120 + Math.random() * 250;
              }
              return 100;
            }),
        )
        .force("collide", forceCollide().radius(55)) // Protect labels from overlapping
        .force("center", forceCenter(400, 300)); // Center of the viewport

      // Run the simulation synchronously for a set number of ticks
      simulation.tick(300);

      // Update the positions
      const layoutedNodes = d3Nodes.map((n: any) => ({
        ...n,
        position: { x: n.x, y: n.y },
      }));

      setNodes(layoutedNodes);
      setEdges(initialEdges);
    },
    [setNodes, setEdges],
  );

  // 1. Initialize Nodes and Edges Layout
  React.useEffect(() => {
    const featureNode: Node = {
      id: "feature-center",
      type: "feature",
      position: { x: 400, y: 300 },
      data: {
        featureIdea: featureIdea,
        isSelected: false,
        status: currentSimulation?.status,
      },
      draggable: true,
    };

    const initialNodes: Node[] = [featureNode];
    const initialEdges: Edge[] = [];

    const relationTypes = [
      "agrees-with",
      "disagrees",
      "influenced-by",
      "concerned-about",
      "prefers",
      "rejects",
    ];
    const randomColors = [
      "#ef4444",
      "#f97316",
      "#f59e0b",
      "#eab308",
      "#84cc16",
      "#22c55e",
      "#10b981",
      "#14b8a6",
      "#06b6d4",
      "#0ea5e9",
      "#3b82f6",
      "#6366f1",
      "#8b5cf6",
      "#a855f7",
      "#d946ef",
      "#ec4899",
      "#f43f5e",
    ];

    personas.forEach((persona, index) => {
      // Create node
      initialNodes.push({
        id: persona.id,
        type: "persona",
        position: {
          x: 400 + Math.random() * 100 - 50,
          y: 300 + Math.random() * 100 - 50,
        }, // Random start near center
        data: {
          id: persona.id,
          label: persona.name,
          type: "persona",
          state: "candidate" as NodeState,
          relevanceScore: 0,
          isSelected: false,
          color: randomColors[index % randomColors.length], // cycle through random colors to ensure variety
        },
        draggable: true,
      });

      // Connect to feature center
      initialEdges.push({
        id: `edge-center-${persona.id}`,
        source: "feature-center",
        target: persona.id,
        type: "straight",
        style: {
          strokeWidth: 1.5,
          opacity: 0.15,
          stroke: "var(--color-text-muted)",
          strokeDasharray: "5,5",
        },
        animated: true,
        labelStyle: { fill: "var(--color-text-secondary)", fontSize: 10 },
        labelBgStyle: { fill: "var(--color-card-bg)", fillOpacity: 0.8 },
      });

      // Connect to some other personas to create a graph
      if (index > 0) {
        // Connect to a random previous node to ensure connectedness
        const targetIdx = Math.floor(Math.random() * index);
        const targetNode = personas[targetIdx];
        const relation =
          relationTypes[Math.floor(Math.random() * relationTypes.length)];

        initialEdges.push({
          id: `edge-${persona.id}-${targetNode.id}`,
          source: persona.id,
          target: targetNode.id,
          type: "straight",
          data: { label: relation },
          style: {
            strokeWidth: 1,
            opacity: 0.3,
            stroke: "var(--color-text-muted)",
            strokeDasharray: "5,5",
          },
          animated: true,
          hidden: false,
        });
      }
    });

    runLayout(initialNodes, initialEdges);

    if (onGraphReady) {
      onGraphReady(initialEdges);
    }
  }, [personas, featureIdea, runLayout, onGraphReady]);
  // 1.5 Update System Core node status when it changes without re-running full layout
  React.useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === "feature-center") {
          return {
            ...n,
            data: {
              ...n.data,
              status: currentSimulation?.status,
              isSelected: selectedPersonaId === "feature-center",
            },
          };
        }
        return {
          ...n,
          data: {
            ...n.data,
            isSelected: selectedPersonaId === n.id,
          },
        };
      }),
    );
  }, [currentSimulation?.status, selectedPersonaId, setNodes]);
  // 2. Fetch Relevance Scores
  React.useEffect(() => {
    if (personas.length === 0 || !featureIdea) return;

    let isMounted = true;

    async function fetchRelevance() {
      try {
        const res = await fetch("/api/simulation/relevance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feature_idea: featureIdea, personas }),
        });

        if (!res.ok) {
          console.warn("Relevance fetch failed, using defaults");
          return;
        }

        const data = await res.json();
        if (!isMounted || !data.scores) return;

        const scoreMap: Record<string, number> = {};
        data.scores.forEach((s: { persona_id: string; score: number }) => {
          scoreMap[s.persona_id] = s.score;
        });

        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === "feature-center") return n;
            const score = scoreMap[n.id] || 0.5;
            let newState: NodeState = "inactive";
            if (score > 0.75) newState = "active";
            else if (score > 0.4) newState = "candidate";

            return {
              ...n,
              data: {
                ...n.data,
                nodeState: newState,
                relevanceScore: score,
              },
            };
          }),
        );

        // Make edges of active nodes brighter
        setEdges((eds) =>
          eds.map((e) => {
            const targetNode = data.scores.find(
              (s: { persona_id: string; score: number }) => s.persona_id === e.target,
            );
            if (targetNode && targetNode.score > 0.75) {
              return {
                ...e,
                style: { ...e.style, opacity: 0.6 },
                animated: true,
              };
            }
            return e;
          }),
        );

        const validIds = new Set(personas.map((p) => p.id));
        const activeIds = data.scores
          .filter((s: { persona_id: string; score: number }) => s.score > 0.75 && validIds.has(s.persona_id))
          .map((s: { persona_id: string; score: number }) => s.persona_id);

        if (currentSimulation && activeIds.length > 0) {
          fetch("/api/simulation/select-agents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              simulation_id: currentSimulation.id,
              active_agent_ids: activeIds.slice(0, 10), // MAX 10 active
            }),
          }).catch(console.error);
        }
      } catch (err) {
        console.error("Relevance fetch failed:", err);
      }
    }

    fetchRelevance();
    return () => {
      isMounted = false;
    };
  }, [featureIdea, personas]);

  // 3. Highlight connected nodes and edges when a persona is selected (also handles label toggles)
  React.useEffect(() => {
    const connectedIds = new Set<string>();
    if (selectedPersonaId) {
      edgesRef.current.forEach((e) => {
        if (e.source === selectedPersonaId) connectedIds.add(e.target);
        if (e.target === selectedPersonaId) connectedIds.add(e.source);
      });
      connectedIds.add("feature-center");
    }

    setNodes((nds) =>
      nds.map((n) => {
        const isSelected = n.id === selectedPersonaId;
        const isConnected = selectedPersonaId
          ? connectedIds.has(n.id) || n.id === selectedPersonaId
          : true;

        return {
          ...n,
          style: {
            ...n.style,
            opacity: isConnected ? 1 : 0.15,
            transition: "opacity 0.3s ease",
          },
          data: {
            ...n.data,
            isSelected,
          },
        };
      }),
    );

    setEdges((eds) =>
      eds.map((e) => {
        const isCenterEdge =
          e.source === "feature-center" || e.target === "feature-center";
        const isConnected = selectedPersonaId
          ? e.source === selectedPersonaId || e.target === selectedPersonaId
          : true;

        let targetOpacity = isCenterEdge ? 0.15 : 0.3;
        if (selectedPersonaId) {
          targetOpacity = isConnected ? (isCenterEdge ? 0.4 : 0.8) : 0.02;
        }

        return {
          ...e,
          style: {
            ...e.style,
            opacity: targetOpacity,
            strokeWidth:
              isConnected && selectedPersonaId ? 2 : isCenterEdge ? 1.5 : 1,
            transition: "opacity 0.3s ease",
            strokeDasharray: "5,5",
          },
          animated: true,
        };
      }),
    );
  }, [selectedPersonaId, showEdgeLabels]);

  /** Handle node clicks to select persona OR toggle state manually */
  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onSelectPersona(node.id);

      if (node.id !== "feature-center") {
        // Also manually toggle state if they want to override
        setNodes((nds) => {
          const updatedNodes = nds.map((n) => {
            if (n.id === node.id) {
              const currentState = n.data.nodeState as NodeState;
              const nextState =
                currentState === "active" ? "inactive" : "active";
              return { ...n, data: { ...n.data, nodeState: nextState } };
            }
            return n;
          });

          // Sync to DB
          if (currentSimulation) {
            const activeIds = updatedNodes
              .filter((n) => n.data.nodeState === "active")
              .map((n) => n.id);
            fetch("/api/simulation/select-agents", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                simulation_id: currentSimulation.id,
                active_agent_ids: activeIds.slice(0, 10),
              }),
            }).catch(console.error);
          }

          return updatedNodes;
        });
      }
    },
    [onSelectPersona, setNodes, currentSimulation],
  );

  return (
    <div className="w-full h-full relative overflow-hidden bg-transparent">
      {/* ReactFlow with custom grid background */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.8 }}
        minZoom={0.5}
        maxZoom={2.0}
        proOptions={{ hideAttribution: true }}
        className="bg-transparent"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1.5}
          color="var(--color-text-muted)"
          style={{ opacity: 0.25, backgroundColor: "transparent" }}
        />
        <Controls
          className="bg-(--color-card-bg)! border-(--color-border)! !rounded-[6px] [&>button]:bg-transparent! [&>button]:border-(--color-border)! [&>button]:text-(--color-text-secondary)! [&>button:hover]:bg-(--color-surface)!"
          showInteractive={false}
        />
      </ReactFlow>
    </div>
  );
}
