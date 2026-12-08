# FindIt AI - Guía para Agentes de IA

Este documento proporciona directrices para que los agentes de IA (como Kiro, ChatGPT, Claude, etc.) trabajen eficientemente en este proyecto usando **Cloudflare CLI (`cf`)**.

---

## 🎯 Principios Generales

### 1. Usar Cloudflare CLI (`cf`)
- Este proyecto utiliza **Cloudflare CLI (`cf`)** en lugar de Wrangler.
- Todos los comandos de desarrollo, despliegue y gestión de recursos deben usar `cf`.

### 2. Descubrimiento de Comandos

**NUNCA explores comandos con llamadas anidadas a `--help`.**

La mejor forma de descubrir comandos es:

```bash
cf cli search "<describe la tarea que deseas realizar>"
```

**Reglas para búsquedas:**
- Mantén las consultas **anónimas**
- Describe solo la **acción y tipo de recurso**
- **NO incluyas**: nombres, emails, dominios, IDs de cuenta o recursos, tokens u otros valores identificables

**Ejemplo:**
```bash
# ✅ Correcto
cf cli search "create d1 database"
cf cli search "deploy worker"
cf cli search "list all databases"

# ❌ Incorrecto (contiene información sensible)
cf cli search "create database for findit-ai"
cf cli search "deploy fritz.flores worker"
```

Retorna 5 coincidencias compactas en JSON con descripciones cortas. **Elige la mejor coincidencia** en lugar de repetir búsquedas similares.

### 3. Ayuda Detallada de Comandos

Una vez que descubras el comando:

```bash
<comando-descubierto> --help
```

**Ejemplo:**
```bash
cf d1 create --help
cf deploy --help
```

### 4. Validar Parámetros con `cf schema`

Para obtener detalles de solicitud API, reemplaza `cf` con `cf schema`:

```bash
cf schema <comando>
```

**Ejemplo:**
```bash
cf schema d1 create
cf schema deploy
```

### 5. Consultar Documentación Oficial

Para guías, documentación y ejemplos de Cloudflare:

```bash
cf docs search "<pregunta>"
```

Retorna resultados JSON ordenados. Obtén la URL de un resultado y descarga con `Accept: text/markdown` para leer la página completa.

**Ejemplo:**
```bash
cf docs search "d1 database migrations"
cf docs search "workers assets configuration"
```

---

## 🚀 Flujo de Trabajo Recomendado

### Desarrollo Local

```bash
# Iniciar servidor de desarrollo
cf dev

# Verificar tipos TypeScript
npm run typecheck

# Ejecutar tests
npm test
```

### Antes de Desplegar

**SIEMPRE ejecuta `--dry-run` antes de cualquier operación de despliegue o creación de recursos:**

```bash
cf deploy --dry-run
```

Esto muestra qué se ejecutará sin realizar cambios reales.

### Despliegue

```bash
# Desplegar a producción
cf deploy

# Desplegar con nombre específico
cf deploy --name findit-ai
```

---

## 🗄️ Gestión de Base de Datos D1

### Crear Migraciones

```bash
# Buscar cómo crear migraciones
cf cli search "create d1 migration"

# Ejecutar el comando descubierto
cf d1 migrations create <database-name> <migration-name>
```

### Aplicar Migraciones

```bash
cf d1 migrations apply <database-name>
```

### Consultas SQL Locales

```bash
# Ejecutar consulta en desarrollo local
cf d1 execute <database-name> --local --command="SELECT * FROM items"
```

### Consultas SQL en Producción

```bash
# Ejecutar consulta en producción (requiere confirmación)
cf d1 execute <database-name> --command="SELECT * FROM items"
```

---

## 🔐 Seguridad y Autenticación

### Verificar Autenticación

```bash
cf auth whoami
```

### Variables de Entorno y Secretos

**NUNCA** guardes credenciales en Git. Usa variables de entorno:

```bash
# Agregar secreto
cf cli search "add secret to worker"

# Listar secretos
cf cli search "list worker secrets"
```

---

## 📋 Operaciones con Costo o Riesgo

**Solicita AUTORIZACIÓN EXPLÍCITA del usuario antes de:**

1. **Desplegar a producción** (`cf deploy`)
2. **Crear recursos remotos** (bases de datos, buckets R2, etc.)
3. **Eliminar recursos** (`cf d1 delete`, etc.)
4. **Modificar configuración de producción**
5. **Ejecutar comandos SQL destructivos** (DROP, DELETE, TRUNCATE)

**Ejemplo:**
```
🤖 Agente: "Voy a crear una nueva base de datos D1 llamada 'findit-ai-db'. 
Esto tiene un costo asociado. ¿Deseas continuar? (sí/no)"
```

---

## 📂 Estructura del Proyecto

```
D:\Proyecto_Integrador/
├── src/
│   ├── index.ts              # Punto de entrada del Worker
│   ├── routes/               # Enrutadores de API
│   ├── services/             # Lógica de negocio
│   ├── middleware/           # Middlewares personalizados
│   ├── utils/                # Utilidades
│   └── types/                # Definiciones TypeScript
├── public/                   # Archivos estáticos (HTML, CSS, JS)
├── migrations/               # Migraciones de D1
├── seeds/                    # Datos de prueba
├── tests/                    # Tests automatizados
├── docs/                     # Documentación
│   └── evidencias/           # Evidencias del proyecto
├── cloudflare.config.ts      # Configuración de Cloudflare
├── tsconfig.json             # Configuración TypeScript
├── package.json              # Dependencias y scripts
└── README.md                 # Documentación principal
```

---

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Ejecutar tests en modo watch
npm test -- --watch

# Cobertura de tests
npm test -- --coverage
```

---

## 🔍 Búsqueda de Endpoints y Recursos

### Listar Bases de Datos D1

```bash
cf cli search "list d1 databases"
# Luego ejecuta el comando descubierto
```

### Listar Workers Desplegados

```bash
cf cli search "list workers"
```

### Ver Logs en Tiempo Real

```bash
cf cli search "tail worker logs"
```

---

## 📚 Recursos Adicionales

- [Documentación oficial de Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Documentación de D1](https://developers.cloudflare.com/d1/)
- [Cloudflare CLI Reference](https://developers.cloudflare.com/workers/cli-reference/)

---

## ⚠️ Notas Importantes

1. **No expongas tokens, credenciales o información sensible** en logs, commits o documentación.
2. **Valida siempre con `--dry-run`** antes de despliegues o cambios destructivos.
3. **Usa `cf cli search`** como primera opción para descubrir comandos.
4. **Consulta `cf docs search`** para guías y ejemplos oficiales.
5. **Solicita autorización** antes de operaciones con costo o riesgo.

---

**Última actualización:** Diciembre 2026  
**Versión de Cloudflare CLI:** v1.0.0-rc.9
