$targetFiles = @(
    "src/app/features/design-artifacts/SyntheticUserPanel.tsx",
    "src/app/features/design-artifacts/ClusterModulePanel.tsx",
    "src/app/features/design-artifacts/StrategyModulePanel.tsx"
)

foreach ($filePath in $targetFiles) {
    if (Test-Path $filePath) {
        $content = Get-Content $filePath -Raw
        # Remove 'container mx-auto'
        $content = $content -replace 'container mx-auto', ''
        # Remove 'max-w-[0-9a-z-]+ mx-auto'
        $content = $content -replace 'max-w-[0-9a-z-]+ mx-auto', ''
        # Clean up double spaces
        $content = $content -replace '  +', ' '
        Set-Content $filePath $content
    }
}
