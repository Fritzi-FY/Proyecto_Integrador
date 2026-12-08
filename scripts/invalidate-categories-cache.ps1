# Script para invalidar caché KV de categorías
$ErrorActionPreference = "Stop"

# KV namespace ID para development
$kvId = "5545114bd6a44e82abd165e28e349e8f"
$cacheKey = "categories:all"

Write-Host "Invalidando cache de categorias en KV..." -ForegroundColor Cyan

try {
    # Buscar comando para eliminar key de KV
    Write-Host "Buscando comando de KV..." -NoNewline
    $searchResult = cf cli search "delete kv key" | ConvertFrom-Json
    Write-Host " OK" -ForegroundColor Green
    
    # Eliminar key de KV
    Write-Host "Eliminando key '$cacheKey'..." -NoNewline
    cf kv delete $kvId --key $cacheKey 2>&1 | Out-Null
    Write-Host " OK" -ForegroundColor Green
    
    Write-Host "Cache invalidado exitosamente" -ForegroundColor Green
}
catch {
    Write-Host " FAILED" -ForegroundColor Red
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host "Cache expirara automaticamente en 60 segundos" -ForegroundColor Yellow
}
