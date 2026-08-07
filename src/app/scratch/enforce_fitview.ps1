$files = @("src/app/features/design-artifacts/FlowsModulePanel.tsx", "src/app/features/design-artifacts/IAModulePanel.tsx")

foreach ($file in $files) {
    $content = Get-Content $file -Raw
    
    # 1. Add imports
    $content = $content -replace 'MarkerType\s*} from "@xyflow/react"', 'MarkerType, useReactFlow, ReactFlowProvider } from "@xyflow/react"'
    
    # 2. Rename main component to ...Inner
    if ($file -match "FlowsModulePanel") {
        $content = $content -replace 'export function FlowsModulePanel\(', 'function FlowsModulePanelInner('
    } else {
        $content = $content -replace 'export function IAModulePanel\(', 'function IAModulePanelInner('
    }
    
    # 3. Insert <FitViewHandler /> into <ReactFlow>
    if ($file -match "FlowsModulePanel") {
        $content = $content -replace '(?s)(<ReactFlow.*?>)', "`$1`n          <FitViewHandler nodes={userFlowGraph.nodes} />"
    } else {
        $content = $content -replace '(?s)(<ReactFlow.*?>)', "`$1`n          <FitViewHandler nodes={nodes} />"
    }
    
    # 4. Add FitViewHandler component and Wrapper
    $handlerAndWrapper = ""
    if ($file -match "FlowsModulePanel") {
        $handlerAndWrapper = @"

function FitViewHandler({ nodes }: { nodes: any[] }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (nodes && nodes.length > 0) {
      setTimeout(() => fitView({ padding: 0.5, duration: 400 }), 50);
    }
  }, [nodes, fitView]);
  return null;
}

export function FlowsModulePanel(props: any) {
  return (
    <ReactFlowProvider>
      <FlowsModulePanelInner {...props} />
    </ReactFlowProvider>
  );
}
"@
    } else {
        $handlerAndWrapper = @"

function FitViewHandler({ nodes }: { nodes: any[] }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (nodes && nodes.length > 0) {
      setTimeout(() => fitView({ padding: 0.5, duration: 400 }), 50);
    }
  }, [nodes, fitView]);
  return null;
}

export function IAModulePanel(props: any) {
  return (
    <ReactFlowProvider>
      <IAModulePanelInner {...props} />
    </ReactFlowProvider>
  );
}
"@
    }
    
    $content += $handlerAndWrapper
    
    Set-Content $file $content
}
