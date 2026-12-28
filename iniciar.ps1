param([switch]$Docker,[switch]$Recompilar)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if ($Docker) {
        if (-not (Test-Path .env)) {
            $bytes = New-Object byte[] 32
            $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
            $rng.GetBytes($bytes)
            $rng.Dispose()
            $secret = ([BitConverter]::ToString($bytes)).Replace('-', '')
            Set-Content -Encoding ascii -Path .env -Value "POSTGRES_PASSWORD=$secret"
        }
        docker compose up --build -d
        if ($LASTEXITCODE) { throw 'Verifique o Docker Desktop.' }
        Write-Host 'Finora em http://127.0.0.1:8787'
        return
    }
    if ($Recompilar -or -not (Test-Path .\Finora.exe)) {
        Set-Location frontend
        npm.cmd ci --ignore-scripts
        if ($LASTEXITCODE) { throw 'Falha ao instalar dependencias.' }
        npm.cmd run build
        if ($LASTEXITCODE) { throw 'Falha na interface.' }
        Set-Location ..\backend
        go build -trimpath -o ..\Finora.exe ./cmd/server
        if ($LASTEXITCODE) { throw 'Falha no Go.' }
        Set-Location ..
    }
    & .\Finora.exe
} finally { Pop-Location }
