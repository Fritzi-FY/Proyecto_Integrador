# 🔍 FindIt AI

**Sistema Universitario de Objetos Perdidos y Encontrados con Inteligencia Artificial**

FindIt AI es una aplicación web serverless desarrollada con Cloudflare Workers que permite a la comunidad universitaria reportar objetos perdidos y encontrados, adjuntar fotografías, buscar mediante descripciones y recibir sugerencias de coincidencias mediante inteligencia artificial.

---

## 📋 Tabla de Contenidos

- [Características](#-características)
- [Stack Tecnológico](#-stack-tecnológico)
- [Requisitos Previos](#-requisitos-previos)
- [Instalación](#-instalación)
- [Desarrollo Local](#-desarrollo-local)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Base de Datos](#-base-de-datos)
- [API Endpoints](#-api-endpoints)
- [Despliegue](#-despliegue)
- [Testing](#-testing)
- [Contribución](#-contribución)
- [Licencia](#-licencia)

---

## ✨ Características

- 📸 **Publicación de reportes** con fotografías adjuntas
- 🔍 **Búsqueda avanzada** de objetos por descripción
- 🤖 **Sugerencias con IA** basadas en similitud de características
- ⚡ **Serverless** con Cloudflare Workers (edge computing)
- 🗄️ **Base de datos D1** (SQLite en el edge)
- 🎨 **Interfaz responsive** sin frameworks pesados
- 🔐 **Seguridad** y validación de datos
- 📊 **Monitoreo** de estado del sistema

---

## 🛠️ Stack Tecnológico

| Categoría | Tecnología |
|-----------|-----------|
| **CLI** | Cloudflare CLI (`cf`) v1.0.0-rc.9 |
| **Runtime** | Cloudflare Workers |
| **Lenguaje** | TypeScript 5.7+ |
| **Frontend** | HTML5, CSS3, JavaScript (Vanilla) |
| **Assets** | Cloudflare Static Assets |
| **Base de Datos** | Cloudflare D1 (SQLite) |
| **Testing** | Vitest |
| **Control de Versiones** | Git + GitHub |

---

## 📦 Requisitos Previos

- **Node.js** v24.18.0 o superior
- **npm** v11.16.0 o superior
- **Git** v2.53.0 o superior
- **Cloudflare CLI** v1.0.0-rc.9 o superior
- **Cuenta de Cloudflare** autenticada

### Verificar Instalaciones

```bash
node --version
npm --version
git --version
cf --version
cf auth whoami
```

---

## 🚀 Instalación

### 1. Clonar el Repositorio

```bash
git clone https://github.com/Fritzi-FY/Proyecto_Integrador.git
cd Proyecto_Integrador
```

### 2. Instalar Dependencias

```bash
npm install
```

### 3. Configurar Base de Datos

La base de datos `nexo-tech-db` ya está creada. Para aplicar migraciones (cuando existan):

```bash
cf d1 migrations apply nexo-tech-db --local
```

---

## 💻 Desarrollo Local

### Iniciar Servidor de Desarrollo

```bash
npm run dev
# o directamente
cf dev
```

El servidor estará disponible en `http://localhost:8787`

### Verificar Tipos TypeScript

```bash
npm run typecheck
```

### Ejecutar Tests

```bash
npm test
```

---

## 📂 Estructura del Proyecto

```
D:\Proyecto_Integrador/
├── src/
│   ├── index.ts              # Entry point del Worker
│   ├── routes/
│   │   └── api.ts            # Enrutador de API
│   ├── services/             # Lógica de negocio (futuro)
│   ├── middleware/           # Middlewares personalizados (futuro)
│   ├── utils/                # Funciones auxiliares (futuro)
│   └── types/
│       └── env.ts            # Definiciones de tipos
├── public/
│   ├── index.html            # Página principal
│   ├── styles.css            # Estilos
│   └── app.js                # Lógica del cliente
├── migrations/               # Migraciones de D1
├── seeds/                    # Datos de prueba
├── tests/                    # Tests automatizados
├── docs/
│   └── evidencias/           # Documentación del proyecto
├── .kiro/
│   └── steering/             # Configuración de Kiro
├── cloudflare.config.ts      # Configuración de Cloudflare
├── tsconfig.json             # Configuración TypeScript
├── package.json              # Dependencias y scripts
├── AGENTS.md                 # Guía para agentes de IA
├── README.md                 # Este archivo
└── .gitignore                # Archivos ignorados por Git
```

---

## 🗄️ Base de Datos

### Información de la Base de Datos D1

- **Nombre:** nexo-tech-db
- **UUID:** `706bf40c-29f8-4165-9ceb-e540760503de`
- **Estado:** Operacional
- **Tablas:** 0 (en desarrollo)

### Crear Migraciones

```bash
cf d1 migrations create nexo-tech-db nombre_migracion
```

### Aplicar Migraciones (Local)

```bash
cf d1 migrations apply nexo-tech-db --local
```

### Aplicar Migraciones (Producción)

⚠️ **Requiere autorización explícita**

```bash
cf d1 migrations apply nexo-tech-db
```

### Ejecutar Consultas SQL (Local)

```bash
cf d1 execute nexo-tech-db --local --command="SELECT * FROM items"
```

---

## 🔌 API Endpoints

### Health Check

**GET** `/api/health`

Verifica el estado del Worker y la conexión a la base de datos.

**Respuesta:**
```json
{
  "success": true,
  "message": "FindIt AI Worker is running",
  "timestamp": "2026-12-07T23:39:00.000Z",
  "services": {
    "worker": "operational",
    "database": "operational"
  }
}
```

### Endpoints Futuros

- `POST /api/items/lost` - Reportar objeto perdido
- `POST /api/items/found` - Reportar objeto encontrado
- `GET /api/items` - Listar todos los objetos
- `GET /api/items/:id` - Obtener detalles de un objeto
- `GET /api/search` - Buscar objetos
- `GET /api/matches/:id` - Obtener sugerencias de IA

---

## 🚢 Despliegue

### Validar Antes de Desplegar

```bash
npm run typecheck
npm test
cf deploy --dry-run
```

### Desplegar a Producción

⚠️ **Requiere autorización explícita**

```bash
cf deploy
```

---

## 🧪 Testing

### Ejecutar Tests

```bash
npm test
```

### Tests en Modo Watch

```bash
npm test -- --watch
```

### Cobertura de Tests

```bash
npm test -- --coverage
```

---

## 📚 Documentación Adicional

- [AGENTS.md](./AGENTS.md) - Guía para agentes de IA
- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [Cloudflare D1 Documentation](https://developers.cloudflare.com/d1/)
- [Cloudflare CLI Reference](https://developers.cloudflare.com/workers/cli-reference/)

---

## 🤝 Contribución

Este es un proyecto integrador universitario. Las contribuciones están abiertas siguiendo estas reglas:

1. Crear una rama desde `main`
2. Implementar cambios con commits descriptivos
3. Verificar con `npm run typecheck` y `npm test`
4. Crear Pull Request con descripción detallada
5. Esperar revisión y aprobación

### Convenciones de Commits

```
feat: nueva característica
fix: corrección de bug
docs: cambios en documentación
style: formato, punto y coma faltantes, etc.
refactor: refactorización de código
test: agregar o modificar tests
chore: tareas de mantenimiento
```

---

## 👥 Autores

- **Fritz Flores** - [Fritzi-FY](https://github.com/Fritzi-FY)

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para más detalles.

---

## 🎓 Proyecto Integrador

**Universidad:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH)  
**Curso:** Proyecto Integrador  
**Año:** 2026  
**Objetivo:** Desarrollar una aplicación serverless completa utilizando tecnologías modernas de edge computing.

---

## 📞 Contacto

Para preguntas o sugerencias sobre el proyecto:

- **Email:** fritz.flores.27@unsch.edu.pe
- **GitHub:** [Fritzi-FY/Proyecto_Integrador](https://github.com/Fritzi-FY/Proyecto_Integrador)

---

**Desarrollado con ❤️ y ☁️ Cloudflare Workers**
