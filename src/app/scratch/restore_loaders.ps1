$files = @("src/app/features/design-artifacts/FlowsModulePanel.tsx", "src/app/features/design-artifacts/IAModulePanel.tsx")

foreach ($file in $files) {
    $content = Get-Content $file -Raw
    
    # 1. Add Loading Block back before the empty state checks
    if ($file -match "FlowsModulePanel") {
        $loadingBlock = @"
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

"@
        $content = $content -replace 'if \(!userFlow\) \{', ($loadingBlock + '  if (!userFlow) {')
    } else {
        $loadingBlock = @"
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

"@
        $content = $content -replace 'if \(nodes.length === 0\) \{', ($loadingBlock + '  if (nodes.length === 0) {')
    }
    
    # 2. Improve FitViewHandler with longer delay and better options
    $newHandler = @"
function FitViewHandler({ nodes }: { nodes: any[] }) {
  const { fitView } = useReactFlow();
  useEffect(() => {
    if (nodes && nodes.length > 0) {
      // Use a slightly longer delay to ensure ReactFlow has finished internal layout
      const timer = setTimeout(() => {
        fitView({ padding: 0.2, duration: 800 });
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [nodes, fitView]);
  return null;
}
"@
    $content = $content -replace 'function FitViewHandler.*?\}', $newHandler
    
    Set-Content $file $content
}
