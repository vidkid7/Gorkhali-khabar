$ErrorActionPreference = "Stop"
$secretWasSet = Test-Path Env:AUTH_SECRET
$previousSecret = $env:AUTH_SECRET
$databaseWasSet = Test-Path Env:DATABASE_URL
$previousDatabase = $env:DATABASE_URL
$directWasSet = Test-Path Env:DIRECT_URL
$previousDirect = $env:DIRECT_URL
try {
  if (-not $secretWasSet -or [string]::IsNullOrWhiteSpace($env:AUTH_SECRET)) {
    $env:AUTH_SECRET = "compose-config-validation-only"
  }
  if (-not $databaseWasSet -or [string]::IsNullOrWhiteSpace($env:DATABASE_URL)) {
    $env:DATABASE_URL = "postgresql://compose:compose@127.0.0.1:5432/compose"
  }
  if (-not $directWasSet -or [string]::IsNullOrWhiteSpace($env:DIRECT_URL)) {
    $env:DIRECT_URL = "postgresql://compose:compose@127.0.0.1:5432/compose"
  }
  $services = docker compose config --services
} finally {
  if ($secretWasSet) { $env:AUTH_SECRET = $previousSecret }
  else { Remove-Item Env:AUTH_SECRET -ErrorAction SilentlyContinue }
  if ($databaseWasSet) { $env:DATABASE_URL = $previousDatabase }
  else { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue }
  if ($directWasSet) { $env:DIRECT_URL = $previousDirect }
  else { Remove-Item Env:DIRECT_URL -ErrorAction SilentlyContinue }
}
$required = @("app", "redis", "mailpit")
$missing = $required | Where-Object { $_ -notin $services }
if ($missing) { throw "Missing services: $($missing -join ', ')" }
