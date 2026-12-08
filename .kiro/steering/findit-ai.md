# FindIt AI - Reglas de Desarrollo para Kiro

## Stack Tecnológico
- **CLI:** Cloudflare CLI (`cf`) - NO usar Wrangler
- **Runtime:** Cloudflare Workers
- **Lenguaje:** TypeScript
- **Frontend:** HTML, CSS, JavaScript (vanilla, sin frameworks)
- **Assets:** Cloudflare Static Assets
- **Base de datos:** Cloudflare D1 (nexo-tech-db)
- **Control de versiones:** Git + GitHub

## Comandos Cloudflare CLI

### Descubrimiento de Comandos
```bash
cf cli search "<acción y tipo de recurso>"
```
- Mantén búsquedas anónimas
- NO incluyas: nombres, emails, dominios, IDs, tokens
- Elige la mejor coincidencia, no repitas búsquedas

### Validación Antes de Ejecutar
```bash
# Ver ayuda detallada
<comando> --help

# Validar parámetros API
cf schema <comando>

# Simular sin ejecutar
cf deploy --dry-run
```

### Documentación
```bash
cf docs search "<pregunta sobre Cloudflare>"
```

## Reglas de Seguridad

### NUNCA Commits de:
- Tokens o credenciales
- Archivos `.env` con valores reales
- Claves privadas (*.pem, *.key)
- IDs de recursos sensibles en comentarios

### Solicitar Autorización Antes de:
1. `cf deploy` (despliegue a producción)
2. Crear recursos remotos (D1, R2, KV)
3. Eliminar recursos
4. Ejecutar SQL destructivo (DROP, DELETE, TRUNCATE)
5. Modificar configuración de producción

## Estructura del Proyecto
```
src/
├── index.ts           # Entry point del Worker
├── routes/            # API endpoints
├── services/          # Lógica de negocio
├── middleware/        # Interceptores
├── utils/             # Funciones auxiliares
└── types/             # Definiciones TypeScript

public/                # Static assets
migrations/            # D1 migrations
seeds/                 # Datos de prueba
tests/                 # Unit tests
```

## Workflow de Desarrollo

1. **Desarrollo local:**
   ```bash
   npm install
   cf dev
   ```

2. **Verificación:**
   ```bash
   npm run typecheck
   npm test
   ```

3. **Antes de desplegar:**
   ```bash
   cf deploy --dry-run
   ```

4. **Despliegue (CON AUTORIZACIÓN):**
   ```bash
   cf deploy
   ```

## TypeScript
- Strict mode habilitado
- Tipos explícitos en funciones públicas
- No usar `any` sin justificación
- Preferir interfaces sobre types para objetos

## Convenciones de Código
- Nombres de archivos: kebab-case
- Funciones: camelCase
- Clases/Interfaces: PascalCase
- Constantes: UPPER_SNAKE_CASE
- Comentarios en español para lógica de negocio

## D1 Database
- Usar migraciones para cambios de esquema
- Validar SQL con `--local` antes de producción
- Preparar statements para prevenir SQL injection
- Manejar errores de conexión gracefully

## API Response Format
```typescript
{
  success: boolean;
  data?: any;
  error?: string;
  timestamp?: string;
}
```

## Logging
- Console.log solo en desarrollo
- Capturar errores con contexto suficiente
- NO loggear datos sensibles
