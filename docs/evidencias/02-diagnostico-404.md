# 🔧 Evidencia 02: Diagnóstico y Corrección del Error 404 en /api/health

**Fecha:** 8 de diciembre de 2026  
**Responsable:** Fritz Flores  
**Estado:** ✅ Resuelto

---

## 🎯 Problema Reportado

Al ejecutar `cf dev` y realizar una solicitud HTTP a `/api/health`:

```bash
curl.exe -i http://localhost:8787/api/health
```

**Resultado obtenido:**
```
HTTP/1.1 404 Not Found
Vary: Origin
Content-Length: 0
```

---

## 🔍 Diagnóstico Realizado

### 1. Verificación del Entorno

```bash
cf --version
# 🍊☁  cf · v1.0.0-rc.9

node --version
# v24.18.0

npm --version
# 11.16.0
```

### 2. Inspección de Archivos

#### ✅ `src/index.ts` - Correcto
El Worker principal tenía el enrutamiento correcto:
- Rutas `/api/*` → `handleApiRequest()`
- Otros → archivos estáticos via `env.ASSETS`

#### ✅ `src/routes/api.ts` - Correcto
El endpoint `/api/health` estaba implementado correctamente.

#### ❌ `cloudflare.config.ts` - **PROBLEMA PRINCIPAL**
Configuración inicial:
```typescript
export default {
  worker: {
    name: "findit-ai",
    main: "src/index.ts",
    compatibility_date: "2024-12-01",
    compatibility_flags: ["nodejs_compat"],
    assets: {
      directory: "public",
      binding: "ASSETS"
      // ❌ FALTABA: run_worker_first
    }
  },
  d1_databases: [...]
};
```

**Causa raíz identificada:**  
Cuando se configura `assets` en Cloudflare Workers, **por defecto los archivos estáticos se sirven ANTES de invocar el Worker code**. Las rutas `/api/*` estaban siendo manejadas por el sistema de assets en lugar del Worker.

### 3. Análisis de Documentación

Según la documentación oficial de Cloudflare:

> "By default, if a requested URL matches a file in the static assets directory, that file will be served — without invoking Worker code."

La solución requiere usar `run_worker_first`:

```typescript
{
  assets: {
    directory: "./dist",
    not_found_handling: "single-page-application",
    run_worker_first: ["/api/*"]
  }
}
```

### 4. Problemas Adicionales Encontrados

#### Problema A: Plugin de Vite incompatible
Al agregar `run_worker_first`, cf dev falló con:
```
@cloudflare/vite-plugin@1.72.1 is not compatible with cf's local runtime.
cf requires @cloudflare/vite-plugin >=2.0.0-beta.v.13 <3
```

**Solución:**
```bash
npm install --save-dev vite@latest @cloudflare/vite-plugin@^2.0.0-rc.0
```

#### Problema B: Formato de configuración obsoleto
El plugin v2 requiere un formato de configuración diferente. El antiguo formato con `worker.main`, `worker.assets.directory` no es compatible.

**Solución:**
```bash
cf migrate --force
```

Esto migró automáticamente `cloudflare.config.ts` al nuevo formato:

```typescript
import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "findit-ai",
    compatibilityDate: "2024-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/index.ts",
    env: {
      DB: bindings.d1({
        name: "nexo-tech-db",
        id: "706bf40c-29f8-4165-9ceb-e540760503de",
      }),
    },
  },
});
```

#### Problema C: Palabra reservada en SQL
La consulta original usaba:
```sql
SELECT 1 as check
```

`check` es una palabra reservada en SQLite, generando error:
```
D1_ERROR: near "check": syntax error at offset 12: SQLITE_ERROR
```

**Solución:**
```sql
SELECT 1 as status_check
```

---

## ✅ Solución Implementada

### Archivos Modificados

#### 1. `package.json`
```bash
# Actualizado Vite y plugin de Cloudflare
npm install --save-dev vite@latest @cloudflare/vite-plugin@^2.0.0-rc.0
```

**Versiones finales:**
- `vite`: 8.4.1
- `@cloudflare/vite-plugin`: 2.0.0-rc.10

#### 2. `cloudflare.config.ts` (migrado automáticamente)
```typescript
import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "findit-ai",
    compatibilityDate: "2024-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "src/index.ts",
    env: {
      DB: bindings.d1({
        name: "nexo-tech-db",
        id: "706bf40c-29f8-4165-9ceb-e540760503de",
      }),
    },
  },
});
```

#### 3. `vite.config.ts`
```typescript
import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig({
  plugins: [
    cloudflare(),
  ],
  server: {
    port: 8787,
  },
  build: {
    outDir: 'dist',
  },
  publicDir: 'public',
});
```

#### 4. `src/routes/api.ts`
Corregida la consulta SQL y actualizado el formato de respuesta:

```typescript
// ANTES
const dbCheck = await env.DB.prepare('SELECT 1 as check').first();
return new Response(JSON.stringify({
  success: true,
  message: 'FindIt AI Worker is running',
  ...
}));

// DESPUÉS
const dbCheck = await env.DB.prepare('SELECT 1 as status_check').first();
return new Response(JSON.stringify({
  status: 'ok',
  service: 'FindIt AI',
  ...
}));
```

---

## 🧪 Verificación de la Solución

### Test 1: Endpoint `/api/health`

**Comando:**
```bash
curl.exe -i http://localhost:8787/api/health
```

**Resultado:**
```
HTTP/1.1 200 OK
Vary: Origin
content-length: 137
content-type: application/json
Date: Tue, 08 Dec 2026 05:32:53 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{
  "status":"ok",
  "service":"FindIt AI",
  "timestamp":"2026-12-08T05:32:53.824Z",
  "services":{
    "worker":"operational",
    "database":"operational"
  }
}
```

✅ **Status:** 200 OK  
✅ **Content-Type:** application/json  
✅ **Response:** JSON válido con `status: "ok"` y `service: "FindIt AI"`  
✅ **Database:** Conexión a D1 verificada (operational)

### Test 2: Endpoint inexistente

**Comando:**
```bash
curl.exe -i http://localhost:8787/api/nonexistent
```

**Resultado:**
```
HTTP/1.1 404 Not Found
Vary: Origin
content-length: 95
content-type: application/json
Date: Tue, 08 Dec 2026 05:32:54 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{
  "status":"error",
  "service":"FindIt AI",
  "error":"Endpoint not found",
  "path":"/api/nonexistent"
}
```

✅ **Status:** 404 Not Found  
✅ **Content-Type:** application/json  
✅ **Response:** JSON con mensaje de error descriptivo

### Test 3: Página principal

**Comando:**
```bash
curl.exe -i http://localhost:8787/
```

**Resultado:**
```
HTTP/1.1 200 OK
Vary: Origin
cf-cache-status: MISS
content-type: text/html
...
<!DOCTYPE html>
<html lang="es">
<head>
    <title>FindIt AI - Objetos Perdidos y Encontrados</title>
...
```

✅ **Status:** 200 OK  
✅ **Content-Type:** text/html  
✅ **Response:** HTML de la página principal

---

## 📊 Resumen de Cambios

| Archivo | Cambio | Motivo |
|---------|--------|--------|
| `package.json` | Actualizado `vite` a 8.4.1 y `@cloudflare/vite-plugin` a 2.0.0-rc.10 | Compatibilidad con cf v1.0.0-rc.9 |
| `cloudflare.config.ts` | Migrado a nuevo formato con `defineConfig` y `bindings` | Requerido por plugin v2 |
| `vite.config.ts` | Simplificado plugin cloudflare() | Configuración delegada a cloudflare.config.ts |
| `src/routes/api.ts` | Cambiado `SELECT 1 as check` → `SELECT 1 as status_check` | Evitar palabra reservada SQL |
| `src/routes/api.ts` | Actualizado formato de respuesta JSON | Consistencia: `status: "ok"`, `service: "FindIt AI"` |

---

## 🔑 Lecciones Aprendidas

### 1. Configuración de Assets en Cloudflare Workers
Cuando se usa `assets`, por defecto Cloudflare sirve archivos estáticos **antes** de ejecutar el Worker. Para que las rutas API sean manejadas por el Worker, es necesario:

- **Opción A:** Usar `run_worker_first: ["/api/*"]` (formato antiguo)
- **Opción B:** Con el nuevo cf CLI, la configuración se simplifica automáticamente

### 2. Compatibilidad de Versiones
El cf CLI v1.0.0-rc.9 requiere:
- `@cloudflare/vite-plugin` >= 2.0.0-rc.0
- `vite` >= 7.0.0

La versión 1.x del plugin NO es compatible.

### 3. Migración de Configuración
El nuevo cf CLI usa un formato de configuración diferente:
- **Antiguo:** `worker.main`, `worker.assets.directory`
- **Nuevo:** `worker.entrypoint`, `worker.env` con `bindings`

Usar `cf migrate --force` para migrar automáticamente.

### 4. Palabras Reservadas en SQL
Evitar usar palabras reservadas de SQLite como:
- `check`, `index`, `table`, `select`, `where`, etc.
- Usar nombres descriptivos: `status_check`, `item_index`, etc.

---

## 📝 Comandos para Reproducir la Solución

```bash
# 1. Actualizar dependencias
npm install --save-dev vite@latest @cloudflare/vite-plugin@^2.0.0-rc.0

# 2. Migrar configuración
cf migrate --force

# 3. Verificar tipos
npm run typecheck

# 4. Iniciar servidor
cf dev

# 5. Probar endpoint (en otra terminal)
curl.exe -i http://localhost:8787/api/health
```

---

## ✅ Estado Final

- ✅ Endpoint `/api/health` responde HTTP 200 OK
- ✅ Respuesta JSON válida con `status: "ok"` y `service: "FindIt AI"`
- ✅ Conexión a base de datos D1 verificada
- ✅ Endpoints inexistentes retornan 404 con JSON
- ✅ Archivos estáticos se sirven correctamente
- ✅ No se modificó la base de datos `nexo-tech-db`
- ✅ No se realizaron despliegues remotos

---

**Firmado por:** Fritz Flores  
**Fecha:** 8 de diciembre de 2026  
**Universidad:** UNSCH - Universidad Nacional de San Cristóbal de Huamanga
