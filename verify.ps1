$ErrorActionPreference = 'Stop'
$port = docker compose port backend 8080
if (!$port) { throw 'Start the backend with docker compose up -d --build' }
$url = "http://$port"
$ready = $false
for ($i = 0; $i -lt 45; $i++) {
    try {
        $health = Invoke-RestMethod "$url/actuator/health" -TimeoutSec 3
        if ($health.status -eq 'UP') { $ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 2
}
if (!$ready) { throw 'Check docker compose logs backend' }

$version = docker compose exec -T db psql -U career -d career -Atc "select count(*) from flyway_schema_history where version='1' and success"
if ($version -ne '1') { throw 'Expected one successful V1 migration' }
py "$PSScriptRoot/tests/integration.py"
if ($LASTEXITCODE -ne 0) { throw "Integration checks failed" }
