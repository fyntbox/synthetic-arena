$files = Get-ChildItem -Path src/app/features/design-artifacts, src/app/features/simulation, src/app/features/persona -Include *.tsx -Recurse
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    # Change text-xs (12px) to text-[13px] for general content
    $content = $content -replace 'text-xs', 'text-[13px]'
    # Ensure badges/labels that were text-[10px] or text-[11px] stay small as allowed
    # (No changes needed if they are already small, but let's check for text-[11px] and maybe move to 12px?)
    # User said 12px, 10px fine for badges.
    Set-Content $file.FullName $content
}
