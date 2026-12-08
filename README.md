# FindIt

FindIt es una aplicación universitaria para publicar, buscar y gestionar reportes de objetos perdidos y encontrados.

## Ambientes publicados

| Ambiente | Aplicación | Health check |
|---|---|---|
| Development | [findit-ai-dev](https://findit-ai-dev.fritz-flores-27.workers.dev) | [API health](https://findit-ai-dev.fritz-flores-27.workers.dev/api/health) |
| QA | [findit-ai-qa](https://findit-ai-qa.fritz-flores-27.workers.dev) | [API health](https://findit-ai-qa.fritz-flores-27.workers.dev/api/health) |
| Production | [findit-ai-prod](https://findit-ai-prod.fritz-flores-27.workers.dev) | [API health](https://findit-ai-prod.fritz-flores-27.workers.dev/api/health) |

Cada ambiente usa su propio Worker, base D1, namespace KV y bucket R2. Los nombres y bindings se definen en [`cloudflare.config.ts`](cloudflare.config.ts).

## Arquitectura

```text
Navegador
  ├── HTML, CSS, JavaScript e imágenes estáticas (Cloudflare Static Assets)
  └── API REST (/api/*)
        └── Cloudflare Worker (TypeScript)
              ├── D1: usuarios, categorías, reportes, coincidencias y reclamos
              ├── KV: caché de categorías
              ├── R2: fotografías de reportes
              └── Turnstile: verificación antiabuso
```

El Worker enruta las peticiones, valida entradas y aplica la lógica de negocio. D1 guarda metadatos y relaciones; las fotografías se guardan en R2 y se referencian desde los reportes. Los archivos estáticos viven en `public/`. Las migraciones están en `migrations/` y las pruebas en `tests/`.

## Funcionalidades

- Catálogo con búsqueda, filtros por tipo, categoría y estado, paginación y vista de detalle.
- Publicación de reportes por invitados o usuarios con cuenta, y gestión de objetos perdidos o encontrados.
- Adjuntar fotografías JPEG, PNG o WebP; el servidor valida tipo y tamaño antes de guardarlas en R2.
- Registro e inicio de sesión de usuarios, cierre de sesión y consulta de cuenta.
- Solicitudes para recuperar objetos y administración protegida de reportes y reclamos.
- Estadísticas por estado y categoría.
- Sugerencias de reportes relacionados mediante similitud heurística en SQL; no utiliza un modelo de IA externo.
- Tarea programada diaria para limpiar sesiones y límites expirados y archivar reportes antiguos.

## Tecnologías

- Cloudflare Workers, D1 (SQLite), Workers KV, R2 y Static Assets.
- Cloudflare Turnstile y Cron Triggers.
- TypeScript en el Worker; HTML, CSS y JavaScript nativo en el frontend.
- Zod para validación; Cloudflare CLI (`cf`) para el proyecto y sus recursos.
- TypeScript (`tsc`) y TSX para verificación y pruebas.

## Páginas

| Página | Ruta | Acceso |
|---|---|---|
| Portada y catálogo | `/` | Público |
| Detalle de reporte | `/detalle.html?id=<id>` | Público |
| Publicar reporte | `/reportar.html` | Público; también pueden publicar invitados |
| Iniciar sesión o registrarse | `/login.html` | Público |
| Mi cuenta | `/cuenta.html` | Requiere sesión |
| Panel administrativo | `/admin.html` | Requiere sesión de administrador |

## API

La API devuelve JSON y está documentada en [`docs/api.md`](docs/api.md). Incluye health e información del servicio, categorías, estadísticas, reportes, reclamos, autenticación, cuenta y lectura de imágenes.

## Desarrollo y validación

Requisitos: Node.js 22.18 o posterior y dependencias del proyecto.

```bash
npm install
npm run dev
npm run typecheck
npm test
```

La configuración local de secretos se mantiene fuera de Git. Usa [`.dev.vars.example`](.dev.vars.example) solo como referencia y configura tus propios valores locales en `.dev.vars`.

## Estado de cierre

Los resultados de la comprobación de ambientes, recursos, fotografías, seguridad, pruebas y capturas están en [`docs/evidencias/final/INFORME.md`](docs/evidencias/final/INFORME.md). Las capturas son de Production. La verificación encontró referencias R2 rotas y no pudo acceder al dashboard administrativo sin credenciales; consulta el informe antes de considerar la entrega operativamente cerrada.

## Documentación adicional

- [API](docs/api.md)
- [Infraestructura](docs/infraestructura.md)
- [Checklist de despliegue](docs/despliegue-checklist.md)
- [Pruebas](docs/pruebas.md)

## Licencia

MIT. Consulta [`LICENSE`](LICENSE).
