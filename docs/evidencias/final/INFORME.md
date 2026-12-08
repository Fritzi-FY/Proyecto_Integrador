# Cierre de FindIt

**Fecha de verificación:** 8 de diciembre de 2026
**Alcance:** comprobaciones de solo lectura y capturas de Production. No se crearon recursos, no se desplegó, no se modificaron datos remotos y no se leyeron secretos.

## Ambientes y aislamiento

| Ambiente | Worker | Health / D1 | Categorías | Usuarios | Reportes |
|---|---|---|---:|---:|---:|
| Development | `findit-ai-dev` | HTTP 200 / consulta D1 OK | 7 | 4 | 14 |
| QA | `findit-ai-qa` | HTTP 200 / consulta D1 OK | 7 | 3 | 13 |
| Production | `findit-ai-prod` | HTTP 200 / consulta D1 OK | 7 | 3 | 13 |

Las rutas públicas de health, categorías, reportes, login y publicación respondieron en los tres ambientes. Los Workers desplegados reportan el ambiente esperado. La metadata de versiones confirma bindings D1 distintos por ambiente, además de namespaces KV y buckets R2 distintos.

Las consultas agregadas de solo lectura confirmaron tablas y filas en cada base. La comparación en memoria de firmas de reportes encontró 12 registros compartidos entre ambientes y registros exclusivos en cada uno (2 en Development, 1 en QA y 1 en Production), consistente con una base de ejemplo común más datos separados por ambiente. No se consultaron directamente campos de perfil, credenciales ni datos de sesión.

**Anomalía de inventario:** `cf d1 list` reportó `num_tables: 0` para las tres bases, aunque las consultas agregadas contra `usuarios`, `categorias` y `reportes` tuvieron éxito y devolvieron los conteos de la tabla anterior. Conviene confirmar por qué difiere esa metadata.

## Categorías, API, autenticación y fotografías

- **Categorías:** las siete categorías se sirven correctamente en los tres ambientes.
- **API:** health, categorías y listados de reportes respondieron HTTP 200. Las páginas de login, registro y publicación cargan.
- **Autenticación:** sin cookie, `/api/auth/session` responde HTTP 401; `/admin.html` redirige a `/login.html` (HTTP 302). Es el comportamiento esperado sin sesión. No se probaron credenciales ni se creó una cuenta.
- **Turnstile:** la aplicación publica la site key desde `/api/info`, pero no se obtuvo un token válido ni se completaron formularios. Playwright registró solicitudes de challenge fallidas/abortadas; la verificación real del widget sigue pendiente.
- **Fotografías R2:** se probaron todas las claves referenciadas por reportes y se descartó el contenido de las respuestas.

| Ambiente | Referencias de imagen | HTTP 200 (imagen) | HTTP 404 |
|---|---:|---:|---:|
| Development | 8 | 2 | 6 |
| QA | 6 | 0 | 6 |
| Production | 7 | 0 | 7 |

Las referencias R2 rotas son un bloqueo funcional: ningún reporte con fotografía de QA o Production tiene actualmente una imagen disponible. En Development solo 2 de 8 referencias funcionan.

## Servicios Cloudflare comprobados

- **Workers:** los tres Workers existen, tienen despliegues activos y cada URL pública sirve su aplicación.
- **D1:** una base independiente para cada ambiente; queries agregadas confirmaron datos.
- **Workers KV:** los tres namespaces configurados existen y están enlazados como `CACHE`.
- **R2:** existen los buckets separados `findit-images-dev`, `findit-images-qa` y `findit-images-prod`; el acceso a objetos reveló las referencias rotas indicadas arriba.
- **Static Assets:** las páginas y assets se sirven desde los Workers.
- **Turnstile:** integración de aplicación y site key pública presentes; validación interactiva end-to-end no confirmada.
- **Observabilidad:** habilitada en la configuración; metadata del Worker Production confirma logs.
- **Cron Trigger:** la configuración define una ejecución diaria a las 02:00 UTC. No se disparó ni se probó manualmente durante este cierre.

No hay bindings de Workers AI, Vectorize o Queues en la configuración de esta aplicación; las sugerencias actuales son heurísticas SQL.

## Acceso administrativo y datos públicos

La ruta administrativa exige sesión de administrador. Sin credenciales disponibles y sin leer secretos, no fue posible capturar el dashboard autenticado. La captura `production-admin-acceso.png` documenta la redirección al login, no el dashboard.

También se observaron registros visibles públicamente que describen documentos de identidad e incluyen referencias a personas. No se verificó si el contenido es sintético. Antes de compartir ampliamente Production, confirmar que esos datos son ficticios o retirar/anonimizar los registros; no se modificaron datos durante esta verificación.

## Pruebas y revisión de secretos

| Comando / revisión | Resultado |
|---|---|
| `npm run typecheck` | Correcto, sin errores |
| `npm test` | Correcto, código de salida 0; pasaron los casos de API, R2, autenticación, permisos y límites |
| Revisión de `.gitignore` | `.env*`, `.dev.vars*`, certificados y archivos de credenciales están ignorados; los archivos de ejemplo están exceptuados |
| Escaneo de patrones comunes | 808 archivos de texto del worktree y 3.962 blobs de texto en 8 commits; 0 coincidencias |

El escaneo de secretos es por patrones y no constituye una garantía matemática. El `.dev.vars` local ignorado no se abrió ni se incluyó en el escaneo; tampoco se consultaron secretos de Cloudflare.

## Capturas Playwright de Production

- [Portada](production-portada.png)
- [Catálogo](production-catalogo.png)
- [Login](production-login.png)
- [Registro](production-registro.png)
- [Publicación](production-publicacion.png)
- [Acceso administrativo (redirección al login)](production-admin-acceso.png)

## Pendientes para cerrar

1. Restaurar o corregir las imágenes R2 faltantes en Development, QA y Production.
2. Verificar el flujo real de Turnstile y autenticación con credenciales autorizadas, sin exponerlas.
3. Obtener una sesión administrativa autorizada para capturar el dashboard.
4. Confirmar que los reportes públicos no contienen datos personales reales.
5. Aclarar la metadata `num_tables: 0` devuelta por `cf d1 list`.
