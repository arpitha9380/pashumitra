# PowerShell script to start portable PostgreSQL server locally on port 5432

$pgDir = "C:\Users\student\pgsql"
$dataDir = "C:\Users\student\pgsql_data"
$zipPath = "C:\Users\student\postgres.zip"

if (-not (Test-Path "$pgDir\bin\postgres.exe")) {
    if (Test-Path $zipPath) {
        Write-Host "Extracting PostgreSQL binaries..."
        Expand-Archive -Path $zipPath -DestinationPath "C:\Users\student" -Force
    } else {
        Write-Host "PostgreSQL binaries not found at $zipPath"
        exit 1
    }
}

$bin = "$pgDir\bin"

if (-not (Test-Path $dataDir)) {
    Write-Host "Initializing PostgreSQL data directory..."
    & "$bin\initdb.exe" -U postgres -A trust -E UTF8 --pwfile=<(echo postgres) "$dataDir"
}

Write-Host "Starting PostgreSQL server on port 5432..."
& "$bin\pg_ctl.exe" -D "$dataDir" -l "$dataDir\server.log" start

Start-Sleep -Seconds 3

Write-Host "Creating database dairy_farm..."
& "$bin\createdb.exe" -U postgres -h localhost -p 5432 dairy_farm

Write-Host "PostgreSQL server started successfully on port 5432!"
