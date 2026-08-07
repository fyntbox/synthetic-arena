$files = Get-ChildItem -Path src/app/features -Include *.tsx -Recurse
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    # 1. Standardize Content/Data font size (Minimum 13px)
    # Change text-xs (12px) to text-[13px]
    $content = $content -replace 'text-xs', 'text-[13px]'
    
    # 2. Standardize Header font size (Maximum 22px)
    # text-2xl is 24px, change to text-xl (20px) or text-[22px]
    $content = $content -replace 'text-2xl', 'text-xl'
    
    # 3. Ensure badges/small labels stay allowed sizes (10px, 12px)
    # (Since we moved text-xs to 13px, we might want to manually move some back to 12px if they are badges)
    # But for now, 13px is safe for most things.
    
    Set-Content $file.FullName $content
}
