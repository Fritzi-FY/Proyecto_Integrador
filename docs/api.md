# 📡 API Documentation - FindIt

**Versión:** 1.0.0  
**Base URL:** `http://localhost:8787` (development)  
**Formato:** JSON  
**Charset:** UTF-8

---

## 🔐 Autenticación

### Development Local
En ambiente `development` con `ALLOW_TEST_USER=true`, se permite especificar `usuario_id` directamente en el body de las peticiones POST sin autenticación.

### QA / Production
Requiere header `Authorization: Bearer <sessionId>` obtenido mediante autenticación con `ADMIN_SECRET`.

---

## 📋 Endpoints

### 1. Health Check

**Endpoint:** `GET /api/health`  
**Autenticación:** No requerida  
**Descripción:** Verifica el estado del servicio y la conexión a D1.

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "service": "FindIt",
  "timestamp": "2026-12-08T07:27:09.789Z",
  "worker": "running",
  "environment": "development",
  "logLevel": "debug",
  "d1": {
    "binding": "DB",
    "database": "findit-ai-db-dev",
    "query": "ok"
  }
}
```

---

### 2. Información del Sistema

**Endpoint:** `GET /api/info`  
**Autenticación:** No requerida  
**Descripción:** Información sobre el sistema, versión y endpoints disponibles.

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "service": "FindIt",
    "version": "1.0.0",
    "environment": "development",
    "features": {
      "auth": true,
      "uploads": false,
      "suggestions": true
    },
    "endpoints": [
      "GET /api/health",
      "GET /api/info",
      "GET /api/categories",
      "GET /api/reports",
      "GET /api/reports/:id",
      "POST /api/reports",
      "PUT /api/reports/:id",
      "PATCH /api/reports/:id/status",
      "GET /api/stats",
      "POST /api/claims"
    ]
  },
  "timestamp": "2026-12-08T07:27:10.123Z"
}
```

---

### 3. Listar Categorías

**Endpoint:** `GET /api/categories`  
**Autenticación:** No requerida  
**Descripción:** Obtiene todas las categorías disponibles.

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": [
    {
      "id": 1,
      "nombre": "Electrónica",
      "descripcion": "Dispositivos electrónicos, celulares, tablets, etc.",
      "icono": "📱"
    },
    {
      "id": 2,
      "nombre": "Documentos",
      "descripcion": "DNI, carnets, certificados, etc.",
      "icono": "📄"
    }
  ],
  "timestamp": "2026-12-08T07:27:11.456Z"
}
```

---

### 4. Estadísticas

**Endpoint:** `GET /api/stats`  
**Autenticación:** No requerida  
**Descripción:** Estadísticas generales del sistema.

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "total_reportes": 12,
    "reportes_perdidos": 6,
    "reportes_encontrados": 6,
    "reportes_activos": 12,
    "reportes_resueltos": 0,
    "reportes_por_categoria": [
      {
        "categoria_id": 1,
        "categoria_nombre": "Electrónica",
        "categoria_icono": "📱",
        "total": 4
      }
    ],
    "reportes_recientes": [
      {
        "fecha": "2026-12-07",
        "total": 3
      },
      {
        "fecha": "2026-12-06",
        "total": 5
      }
    ]
  },
  "timestamp": "2026-12-08T07:27:12.789Z"
}
```

---

### 5. Listar Reportes

**Endpoint:** `GET /api/reports`  
**Autenticación:** No requerida  
**Descripción:** Lista reportes con filtros y paginación.

**Query Parameters:**
- `tipo` (opcional): `PERDIDO` | `ENCONTRADO`
- `estado` (opcional): `ACTIVO` | `EN_REVISION` | `RESUELTO` | `ARCHIVADO`
- `categoria_id` (opcional): ID de categoría (número)
- `usuario_id` (opcional): ID de usuario (número)
- `search` (opcional): Búsqueda de texto en título, descripción y color
- `fecha_desde` (opcional): Fecha mínima YYYY-MM-DD
- `fecha_hasta` (opcional): Fecha máxima YYYY-MM-DD
- `page` (opcional, default: 1): Número de página
- `limit` (opcional, default: 20, max: 100): Resultados por página

**Ejemplos:**
```
GET /api/reports
GET /api/reports?tipo=PERDIDO
GET /api/reports?categoria_id=1&estado=ACTIVO
GET /api/reports?search=iphone&page=1&limit=10
GET /api/reports?fecha_desde=2026-12-01&fecha_hasta=2026-12-08
```

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "items": [
      {
        "id": 1,
        "usuario_id": 1,
        "categoria_id": 1,
        "tipo": "PERDIDO",
        "titulo": "iPhone 14 negro perdido en biblioteca",
        "descripcion": "iPhone 14 de color negro con funda transparente...",
        "color": "Negro",
        "lugar": "Biblioteca Central, segundo piso",
        "fecha_objeto": "2026-12-07",
        "imagen_key": "reportes/u1/iphone14-negro.jpg",
        "estado": "ACTIVO",
        "estado_ia": "PENDIENTE",
        "fecha_creacion": "2026-12-08T06:53:15.031Z",
        "fecha_actualizacion": "2026-12-08T06:53:15.031Z",
        "usuario_nombre": "Ana Torres",
        "usuario_correo": "ana.torres@example.com",
        "categoria_nombre": "Electrónica",
        "categoria_icono": "📱"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 12,
      "totalPages": 1
    }
  },
  "timestamp": "2026-12-08T07:27:13.123Z"
}
```

---

### 6. Obtener Reporte Específico

**Endpoint:** `GET /api/reports/:id`  
**Autenticación:** No requerida  
**Descripción:** Obtiene un reporte específico con sugerencias de reportes relacionados.

**Path Parameters:**
- `id`: ID del reporte (número)

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "reporte": {
      "id": 1,
      "usuario_id": 1,
      "categoria_id": 1,
      "tipo": "PERDIDO",
      "titulo": "iPhone 14 negro perdido en biblioteca",
      "descripcion": "iPhone 14 de color negro con funda transparente...",
      "color": "Negro",
      "lugar": "Biblioteca Central, segundo piso",
      "fecha_objeto": "2026-12-07",
      "imagen_key": "reportes/u1/iphone14-negro.jpg",
      "estado": "ACTIVO",
      "estado_ia": "PENDIENTE",
      "fecha_creacion": "2026-12-08T06:53:15.031Z",
      "fecha_actualizacion": "2026-12-08T06:53:15.031Z",
      "usuario_nombre": "Ana Torres",
      "usuario_correo": "ana.torres@example.com",
      "categoria_nombre": "Electrónica",
      "categoria_icono": "📱"
    },
    "sugerencias": [
      {
        "id": 7,
        "tipo": "ENCONTRADO",
        "titulo": "Celular iPhone encontrado",
        "descripcion": "Se encontró un iPhone negro...",
        "color": "Negro",
        "lugar": "Biblioteca Central",
        "fecha_objeto": "2026-12-07",
        "categoria_nombre": "Electrónica",
        "categoria_icono": "📱",
        "score": 70,
        "motivos": [
          "Misma categoría",
          "Color: Negro",
          "2 palabras en común",
          "Fechas cercanas",
          "Lugar similar"
        ]
      }
    ]
  },
  "timestamp": "2026-12-08T07:27:14.456Z"
}
```

**Respuesta error (404):**
```json
{
  "status": "error",
  "error": "Reporte no encontrado",
  "timestamp": "2026-12-08T07:27:15.789Z"
}
```

---

### 7. Crear Reporte

**Endpoint:** `POST /api/reports`  
**Autenticación:** 
- Development local: Opcional (puede especificar `usuario_id`)
- QA/Production: Requerida (sesión determina el usuario)

**Body (JSON):**
```json
{
  "tipo": "PERDIDO",
  "categoria_id": 1,
  "titulo": "iPhone 14 negro perdido",
  "descripcion": "iPhone 14 de color negro con funda transparente. Perdido el 7 de diciembre en la biblioteca central.",
  "color": "Negro",
  "lugar": "Biblioteca Central, segundo piso",
  "fecha_objeto": "2026-12-07",
  "imagen_key": "reportes/u1/iphone14.jpg",
  "usuario_id": 1
}
```

**Campos:**
- `tipo` (requerido): `PERDIDO` | `ENCONTRADO`
- `categoria_id` (requerido): ID de categoría existente
- `titulo` (requerido): 3-140 caracteres
- `descripcion` (requerido): 3-2000 caracteres
- `color` (opcional): 2-30 caracteres
- `lugar` (requerido): 3-200 caracteres
- `fecha_objeto` (requerido): Fecha en formato YYYY-MM-DD
- `imagen_key` (opcional): Clave de objeto R2 con prefijo `reportes/`
- `usuario_id` (opcional): Solo en development local

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "id": 13,
    "usuario_id": 1,
    "categoria_id": 1,
    "tipo": "PERDIDO",
    "titulo": "iPhone 14 negro perdido",
    "descripcion": "iPhone 14 de color negro...",
    "color": "Negro",
    "lugar": "Biblioteca Central, segundo piso",
    "fecha_objeto": "2026-12-07",
    "imagen_key": "reportes/u1/iphone14.jpg",
    "estado": "ACTIVO",
    "estado_ia": "PENDIENTE",
    "fecha_creacion": "2026-12-08T07:27:16.123Z",
    "fecha_actualizacion": "2026-12-08T07:27:16.123Z",
    "usuario_nombre": "Ana Torres",
    "usuario_correo": "ana.torres@example.com",
    "categoria_nombre": "Electrónica",
    "categoria_icono": "📱"
  },
  "message": "Reporte creado exitosamente",
  "timestamp": "2026-12-08T07:27:16.123Z"
}
```

**Respuesta error (400) - Validación:**
```json
{
  "status": "error",
  "error": "titulo: String must contain at least 3 character(s), descripcion: String must contain at least 3 character(s)",
  "timestamp": "2026-12-08T07:27:17.456Z"
}
```

**Respuesta error (404) - Categoría no existe:**
```json
{
  "status": "error",
  "error": "Categoría no encontrada",
  "timestamp": "2026-12-08T07:27:18.789Z"
}
```

---

### 8. Actualizar Reporte

**Endpoint:** `PUT /api/reports/:id`  
**Autenticación:** Requerida (solo el dueño o admin)  
**Descripción:** Actualiza un reporte existente.

**Path Parameters:**
- `id`: ID del reporte (número)

**Body (JSON):**
```json
{
  "titulo": "iPhone 14 Pro negro perdido",
  "descripcion": "Descripción actualizada...",
  "color": "Negro mate",
  "lugar": "Biblioteca Central",
  "fecha_objeto": "2026-12-07",
  "categoria_id": 1
}
```

**Campos (todos opcionales):**
- `titulo`: 3-140 caracteres
- `descripcion`: 3-2000 caracteres
- `color`: 2-30 caracteres
- `lugar`: 3-200 caracteres
- `fecha_objeto`: Formato YYYY-MM-DD
- `categoria_id`: ID de categoría existente
- `imagen_key`: Clave de objeto R2 con prefijo `reportes/`

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "id": 1,
    "usuario_id": 1,
    "categoria_id": 1,
    "tipo": "PERDIDO",
    "titulo": "iPhone 14 Pro negro perdido",
    "descripcion": "Descripción actualizada...",
    "color": "Negro mate",
    "lugar": "Biblioteca Central",
    "fecha_objeto": "2026-12-07",
    "imagen_key": "reportes/u1/iphone14-negro.jpg",
    "estado": "ACTIVO",
    "estado_ia": "PENDIENTE",
    "fecha_creacion": "2026-12-08T06:53:15.031Z",
    "fecha_actualizacion": "2026-12-08T07:27:19.123Z",
    "usuario_nombre": "Ana Torres",
    "usuario_correo": "ana.torres@example.com",
    "categoria_nombre": "Electrónica",
    "categoria_icono": "📱"
  },
  "message": "Reporte actualizado exitosamente",
  "timestamp": "2026-12-08T07:27:19.123Z"
}
```

**Respuesta error (401) - Sin autenticación:**
```json
{
  "status": "error",
  "error": "Sesión requerida",
  "timestamp": "2026-12-08T07:27:20.456Z"
}
```

**Respuesta error (403) - Sin permisos:**
```json
{
  "status": "error",
  "error": "No tienes permiso para actualizar este reporte",
  "timestamp": "2026-12-08T07:27:21.789Z"
}
```

---

### 9. Cambiar Estado del Reporte

**Endpoint:** `PATCH /api/reports/:id/status`  
**Autenticación:** Requerida (solo el dueño o admin)  
**Descripción:** Cambia el estado de un reporte (ej: marcar como recuperado).

**Path Parameters:**
- `id`: ID del reporte (número)

**Body (JSON):**
```json
{
  "estado": "RESUELTO"
}
```

**Campos:**
- `estado` (requerido): `ACTIVO` | `EN_REVISION` | `RESUELTO` | `ARCHIVADO`

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "id": 1,
    "usuario_id": 1,
    "categoria_id": 1,
    "tipo": "PERDIDO",
    "titulo": "iPhone 14 negro perdido en biblioteca",
    "descripcion": "iPhone 14 de color negro...",
    "color": "Negro",
    "lugar": "Biblioteca Central, segundo piso",
    "fecha_objeto": "2026-12-07",
    "imagen_key": "reportes/u1/iphone14-negro.jpg",
    "estado": "RESUELTO",
    "estado_ia": "PENDIENTE",
    "fecha_creacion": "2026-12-08T06:53:15.031Z",
    "fecha_actualizacion": "2026-12-08T07:27:22.123Z",
    "usuario_nombre": "Ana Torres",
    "usuario_correo": "ana.torres@example.com",
    "categoria_nombre": "Electrónica",
    "categoria_icono": "📱"
  },
  "message": "Estado actualizado exitosamente",
  "timestamp": "2026-12-08T07:27:22.123Z"
}
```

---

### 10. Crear Reclamo

**Endpoint:** `POST /api/claims`  
**Autenticación:** 
- Development local: Opcional (puede especificar `usuario_id`)
- QA/Production: Requerida (sesión determina el usuario)

**Descripción:** Crea una solicitud de recuperación de un objeto encontrado.

**Body (JSON):**
```json
{
  "reporte_id": 7,
  "evidencia_privada": "privado/r1/ticket-compra.jpg",
  "usuario_id": 1
}
```

**Campos:**
- `reporte_id` (requerido): ID del reporte a reclamar
- `evidencia_privada` (opcional): Clave de objeto R2 con prefijo `privado/`
- `usuario_id` (opcional): Solo en development local

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "data": {
    "id": 1,
    "reporte_id": 7,
    "usuario_id": 1,
    "evidencia_privada": "privado/r1/ticket-compra.jpg",
    "estado": "PENDIENTE",
    "fecha_creacion": "2026-12-08T07:27:23.456Z",
    "usuario_nombre": "Ana Torres",
    "usuario_correo": "ana.torres@example.com",
    "reporte_titulo": "Celular iPhone encontrado",
    "reporte_tipo": "ENCONTRADO"
  },
  "message": "Reclamo creado exitosamente",
  "timestamp": "2026-12-08T07:27:23.456Z"
}
```

**Respuesta error (400) - Reclamo propio:**
```json
{
  "status": "error",
  "error": "No puedes reclamar tu propio reporte",
  "timestamp": "2026-12-08T07:27:24.789Z"
}
```

**Respuesta error (400) - Reclamo duplicado:**
```json
{
  "status": "error",
  "error": "Ya has reclamado este reporte",
  "timestamp": "2026-12-08T07:27:25.123Z"
}
```

---

## 🚫 Respuestas de Error

### Formato estándar de error
```json
{
  "status": "error",
  "error": "Mensaje descriptivo del error",
  "timestamp": "2026-12-08T07:27:26.456Z"
}
```

### Códigos de estado HTTP
- `200` - Éxito
- `400` - Bad Request (validación fallida, datos inválidos)
- `401` - Unauthorized (sin autenticación)
- `403` - Forbidden (sin permisos)
- `404` - Not Found (recurso no encontrado)
- `405` - Method Not Allowed (método HTTP no permitido)
- `500` - Internal Server Error (error del servidor)
- `503` - Service Unavailable (servicio no disponible)

---

## 🔍 Sistema de Sugerencias

El sistema de sugerencias encuentra reportes relacionados basándose en:

1. **Categoría (40 puntos):** Misma categoría
2. **Color (20 puntos):** Color coincidente
3. **Palabras clave (hasta 30 puntos):** 5 puntos por palabra en común
4. **Fechas (10 puntos):** Diferencia menor a 7 días
5. **Lugar (10 puntos):** Palabras en común en la ubicación

**Score mínimo:** 20 puntos  
**Máximo de sugerencias:** 10  
**Tipo opuesto:** Un objeto perdido solo sugiere objetos encontrados y viceversa

---

## 📝 Notas de Implementación

### Paginación
- Por defecto: página 1, 20 resultados
- Máximo: 100 resultados por página
- Ordenamiento: Más reciente primero

### Búsqueda de texto
- Busca en: título, descripción y color
- Case-insensitive
- Búsqueda parcial (LIKE)

### Filtros de fecha
- Formato: YYYY-MM-DD
- `fecha_desde`: Mayor o igual
- `fecha_hasta`: Menor o igual

### Protección de datos
- Los correos electrónicos se devuelven solo con la información del reporte
- Las evidencias privadas (`evidencia_privada`) no son públicamente accesibles
- Futuras versiones usarán pre-signed URLs de R2 para acceso controlado

---

**Última actualización:** 8 de diciembre de 2026  
**Autor:** Fritz Flores  
**Repositorio:** D:\Proyecto_Integrador
