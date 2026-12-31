$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if ((docker compose exec -T backend printenv SPRING_PROFILES_ACTIVE) -ne 'dev') { throw 'Local dev profile required' }
    if ((docker compose port backend 8080) -ne '127.0.0.1:8080') { throw 'Local backend required' }
    $file = '.local-demo-comparison.xml'
    if (!(Test-Path $file)) {
        $secret = ConvertTo-SecureString ([guid]::NewGuid().ToString('N')) -AsPlainText -Force
        [pscredential]::new([guid]::NewGuid().ToString('N').Substring(0,10),$secret) | Export-Clixml -LiteralPath $file
    }
    $config = @{}
    foreach ($tag in 'recruiter','demo-college','demo-comparison') {
        $credential = Import-Clixml -LiteralPath ".local-$tag.xml"
        $config[$tag] = @{email=$credential.UserName;password=$credential.GetNetworkCredential().Password}
    }
    $config | ConvertTo-Json -Compress | node frontend/local-comparison.mjs
    if ($LASTEXITCODE) { throw 'Comparison seed did not finish' }
} finally { Pop-Location }
