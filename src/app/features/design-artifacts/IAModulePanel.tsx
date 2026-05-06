"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Sparkles,
  Loader2,
  ArrowLeft,
  RefreshCw,
  Workflow,
  Lock,
} from "lucide-react";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { UpgradeModal } from "../../components/ui/UpgradeModal";
import { useSubscription } from "../../hooks/useSubscription";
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

const IANodeComponent = React.memo(({ data }: { data: any }) => {
  const isPage = data.type === "page";
  return (
    <div
      className={`px-5 py-4 rounded-xl border border-gray-300 bg-white w-[200px] min-h-[70px] flex items-center justify-center text-center`}
    >
      <Handle type="target" position={Position.Top} className="opacity-0" />
      <span
        className={`text-[13px] font-semibold ${isPage ? "text-gray-800" : "text-gray-500"}`}
      >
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
        fitView({ padding: 0.2, duration: 800 });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [nodes, fitView]);
  return null;
}

function IAModulePanelInner({ simulationId }: IAModulePanelProps) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { subscription, loading: subLoading } = useSubscription();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const isLocked = !subLoading && subscription?.plan === "free";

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
        animated: true,
        style: { stroke: "#ff7f50", strokeWidth: 2 },
      }));

      const dagreGraph = new dagre.graphlib.Graph();
      dagreGraph.setDefaultEdgeLabel(() => ({}));

      // Configure spacing
      dagreGraph.setGraph({
        rankdir: "TB",
        nodesep: 150,
        edgesep: 100,
        ranksep: 200,
      });

      const nodeWidth = 200;
      const nodeHeight = 100;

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
            x: nodeWithPosition.x - nodeWidth / 2,
            y: nodeWithPosition.y - nodeHeight / 2,
          },
        };
      });

      setNodes(layoutedNodes);
      setEdges(initialEdges);
    },
    [setNodes, setEdges],
  );

  async function fetchIA() {
    try {
      setLoading(true);
      const res = await fetch(`/api/flows/${simulationId}`);
      if (!res.ok) throw new Error("Failed to fetch flows");
      const data = await res.json();

      if (data.iaNodes && data.iaNodes.length > 0) {
        layoutGraph(data.iaNodes, data.iaEdges);
      } else {
        setNodes([]);
        setEdges([]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load IA");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchIA();
  }, [simulationId]);

  const handleGenerate = async () => {
    if (isLocked) {
      setShowUpgradeModal(true);
      return;
    }
    try {
      setGenerating(true);
      setError(null);
      const res = await fetch(`/api/ia/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      if (!res.ok)
        throw new Error(
          "Failed to generate IA (Ensure Flows are generated first)",
        );
      const data = await res.json();
      layoutGraph(data.nodes, data.edges);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate IA");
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
    return (
      <div className="flex flex-col items-center justify-center h-full max-w-md mx-auto text-center p-6">
        <div className="w-16 h-16 bg-(--color-primary)/10 rounded-full flex items-center justify-center mb-6">
          <Sparkles className="w-8 h-8 text-(--color-primary)" />
        </div>
        <h2 className="text-xl font-semibold text-(--color-text) mb-2">
          Information Architecture
        </h2>
        <p className="text-sm text-(--color-text-muted) mb-8">
          Convert your user flows into a visual information architecture map.
          <br />
          <strong>Note: You must generate Flows first!</strong>
        </p>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="bg-(--color-primary) text-(--color-bg) px-6 py-3 rounded-lg font-semibold flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-all"
        >
          {generating ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isLocked ? (
            <Lock className="w-5 h-5" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
          {generating ? "Generating IA..." : isLocked ? "Unlock IA Generation" : "Generate IA"}
        </button>
        {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
        <UpgradeModal 
          isOpen={showUpgradeModal} 
          onClose={() => setShowUpgradeModal(false)} 
          message="Upgrade to a paid plan to unlock Information Architecture generation."
        />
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
              <Workflow className="w-3 h-3 text-(--color-primary)" /> Site
              Structure
            </span>
          </h2>
          <p className="text-[13px] text-(--color-text-muted) mt-1">
            Hierarchical site structure and inventory.
          </p>
        </div>
      </div>
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-sm font-semibold text-(--color-text)"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isLocked ? (
            <Lock className="w-4 h-4 text-(--color-primary)" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {isLocked ? "Locked" : "Regenerate"}
        </button>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.5 }}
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

      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)} 
        message="Upgrade to a paid plan to unlock Information Architecture generation."
      />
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
