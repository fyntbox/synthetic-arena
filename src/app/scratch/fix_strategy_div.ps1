$path = "src/app/features/design-artifacts/StrategyModulePanel.tsx"
$content = Get-Content $path -Raw

# Count open vs closed divs in StrategyModulePanel
# Line 229: <div ...>
# Line 230: <div ...>
# Line 279: <div ...>
# Line 341: </div>
# Line 344: <div ...>
# Line 346: <div ...>
# Line 347: <div ...>
# Line 377: </div>
# Line 378: </div>
# Line 381: <div ...>
# Line 420: </div>
# Line 421: </div>
# Line 422: </div>

# Currently we have 7 opens and 6 closes in the main body.
# We need one more </div> before the ); }

# Replace the last three </div> and ); } with four </div> and ); }
$content = $content -replace '(?s)</div>\s*</div>\s*</div>\s*\);\s*}', '        </div>`n      </div>`n    </div>`n  </div>`n  );`n}'

Set-Content $path $content
