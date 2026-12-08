# Script para aplicar correcciones UTF-8 de iconos usando char()
$ErrorActionPreference = "Stop"
$dbId = "92d4f582-c96c-4153-a5fc-9ec2b9fe72a9"

Write-Host "Aplicando correcciones UTF-8 de iconos a findit-ai-db-dev..." -ForegroundColor Cyan

# Leer queries desde el archivo SQL
$sqlFile = Join-Path $PSScriptRoot "fix-utf8-icons.sql"
$sqlContent = Get-Content $sqlFile -Raw -Encoding UTF8

# Separar por punto y coma y filtrar líneas vacías y comentarios
$statements = $sqlContent -split ';' | Where-Object { 
    $line = $_.Trim()
    $line -ne '' -and -not $line.StartsWith('--')
}

$count = 0
foreach ($stmt in $statements) {
    $cleanStmt = $stmt.Trim()
    if ($cleanStmt -eq '') { continue }
    
    try {
        $count++
        Write-Host "  UPDATE $count..." -NoNewline
        cf d1 query $dbId --sql "$cleanStmt;" | Out-Null
        Write-Host " OK" -ForegroundColor Green
    }
    catch {
        Write-Host " FAILED" -ForegroundColor Red
    }
}

Write-Host "Completado: $count actualizaciones" -ForegroundColor Green
