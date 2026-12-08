# ✅ FindIt - Verificación Rápida Pre-Despliegue

## Checklist de 2 Minutos

### ✅ Código

- [x] `npm run typecheck` → Exit 0, sin errores
- [x] Turnstile widgets en HTML (reportar.html, detalle.html)
- [x] Turnstile token capturado en JS (reportar.js, detalle.js)
- [x] TURNSTILE_SITE_KEY inyectado en index.ts
- [x] Sanitización aplicada en handlers (reports.ts, claims.ts)
- [x] Endpoints admin comentados en api.ts
- [x] R2 placeholder en images.ts
- [x] ALLOW_TEST_USER solo en local (cloudflare.config.ts)

### ⚠️ Pre-Despliegue (Usuario debe hacer)

- [ ] Secretos configurados en Cloudflare
  - [ ] ADMIN_SECRET
  - [ ] SESSION_SECRET
  - [ ] TURNSTILE_SECRET_KEY
- [ ] Migraciones D1 aplicadas al ambiente
- [ ] Turnstile widgets creados en Dashboard (qa, production)

### 🚀 Comandos de Despliegue

```bash
# 1. Configurar secretos (una vez por ambiente)
cf workers secrets update ADMIN_SECRET --text "..." --mode <ambiente>
cf workers secrets update SESSION_SECRET --text "..." --mode <ambiente>
cf workers secrets update TURNSTILE_SECRET_KEY --text "..." --mode <ambiente>

# 2. Aplicar migraciones
cf d1 migrations apply findit-ai-db-<ambiente> --mode <ambiente>

# 3. Desplegar
cf deploy --mode <ambiente> --dry-run  # Verificar primero
cf deploy --mode <ambiente>            # Despliegue real
```

### ✅ Verificación Post-Despliegue

```bash
# Health check
curl https://findit-ai-<ambiente>.fritz-flores-27.workers.dev/api/health

# Debe responder:
{
  "status": "ok",
  "service": "FindIt",
  "worker": "running",
  "environment": "<ambiente>",
  "d1": { "query": "ok" }
}
```

### 📋 Endpoints Críticos a Probar

1. **GET** `/api/health` → 200 OK
2. **GET** `/api/info` → 200 OK con metadata
3. **GET** `/api/categories` → 200 OK con lista
4. **GET** `/api/reports` → 200 OK con lista paginada (sin usuario_correo)
5. **POST** `/api/reports` → 400 sin Turnstile (en remoto)
6. **Frontend** `/` → Debe cargar y mostrar reportes
7. **Frontend** `/reportar.html` → Widget Turnstile visible
8. **Frontend** `/detalle.html?id=1` → Detalle carga, widget en modal

### 🔒 Seguridad a Validar

- [ ] `usuario_correo` NO aparece en GET /api/reports
- [ ] `evidencia_privada` NO aparece en respuestas
- [ ] POST sin Turnstile token rechazado (ambiente remoto)
- [ ] `usuario_id` en body rechazado (ambiente remoto)
- [ ] Admin endpoints retornan 404
- [ ] DELETE imagen sin auth retorna 401
- [ ] PUT reporte ajeno retorna 403

### 📄 Documentación

Si necesitas más detalles, consulta:

- **DEPLOY-READY.md** - Pasos completos de despliegue
- **docs/despliegue-checklist.md** - Checklist exhaustivo
- **COMANDOS-DESPLIEGUE.sh** - Script con todos los comandos
- **RESUMEN-ACTIVIDADES.md** - Qué se hizo y por qué

---

**¿Todo marcado? → Estás listo para `cf deploy`**
