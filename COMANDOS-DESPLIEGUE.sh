#!/bin/bash
# FindIt - Comandos de Despliegue
# Copiar y ejecutar sección por sección

echo "════════════════════════════════════════════════════════════"
echo "  FindIt - Script de Despliegue"
echo "════════════════════════════════════════════════════════════"
echo ""

# =============================================================================
# PASO 1: CONFIGURAR SECRETOS (ANTES DEL PRIMER DESPLIEGUE)
# =============================================================================

echo "PASO 1: Configurar secretos..."
echo ""
echo "⚠️  IMPORTANTE: Reemplaza los valores de ejemplo con tus propios secretos"
echo ""

# --- DEVELOPMENT ---
echo "# Development"
# cf workers secrets update ADMIN_SECRET --text "admin-dev-secret-123" --mode development
# cf workers secrets update SESSION_SECRET --text "session-dev-key-456" --mode development
# cf workers secrets update TURNSTILE_SECRET_KEY --text "1x0000000000000000000000000000000AA" --mode development

# --- QA ---
echo "# QA"
# cf workers secrets update ADMIN_SECRET --text "admin-qa-secret-789" --mode qa
# cf workers secrets update SESSION_SECRET --text "session-qa-key-012" --mode qa
# cf workers secrets update TURNSTILE_SECRET_KEY --text "0x4AAAAAGlrKuDir4j_815Q-SECRET-AQUI" --mode qa

# --- PRODUCTION ---
echo "# Production"
# cf workers secrets update ADMIN_SECRET --text "admin-prod-secret-xyz" --mode production
# cf workers secrets update SESSION_SECRET --text "session-prod-key-abc" --mode production
# cf workers secrets update TURNSTILE_SECRET_KEY --text "0x4AAAAAGlrKzJnXynYVSMH-SECRET-AQUI" --mode production

echo ""
echo "✅ Descomenta y ejecuta los comandos anteriores con tus valores reales"
echo ""

# =============================================================================
# PASO 2: APLICAR MIGRACIONES DE BASE DE DATOS
# =============================================================================

echo "PASO 2: Aplicar migraciones..."
echo ""

# Development
echo "# Aplicando migraciones en DEVELOPMENT..."
# cf d1 migrations apply findit-ai-db-dev --mode development

# QA
echo "# Aplicando migraciones en QA..."
# cf d1 migrations apply findit-ai-db-qa --mode qa

# Production
echo "# Aplicando migraciones en PRODUCTION..."
# cf d1 migrations apply findit-ai-db-prod --mode production

echo ""
echo "✅ Descomenta los comandos según el ambiente que quieras desplegar"
echo ""

# =============================================================================
# PASO 3: DESPLEGAR WORKERS
# =============================================================================

echo "PASO 3: Desplegar Workers..."
echo ""

# --- DEVELOPMENT ---
echo "# Development - Dry Run"
# cf deploy --mode development --dry-run

echo "# Development - Despliegue Real"
# cf deploy --mode development

# --- QA ---
echo "# QA - Dry Run"
# cf deploy --mode qa --dry-run

echo "# QA - Despliegue Real"
# cf deploy --mode qa

# --- PRODUCTION ---
echo "# Production - Dry Run"
# cf deploy --mode production --dry-run

echo "# Production - Despliegue Real (¡CUIDADO!)"
# cf deploy --mode production

echo ""
echo "✅ Despliegue completado"
echo ""

# =============================================================================
# PASO 4: VERIFICAR POST-DESPLIEGUE
# =============================================================================

echo "PASO 4: Verificar endpoints..."
echo ""

# Development
echo "# Verificando DEVELOPMENT..."
echo "Health: curl https://findit-ai-dev.fritz-flores-27.workers.dev/api/health"
echo "Info: curl https://findit-ai-dev.fritz-flores-27.workers.dev/api/info"
echo "Categories: curl https://findit-ai-dev.fritz-flores-27.workers.dev/api/categories"
echo ""

# QA
echo "# Verificando QA..."
echo "Health: curl https://findit-ai-qa.fritz-flores-27.workers.dev/api/health"
echo "Info: curl https://findit-ai-qa.fritz-flores-27.workers.dev/api/info"
echo ""

# Production
echo "# Verificando PRODUCTION..."
echo "Health: curl https://findit-ai-prod.fritz-flores-27.workers.dev/api/health"
echo "Info: curl https://findit-ai-prod.fritz-flores-27.workers.dev/api/info"
echo ""

echo "════════════════════════════════════════════════════════════"
echo "  ✅ Script completado"
echo "════════════════════════════════════════════════════════════"
echo ""
echo "📝 Próximos pasos:"
echo "   1. Descomenta los comandos que necesites"
echo "   2. Reemplaza valores de ejemplo con tus secretos reales"
echo "   3. Ejecuta sección por sección"
echo "   4. Verifica cada despliegue antes de continuar al siguiente"
echo ""
