$files = Get-ChildItem -Path src -Include *.tsx,*.css -Recurse
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    # Remove leading-*, uppercase, and tracking-* utility classes
    # Uses negative lookbehind to avoid .toUpperCase() in JS
    $newContent = $content -replace '(?<!\.)\b(leading-[a-z0-9\[\]!%./]+|uppercase|tracking-[a-z0-9\[\]!%./]+)\b', ''
    # Clean up double spaces
    $newContent = $newContent -replace '  +', ' '
    Set-Content $file.FullName $newContent
}
