$files = @("src/app/features/design-artifacts/FlowsModulePanel.tsx", "src/app/features/design-artifacts/IAModulePanel.tsx")

foreach ($file in $files) {
    $content = Get-Content $file -Raw
    
    # Remove any duplicated or malformed FitViewHandler functions
    $content = $content -replace '(?s)function FitViewHandler.*?\n}', ""
    
    # Add a clean FitViewHandler at the end of the file, before the exports
    $cleanHandler = @"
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
"@
    
    if ($file -match "FlowsModulePanel") {
        $content = $content -replace 'function FlowsModulePanelInner', ($cleanHandler + "`n`nfunction FlowsModulePanelInner")
    } else {
        $content = $content -replace 'function IAModulePanelInner', ($cleanHandler + "`n`nfunction IAModulePanelInner")
    }

    Set-Content $file $content
}
