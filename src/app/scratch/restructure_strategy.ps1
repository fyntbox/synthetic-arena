# 1. Update StrategyModulePanel.tsx
$strategyPath = "src/app/features/design-artifacts/StrategyModulePanel.tsx"
if (Test-Path $strategyPath) {
  $content = Get-Content $strategyPath -Raw
    
  # Standardize Title Font Size
  $content = $content -replace 'text-2xl font-semibold text-\(--color-text\)', 'text-xl font-semibold text-(--color-text)'

  # Extract sections using regex
  # User Goals
  $userGoalsRegex = '(?s)<GlassCard className="p-6 border-\(--color-border\) bg-\(--color-card-bg\)">\s*<SectionHeader\s*icon={<Target[^>]*/>}\s*label="User Goals".*?</ul>\s*</GlassCard>'
  $userGoalsMatch = [regex]::Match($content, $userGoalsRegex).Value

  # Business Goals
  $businessGoalsRegex = '(?s)<GlassCard className="p-6 border-\(--color-border\) bg-\(--color-card-bg\)">\s*<SectionHeader\s*icon={<Briefcase[^>]*/>}\s*label="Business Goals".*?</ul>\s*</GlassCard>'
  $businessGoalsMatch = [regex]::Match($content, $businessGoalsRegex).Value

  # Opportunities
  $oppsRegex = '(?s)<GlassCard className="p-6 border-\(--color-border\) bg-\(--color-card-bg\)">\s*<SectionHeader\s*icon={<TrendingUp[^>]*/>}\s*label="Opportunities".*?</div>\s*</GlassCard>'
  $oppsMatch = [regex]::Match($content, $oppsRegex).Value

  # Solution Ideas
  $ideasRegex = '(?s)<div>\s*<div className="flex items-center gap-2 mb-4">\s*<Lightbulb.*?Solution Ideas.*?</div>\s*<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">.*?</div>\s*</div>'
  $ideasMatch = [regex]::Match($content, $ideasRegex).Value

  # Principles
  $principlesRegex = '(?s)<GlassCard className="p-6 border-\(--color-border\) bg-\(--color-card-bg\)">\s*<SectionHeader\s*icon={<Star[^>]*/>}\s*label="Design Principles".*?</ul>\s*</GlassCard>'
  $principlesMatch = [regex]::Match($content, $principlesRegex).Value

  # Priorities
  $prioritiesRegex = '(?s)<GlassCard className="p-6 border-\(--color-border\) bg-\(--color-card-bg\)">\s*<SectionHeader\s*icon={<Layers[^>]*/>}\s*label="Design Priorities".*?</ol>\s*</GlassCard>'
  $prioritiesMatch = [regex]::Match($content, $prioritiesRegex).Value

  # Construct New Layout
  $newLayout = @"
      {/* ─── Row 1: Goals & Opportunities (3 Columns) ────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        $userGoalsMatch
        $businessGoalsMatch
        $oppsMatch
      </div>

      {/* ─── Row 2: Ideas & Strategy (2 Main Columns) ────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Solution Ideas (2/3 width) */}
        <div className="lg:col-span-2">
          $ideasMatch
        </div>

        {/* Right: Principles & Priorities (1/3 width) */}
        <div className="space-y-6">
          $principlesMatch
          $prioritiesMatch
        </div>
      </div>
"@

  # Replace the block from 2. Goals to the end of 5. Design Strategy
  $fullBlockRegex = '(?s){/\* ─── 2\. Goals .*?{/\* ─── 5\. Design Strategy .*?</div>\s*</div>'
  $content = [regex]::Replace($content, $fullBlockRegex, $newLayout)
    
  Set-Content $strategyPath $content
}

# 2. Update ClusterModulePanel.tsx
$clusterPath = "src/app/features/design-artifacts/ClusterModulePanel.tsx"
if (Test-Path $clusterPath) {
  $content = Get-Content $clusterPath -Raw
  $content = $content -replace 'text-2xl font-semibold text-\(--color-text\)', 'text-xl font-semibold text-(--color-text)'
  Set-Content $clusterPath $content
}

# 3. Update SyntheticUserPanel.tsx
$personaPath = "src/app/features/design-artifacts/SyntheticUserPanel.tsx"
if (Test-Path $personaPath) {
  $content = Get-Content $personaPath -Raw
  $content = $content -replace 'text-2xl font-semibold text-\[var\(--color-text\)\].*?Synthesized Population', 'text-xl font-semibold text-(--color-text) mb-2 flex items-center gap-3">`n          <Users className="w-5 h-5 text-(--color-primary)" />`n          Synthesized Population'
  Set-Content $personaPath $content
}
