param([switch]$VerifyOnly)
# Local Compose demo only. Store the random password encrypted for this Windows account.
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $file = Join-Path $PSScriptRoot '.local-recruiter.xml'
    $endpoint = docker compose port backend 8080
    if ($endpoint -notmatch '^127\.0\.0\.1:\d+$') { throw 'Start the project with docker compose up -d first.' }
    $api = "http://$endpoint/api/v1/auth"
    $new = !(Test-Path -LiteralPath $file)
    if ($new) {
        $email = "recruiter-$([guid]::NewGuid().ToString('N').Substring(0,12))@example.invalid"
        $password = [guid]::NewGuid().ToString('N')
        $credential = [pscredential]::new($email,(ConvertTo-SecureString $password -AsPlainText -Force))
        $body = @{ name='Practice Recruiter'; email=$email; password=$password } | ConvertTo-Json
        $created = Invoke-RestMethod "$api/register" -Method Post -ContentType application/json -Body $body
        $id = [long]$created.id
        $role = docker compose exec -T db psql -U career -d career -Atqc "UPDATE users SET role='RECRUITER', updated_at=now() WHERE id=$id AND email='$email' AND role='STUDENT' RETURNING role"
        if ($role -ne 'RECRUITER') { throw 'Demo account setup failed.' }
        $credential | Export-Clixml -LiteralPath $file
    } else {
        $credential = Import-Clixml -LiteralPath $file
    }
    $login = @{email=$credential.UserName; password=$credential.GetNetworkCredential().Password} | ConvertTo-Json
    $pair = Invoke-RestMethod "$api/login" -Method Post -ContentType application/json -Body $login
    $me = Invoke-RestMethod "$api/me" -Headers @{Authorization="Bearer $($pair.accessToken)"}
    if ($me.role -ne 'RECRUITER') { throw 'Unexpected account role.' }
    Write-Output "Recruiter verified for http://localhost:5173/login"
    if (!$VerifyOnly) {
        Write-Output "Email  $($credential.UserName)"
        Write-Output "Password  $($credential.GetNetworkCredential().Password)"
    }
} finally {
    Pop-Location
}
