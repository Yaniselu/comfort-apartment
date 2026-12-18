$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (-not (Test-Path 'backend/target/apartment-1.0.0.jar')) {
    Push-Location frontend
    try {
        npm.cmd ci
        if ($LASTEXITCODE) { throw 'npm ci failed' }
        npm.cmd run build
        if ($LASTEXITCODE) { throw 'Angular build failed' }
    } finally { Pop-Location }
    mvn.cmd -f backend/pom.xml clean verify
    if ($LASTEXITCODE) { throw 'Maven build failed' }
}
New-Item -ItemType Directory -Force -Path data | Out-Null
if (-not (Test-Path 'data/secrets.properties')) {
    if (Test-Path 'data/guide.enc') { throw 'Restore the original key before starting.' }
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $raw = New-Object byte[] 32
        $rng.GetBytes($raw)
        $key = [Convert]::ToBase64String($raw)
        $rng.GetBytes($raw)
        $password = [Convert]::ToBase64String($raw)
        Set-Content -Encoding Ascii -Path 'data/secrets.properties' -Value @("APP_KEY=$key", "ADMIN_PASSWORD=$password")
    } finally { $rng.Dispose() }
}
Write-Host 'http://127.0.0.1:3000/#/admin - admin - ADMIN_PASSWORD in data/secrets.properties'
java -jar backend/target/apartment-1.0.0.jar '--spring.config.additional-location=file:./data/secrets.properties'
