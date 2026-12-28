param([switch]$Docker)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $folder = Join-Path $env:LOCALAPPDATA 'Finora\backups'
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    if ($Docker) {
        docker compose exec -T db pg_dump -U finora -d finora -Fc -f "/tmp/$stamp.dump"
        if ($LASTEXITCODE) { throw 'Falha no pg_dump.' }
        docker compose cp "db:/tmp/$stamp.dump" "$folder\$stamp.dump"
        if ($LASTEXITCODE) { throw 'Falha na copia.' }
        docker compose exec -T db rm "/tmp/$stamp.dump"
    } else {
        $src = Join-Path $env:APPDATA 'Finora\dados'
        if ($env:FINORA_DIR) { $src = $env:FINORA_DIR }
        if (-not (Get-ChildItem $src -Filter '*.json')) { throw 'Nao ha perfis para copiar.' }
        Compress-Archive -Path "$src\*.json" -DestinationPath "$folder\$stamp.zip"
    }
    Write-Host "Backup em $folder"
} finally { Pop-Location }
