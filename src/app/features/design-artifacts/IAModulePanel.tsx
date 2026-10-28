"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Loader2,
  RefreshCw,
  Workflow,
  Compass,
  AlertTriangle,
} from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { PrereqItem } from "../../components/ui/PrereqItem";
import { sanitizeErrorMessage } from "../../lib/errors";
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "dagre";

interface IAModulePanelProps {
  simulationId: string;
}

// Custom styled node supporting root, module, page, and action tiers
const IANodeComponent = React.memo(({ data }: { data: any }) => {
  const type = data.type || "page";

  if (type === "root") {
    return (
      <div className="px-5 py-3.5 rounded-xl border-2 border-(--color-primary) bg-(--color-card-bg) shadow-lg min-w-[210px] max-w-[260px] text-center relative animate-fadeIn">
        <Handle type="target" position={Position.Top} className="opacity-0" />
        <span className="text-[10px] font-mono uppercase tracking-wider text-(--color-primary) font-semibold block mb-1">
          Product Experience
        </span>
        <span className="text-[14px] font-bold text-(--color-text) leading-tight block">
          {data.label}
        </span>
        <Handle type="source" position={Position.Bottom} className="opacity-0" />
      </div>
    );
  }

  if (type === "module") {
    return (
      <div className="px-4 py-3 rounded-lg border border-indigo-500/50 bg-(--color-surface) shadow-sm min-w-[190px] max-w-[230px] text-center relative animate-fadeIn">
        <Handle type="target" position={Position.Top} className="opacity-0" />
        <span className="text-[9px] font-mono uppercase tracking-wider text-indigo-400 font-semibold block mb-1">
          Nav Module
        </span>
        <span className="text-[13px] font-semibold text-(--color-text) leading-tight block">
          {data.label}
        </span>
        <Handle type="source" position={Position.Bottom} className="opacity-0" />
      </div>
    );
  }

  if (type === "action") {
    return (
      <div className="px-3.5 py-2 rounded-full border border-dashed border-amber-500/50 bg-(--color-surface)/90 shadow-2xs min-w-[150px] max-w-[210px] text-center relative animate-fadeIn">
        <Handle type="target" position={Position.Top} className="opacity-0" />
        <span className="text-[9px] font-mono uppercase tracking-wider text-amber-400 font-semibold block mb-0.5">
          Flow Task
        </span>
        <span className="text-[11px] font-medium text-(--color-text-secondary) leading-tight block">
          {data.label}
        </span>
        <Handle type="source" position={Position.Bottom} className="opacity-0" />
      </div>
    );
  }

  // Default: page / screen
  return (
    <div className="px-4 py-2.5 rounded-md border border-(--color-border) bg-(--color-card-bg) shadow-xs min-w-[170px] max-w-[220px] text-center relative animate-fadeIn hover:border-(--color-primary)/40 transition-colors">
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <span className="text-[9px] font-mono uppercase tracking-wider text-emerald-400 font-medium block mb-0.5">
        Screen View
      </span>
      <span className="text-[12px] font-medium text-(--color-text) leading-snug block">
        {data.label}
      </span>
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
    </div>
  );
});

const nodeTypes = {
  iaNode: IANodeComponent,
};

function FitViewHandler({ nodes }: { nodes: any[] }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (nodes && nodes.length > 0) {
      const timer = setTimeout(() => {
        fitView({ padding: 0.2, duration: 600 });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [nodes, fitView]);
  return null;
}

function IAModulePanelInner({ simulationId }: IAModulePanelProps) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [hasFlows, setHasFlows] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const layoutGraph = useCallback(
    (rawNodes: any[], rawEdges: any[]) => {
      const initialNodes: Node[] = rawNodes.map((n) => ({
        id: n.id,
        type: "iaNode",
        position: { x: 0, y: 0 },
        data: { label: n.label, type: n.type },
      }));

      const initialEdges: Edge[] = rawEdges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "smoothstep",
        animated: e.label === "flow",
        label: e.label || undefined,
        labelStyle: { fill: "var(--color-text-muted)", fontSize: 10, fontWeight: 500 },
        labelBgStyle: { fill: "var(--color-bg)", fillOpacity: 0.8 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#6366f1" },
        style: { stroke: "#6366f1", strokeWidth: 1.5, opacity: 0.65 },
      }));

      const dagreGraph = new dagre.graphlib.Graph();
      dagreGraph.setDefaultEdgeLabel(() => ({}));

      // Tree configuration: Top-to-Bottom hierarchy
      dagreGraph.setGraph({
        rankdir: "TB",
        nodesep: 60,
        edgesep: 30,
        ranksep: 110,
      });

      const nodeWidth = 200;
      const nodeHeight = 80;

      initialNodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
      });

      initialEdges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
      });

      dagre.layout(dagreGraph);

      const layoutedNodes = initialNodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        return {
          ...node,
          position: {
            x: (nodeWithPosition?.x || 0) - nodeWidth / 2,
            y: (nodeWithPosition?.y || 0) - nodeHeight / 2,
          },
        };
      });

      setNodes(layoutedNodes);
      setEdges(initialEdges);
    },
    [setNodes, setEdges],
  );

  async function fetchIA() {
    if (!simulationId || simulationId === "undefined" || simulationId === "null") {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`/api/flows/${simulationId}`);
      if (!res.ok) {
        setNodes([]);
        setEdges([]);
        setHasFlows(false);
        return;
      }
      const data = await res.json();

      const flowsExist = Boolean(
        data &&
        data.userFlow &&
        data.userFlow.steps &&
        Array.isArray(data.userFlow.steps) &&
        data.userFlow.steps.length > 0
      );
      setHasFlows(flowsExist);

      if (data && data.iaNodes && data.iaNodes.length > 0) {
        layoutGraph(data.iaNodes, data.iaEdges || []);
      } else {
        setNodes([]);
        setEdges([]);
      }
    } catch (err) {
      console.warn("Failed to load IA:", err);
      setNodes([]);
      setEdges([]);
      setHasFlows(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchIA();
  }, [simulationId]);

  const handleGenerate = async () => {
    if (!hasFlows) return;
    try {
      setGenerating(true);
      setError(null);
      const res = await fetch(`/api/ia/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate Information Architecture");
      }
      layoutGraph(data.nodes, data.edges);
    } catch (err: any) {
      console.error(err);
      setError(sanitizeErrorMessage(err, "Failed to generate Information Architecture"));
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-[13px] font-medium text-(--color-text-muted) animate-pulse">
          Loading Architecture...
        </p>
      </div>
    );
  }

  if (nodes.length === 0) {
    const canGenerate = hasFlows;
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        {/* Icon */}
        <div
          className={`w-24 h-24 rounded-[6px] flex items-center justify-center mb-6 border transition-colors ${
            canGenerate
              ? "bg-(--color-primary)/10 border-(--color-primary)/20"
              : "bg-red-500/10 border-red-500/20"
          }`}
        >
          {canGenerate ? (
            <Workflow className="w-12 h-12 text-(--color-primary)/50" />
          ) : (
            <AlertTriangle className="w-12 h-12 text-red-400/50" />
          )}
        </div>

        <h3 className="text-xl font-semibold text-(--color-text) mb-2">
          {canGenerate ? "Ready to Generate Architecture" : "Prerequisites Missing"}
        </h3>

        <p className="text-sm text-(--color-text-muted) max-w-md text-center mb-8">
          {canGenerate
            ? "Synthesizes multi-level navigation modules and embedded user flows from your UX journey."
            : "To generate Information Architecture you need: User Flows (User Flows module). Complete that first."}
        </p>

        {/* Prereq checklist */}
        <div className="flex flex-col gap-2 mb-8 w-full max-w-sm">
          <PrereqItem label="User Flows generated" met={hasFlows} />
        </div>

        {error && (
          <p className="text-[13px] text-red-400 mb-4 max-w-md text-center">
            {sanitizeErrorMessage(error)}
          </p>
        )}

        {canGenerate && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className={`px-8 py-3 text-sm font-semibold rounded-[6px] flex items-center gap-2 transition-all cursor-pointer ${
              !generating
                ? "bg-(--color-primary) text-(--color-bg) hover:opacity-90"
                : "bg-(--color-surface) text-(--color-text-muted) cursor-not-allowed opacity-50"
            }`}
          >
            {generating ? (
              <LoadingSpinner size="sm" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {generating ? "Synthesizing IA..." : "Generate IA Tree"}
            </span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden bg-(--color-bg)">
      <div className="absolute top-6 left-6 z-10">
        <div>
          <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2">
            Information Architecture
            <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) rounded-full border border-(--color-border) text-(--color-text-muted)">
              <Workflow className="w-3 h-3 text-(--color-primary)" /> Module & Flow Hierarchy
            </span>
          </h2>
          <p className="text-[13px] text-(--color-text-muted) mt-1">
            Hierarchical navigation modules with nested screens and workflow actions.
          </p>
          {error && (
            <p className="text-[13px] text-red-400 mt-2 px-3 py-1.5 rounded-[6px] bg-red-500/10 border border-red-500/20 inline-block">
              {sanitizeErrorMessage(error)}
            </p>
          )}
        </div>
      </div>
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-sm font-semibold text-(--color-text) cursor-pointer"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Regenerate
        </button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        minZoom={0.2}
        maxZoom={2}
        className="bg-transparent"
      >
        <FitViewHandler nodes={nodes} />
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

export function IAModulePanel(props: any) {
  return (
    <ReactFlowProvider>
      <IAModulePanelInner {...props} />
    </ReactFlowProvider>
  );
}
