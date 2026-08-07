$envFile = Get-Content -Path .env.local
foreach ($line in $envFile) {
    if ($line -match "^(#.*|\s*)$") { continue }
    if ($line -match "^([^=]+)=(.*)$") {
        $key = $matches[1]
        $value = $matches[2]
        $value = $value -replace '^"|"$', ''
        Write-Host "Adding $key to production,preview..."
        $value | npx vercel env add $key "production,preview" --yes
        
        Write-Host "Adding $key to development..."
        $value | npx vercel env add $key "development" --no-sensitive --yes
    }
}
Write-Host "Done."
