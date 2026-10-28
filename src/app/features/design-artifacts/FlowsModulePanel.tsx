"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Workflow,
  Compass,
} from "lucide-react";
import { motion } from "framer-motion";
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
  Handle,
  Position,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

interface FlowsModulePanelProps {
  simulationId: string;
}

// Custom Node matching the design in the reference image
const FlowChartNode = React.memo(({ data }: { data: any }) => {
  const { label, shape, color } = data;

  // Render Decision Node (Shape: Diamond)
  if (shape === "diamond") {
    return (
      <div className="relative group">
        <div className="relative min-w-[270px] max-w-[320px] px-5 py-4 rounded-2xl border-2 border-indigo-400/90 bg-indigo-950/90 shadow-xl text-center backdrop-blur-md transition-all hover:border-indigo-300 hover:shadow-indigo-500/20">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 font-mono text-[10px] uppercase tracking-wider mb-2 font-bold">
            <span className="w-2 h-2 rotate-45 bg-indigo-400 inline-block shrink-0" />
            Decision Point
          </div>
          <p className="text-[13px] font-semibold text-white leading-relaxed break-words">
            {label}
          </p>
        </div>
        <Handle
          type="target"
          position={Position.Top}
          className="opacity-0 w-2 h-2"
          id="top"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="opacity-0 w-2 h-2"
          id="bottom"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="opacity-0 w-2 h-2"
          id="right"
        />
        <Handle
          type="target"
          position={Position.Left}
          className="opacity-0 w-2 h-2"
          id="left"
        />
      </div>
    );
  }

  // Render Rounded Pill (Start / End / Fallback)
  if (shape === "rounded") {
    const isFallback = color === "pink";
    return (
      <div className="relative group">
        <div
          className={`px-6 py-4 rounded-full font-semibold text-[13px] text-center min-w-[230px] max-w-[290px] shadow-lg leading-snug break-words transition-all ${
            isFallback
              ? "bg-rose-500/20 border-2 border-rose-500 text-rose-200 hover:border-rose-400"
              : "bg-emerald-500/20 border-2 border-emerald-500 text-emerald-200 hover:border-emerald-400"
          }`}
        >
          {label}
        </div>
        <Handle
          type="target"
          position={Position.Top}
          className="opacity-0 w-2 h-2"
          id="top"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="opacity-0 w-2 h-2"
          id="bottom"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="opacity-0 w-2 h-2"
          id="right"
        />
        <Handle
          type="target"
          position={Position.Left}
          className="opacity-0 w-2 h-2"
          id="left"
        />
      </div>
    );
  }

  // Render Default Rectangle (Journey Action Step)
  let rectBg = "bg-teal-500/15 border-teal-400 text-teal-100";
  if (color === "cyan") rectBg = "bg-cyan-500/15 border-cyan-400 text-cyan-100";
  if (color === "green") rectBg = "bg-emerald-500/15 border-emerald-400 text-emerald-100";
  if (color === "purple") rectBg = "bg-indigo-500/15 border-indigo-400 text-indigo-100";

  return (
    <div className="relative group">
      <div
        className={`px-5 py-4 rounded-xl border-2 ${rectBg} font-semibold text-[13px] text-center min-w-[250px] max-w-[300px] shadow-lg leading-relaxed break-words backdrop-blur-md transition-all hover:scale-[1.02]`}
      >
        <span className="text-[10px] font-mono uppercase tracking-wider opacity-60 block mb-1">
          Journey Step
        </span>
        {label}
      </div>
      <Handle
        type="target"
        position={Position.Top}
        className="opacity-0 w-2 h-2"
        id="top"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="opacity-0 w-2 h-2"
        id="bottom"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="opacity-0 w-2 h-2"
        id="right"
      />
      <Handle
        type="target"
        position={Position.Left}
        className="opacity-0 w-2 h-2"
        id="left"
      />
    </div>
  );
});

const nodeTypes = {
  flowNode: FlowChartNode,
};

// Helper to determine node styling based on text
function getNodeStyle(text: string, index: number) {
  const s = text.toLowerCase();
  let shape = "rectangle";
  let color = "teal";

  if (
    s.includes("if") ||
    s.includes("?") ||
    s.includes("check") ||
    s.includes("verify") ||
    s.includes("success") ||
    s.includes("validate") ||
    s.includes("error")
  ) {
    shape = "diamond";
    color = "purple";
  } else if (
    s.includes("process") ||
    s.includes("renew") ||
    s.includes("restore") ||
    s.includes("end") ||
    s.includes("start")
  ) {
    shape = "rounded";
    color = "pink";
  } else {
    // alternate colors for rectangles
    const rectColors = ["cyan", "teal", "green"];
    color = rectColors[index % rectColors.length];
  }

  return { shape, color };
}

// Reusable function to build the nodes and edges for a linear flow
function buildGraph(steps: string[], prefix: string) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  steps.forEach((step: string, i: number) => {
    const { shape, color } = getNodeStyle(step, i);

    nodes.push({
      id: `${prefix}-${i}`,
      type: "flowNode",
      position: { x: i * 420 + 50, y: 300 }, // Generous horizontal spacing
      data: { label: step, shape, color },
      draggable: true,
    });

    if (i > 0) {
      const prevStep = steps[i - 1];
      const prevStyle = getNodeStyle(prevStep, i - 1);

      // Main path from previous node to this node
      edges.push({
        id: `e-${prefix}-${i - 1}-${i}`,
        source: `${prefix}-${i - 1}`,
        target: `${prefix}-${i}`,
        sourceHandle: "right",
        targetHandle: "left",
        type: "smoothstep",
        label: prevStyle.shape === "diamond" ? "Yes" : undefined,
        labelStyle:
          prevStyle.shape === "diamond"
            ? { fill: "#10b981", fontSize: 12, fontWeight: 600 }
            : undefined, // Green Yes
        labelBgStyle:
          prevStyle.shape === "diamond"
            ? { fill: "var(--color-bg)", fillOpacity: 0.8 }
            : undefined,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#9ca3af" },
        style: { stroke: "#9ca3af", strokeWidth: 2 },
      });

      // If previous was a diamond, add a "No" branch
      if (prevStyle.shape === "diamond") {
        const noNodeId = `${prefix}-no-${i - 1}`;
        nodes.push({
          id: noNodeId,
          type: "flowNode",
          position: { x: (i - 1) * 420 + 50, y: 540 }, // Drop down below the diamond
          data: { label: "Manual Review / Fallback", shape: "rounded", color: "pink" },
          draggable: true,
        });
        edges.push({
          id: `e-no-${prefix}-${i - 1}`,
          source: `${prefix}-${i - 1}`,
          target: noNodeId,
          sourceHandle: "bottom",
          targetHandle: "top",
          type: "smoothstep",
          label: "No",
          labelStyle: { fill: "#ef4444", fontSize: 12, fontWeight: 600 }, // Red No
          labelBgStyle: { fill: "var(--color-bg)", fillOpacity: 0.8 },
          markerEnd: { type: MarkerType.ArrowClosed, color: "#ef4444" },
          style: { stroke: "#ef4444", strokeWidth: 2 },
        });
      }
    }
  });

  // Handle if the VERY LAST step was a diamond
  if (steps.length > 0) {
    const lastIndex = steps.length - 1;
    const lastStep = steps[lastIndex];
    const lastStyle = getNodeStyle(lastStep, lastIndex);

    if (lastStyle.shape === "diamond") {
      // Add a completion target
      const yesNodeId = `${prefix}-yes-${lastIndex}`;
      nodes.push({
        id: yesNodeId,
        type: "flowNode",
        position: { x: (lastIndex + 1) * 420 + 50, y: 300 },
        data: { label: "Workflow Complete / Value Realized", shape: "rounded", color: "pink" },
        draggable: true,
      });
      edges.push({
        id: `e-yes-${prefix}-${lastIndex}`,
        source: `${prefix}-${lastIndex}`,
        target: yesNodeId,
        sourceHandle: "right",
        targetHandle: "left",
        type: "smoothstep",
        label: "Yes",
        labelStyle: { fill: "#10b981", fontSize: 12, fontWeight: 600 },
        labelBgStyle: { fill: "var(--color-bg)", fillOpacity: 0.8 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#9ca3af" },
        style: { stroke: "#9ca3af", strokeWidth: 2 },
      });

      // Add "No" branch
      const noNodeId = `${prefix}-no-${lastIndex}`;
      nodes.push({
        id: noNodeId,
        type: "flowNode",
        position: { x: lastIndex * 350 + 50, y: 550 },
        data: { label: "Reject / End", shape: "rounded", color: "pink" },
        draggable: true,
      });
      edges.push({
        id: `e-no-${prefix}-${lastIndex}`,
        source: `${prefix}-${lastIndex}`,
        target: noNodeId,
        sourceHandle: "bottom",
        targetHandle: "top",
        type: "smoothstep",
        label: "No",
        labelStyle: { fill: "#ef4444", fontSize: 12, fontWeight: 600 },
        labelBgStyle: { fill: "var(--color-bg)", fillOpacity: 0.8 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#ef4444" },
        style: { stroke: "#ef4444", strokeWidth: 2 },
      });
    }
  }

  return { nodes, edges };
}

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

function FlowsModulePanelInner({ simulationId }: FlowsModulePanelProps) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [userFlow, setUserFlow] = useState<any>(null);
  const [hasStrategy, setHasStrategy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    if (!simulationId || simulationId === "undefined" || simulationId === "null") {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [flowsRes, strategyRes] = await Promise.all([
        fetch(`/api/flows/${simulationId}`),
        fetch(`/api/simulations/${simulationId}/strategy`),
      ]);

      if (flowsRes.ok) {
        const data = await flowsRes.json();
        if (data && data.userFlow) {
          setUserFlow(data.userFlow);
        } else {
          setUserFlow(null);
        }
      } else {
        setUserFlow(null);
      }

      if (strategyRes.ok) {
        const sData = await strategyRes.json();
        setHasStrategy(Boolean(sData && sData.strategy));
      } else {
        setHasStrategy(false);
      }
    } catch (err) {
      console.warn("Failed to load user flows or strategy:", err);
      setUserFlow(null);
      setHasStrategy(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [simulationId]);

  const handleGenerate = async () => {
    if (!hasStrategy) return;
    try {
      setGenerating(true);
      setError(null);
      const res = await fetch(`/api/flows/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simulationId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate flows");
      }
      setUserFlow(data.userFlow);
    } catch (err: any) {
      console.error(err);
      setError(sanitizeErrorMessage(err, "Failed to generate flows"));
    } finally {
      setGenerating(false);
    }
  };

  const userFlowGraph = useMemo(() => {
    if (!userFlow || !userFlow.steps) return { nodes: [], edges: [] };
    return buildGraph(userFlow.steps, "u");
  }, [userFlow]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 h-full animate-fadeIn">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-[13px] font-medium text-(--color-text-muted) animate-pulse">
          Loading Flows...
        </p>
      </div>
    );
  }

  if (!userFlow) {
    const canGenerate = hasStrategy;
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
          {canGenerate ? "Ready to Generate User Flows" : "Prerequisites Missing"}
        </h3>

        <p className="text-sm text-(--color-text-muted) max-w-md text-center mb-8">
          {canGenerate
            ? "The User Flow Engine generates diagram-based journeys with decision points and fallback paths grounded in your UX Strategy."
            : "To generate user flows you need: Problem & Strategy (Strategy module). Complete that first."}
        </p>

        {/* Prereq checklist */}
        <div className="flex flex-col gap-2 mb-8 w-full max-w-sm">
          <PrereqItem label="Problem & Strategy generated" met={hasStrategy} />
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
              {generating ? "Generating Flows..." : "Generate Flows"}
            </span>
          </button>
        )}
      </div>
    );
  }

  const confidenceIcon: Record<string, React.ReactNode> = {
    high: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    medium: <AlertTriangle className="w-4 h-4 text-yellow-500" />,
    low: <AlertCircle className="w-4 h-4 text-red-500" />,
  };
  const icon = confidenceIcon[userFlow.confidence] || null;

  return (
    <div className="flex flex-col h-full bg-(--color-bg) overflow-hidden relative">
      {/* Top Header */}
      <div className="flex flex-col z-10 relative">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <div>
              <h2 className="text-xl font-semibold text-(--color-text) flex items-center gap-2">
                User Flow
                <span className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 bg-(--color-bg) rounded-full border border-(--color-border) text-(--color-text-muted)">
                  {icon} {userFlow.confidence} Confidence
                </span>
              </h2>
              <p className="text-[13px] text-(--color-text-muted)">
                {userFlow.description}
              </p>
              {error && (
                <p className="text-[13px] text-red-400 mt-2 px-3 py-1.5 rounded-[6px] bg-red-500/10 border border-red-500/20 inline-block">
                  {sanitizeErrorMessage(error)}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-(--color-bg) border border-(--color-border) rounded-lg hover:bg-(--color-surface) transition-all text-sm font-semibold text-(--color-text)"
          >
            {generating ? (
              <LoadingSpinner size="sm" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Regenerate
          </button>
        </div>
      </div>

      <div className="flex-1 relative">
        <ReactFlow
          nodes={userFlowGraph.nodes}
          edges={userFlowGraph.edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.5 }}
          minZoom={0.2}
          maxZoom={2}
          className="bg-transparent"
        >
          <FitViewHandler nodes={userFlowGraph.nodes} />
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1.5}
            color="var(--color-text-muted)"
            style={{ opacity: 0.2, backgroundColor: "transparent" }}
          />
          <Controls
            className="bg-(--color-card-bg)! border-(--color-border)! !rounded-[6px] [&>button]:bg-transparent! [&>button]:border-(--color-border)! [&>button]:text-(--color-text-secondary)! [&>button:hover]:bg-(--color-surface)!"
            showInteractive={false}
          />
        </ReactFlow>
      </div>
    </div>
  );
}

export function FlowsModulePanel(props: any) {
  return (
    <ReactFlowProvider>
      <FlowsModulePanelInner {...props} />
    </ReactFlowProvider>
  );
}
