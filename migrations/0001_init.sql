-- =====================================================================
-- FindIt AI - Migración 0001: esquema inicial
-- Motor: SQLite (Cloudflare D1)
-- Fechas: texto ISO 8601 UTC  YYYY-MM-DDTHH:MM:SS.sssZ
-- Imágenes: nunca se almacenan en D1; imagen_key referencia objetos R2.
-- Nota D1: triggers no están soportados; la lógica de validación de
--   tipos en coincidencias se implementa en la capa de aplicación.
-- =====================================================================

-- usuarios
-- password_hash: bcrypt/argon2 generado en la capa de aplicación.
-- Nunca se almacenan contraseñas en texto plano.
CREATE TABLE IF NOT EXISTS usuarios (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre         TEXT    NOT NULL
                           CHECK(length(trim(nombre)) BETWEEN 2 AND 120),
    correo         TEXT    NOT NULL
                           CHECK(correo = lower(correo) AND instr(correo,'@') > 1),
    password_hash  TEXT    NOT NULL
                           CHECK(length(password_hash) >= 20),
    rol            TEXT    NOT NULL DEFAULT 'USUARIO'
                           CHECK(rol IN ('USUARIO','ADMIN')),
    fecha_creacion TEXT    NOT NULL
                           DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    UNIQUE(correo)
);

-- categorias
CREATE TABLE IF NOT EXISTS categorias (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre      TEXT    NOT NULL
                        CHECK(length(trim(nombre)) BETWEEN 2 AND 60),
    descripcion TEXT    CHECK(descripcion IS NULL OR length(descripcion) <= 500),
    icono       TEXT    NOT NULL DEFAULT '📦'
                        CHECK(length(icono) BETWEEN 1 AND 16),
    UNIQUE(nombre)
);

-- reportes
-- imagen_key: clave de objeto R2 con prefijo reportes/ (bucket de reportes).
-- estado_ia: consumido por Workers AI + Vectorize vía Queues.
CREATE TABLE IF NOT EXISTS reportes (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_id          INTEGER NOT NULL
                                REFERENCES usuarios(id)
                                ON DELETE CASCADE ON UPDATE CASCADE,
    categoria_id        INTEGER NOT NULL
                                REFERENCES categorias(id)
                                ON DELETE RESTRICT ON UPDATE CASCADE,
    tipo                TEXT    NOT NULL
                                CHECK(tipo IN ('PERDIDO','ENCONTRADO')),
    titulo              TEXT    NOT NULL
                                CHECK(length(trim(titulo)) BETWEEN 3 AND 140),
    descripcion         TEXT    NOT NULL
                                CHECK(length(trim(descripcion)) BETWEEN 3 AND 2000),
    color               TEXT    CHECK(color IS NULL OR length(trim(color)) BETWEEN 2 AND 30),
    lugar               TEXT    NOT NULL
                                CHECK(length(trim(lugar)) BETWEEN 3 AND 200),
    fecha_objeto        TEXT    NOT NULL
                                CHECK(fecha_objeto GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    imagen_key          TEXT    CHECK(imagen_key IS NULL
                                  OR (imagen_key LIKE 'reportes/%'
                                      AND length(imagen_key) <= 512)),
    estado              TEXT    NOT NULL DEFAULT 'ACTIVO'
                                CHECK(estado IN ('ACTIVO','EN_REVISION','RESUELTO','ARCHIVADO')),
    estado_ia           TEXT    NOT NULL DEFAULT 'PENDIENTE'
                                CHECK(estado_ia IN ('PENDIENTE','PROCESADO','ERROR')),
    fecha_creacion      TEXT    NOT NULL
                                DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    fecha_actualizacion TEXT    NOT NULL
                                DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- coincidencias
-- Restricción de tipos (PERDIDO/ENCONTRADO) aplicada en la capa de aplicación.
-- Similitud coseno producida por el pipeline de Workers AI + Vectorize.
CREATE TABLE IF NOT EXISTS coincidencias (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    reporte_perdido_id     INTEGER NOT NULL
                                   REFERENCES reportes(id)
                                   ON DELETE CASCADE ON UPDATE CASCADE,
    reporte_encontrado_id  INTEGER NOT NULL
                                   REFERENCES reportes(id)
                                   ON DELETE CASCADE ON UPDATE CASCADE,
    similitud_coseno       REAL    NOT NULL
                                   CHECK(similitud_coseno >= 0.0
                                     AND similitud_coseno <= 1.0),
    estado                 TEXT    NOT NULL DEFAULT 'PENDIENTE'
                                   CHECK(estado IN ('PENDIENTE','CONFIRMADA','DESCARTADA')),
    fecha_creacion         TEXT    NOT NULL
                                   DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    CHECK(reporte_perdido_id <> reporte_encontrado_id),
    UNIQUE(reporte_perdido_id, reporte_encontrado_id)
);

-- reclamos
-- evidencia_privada: clave de objeto R2 con prefijo privado/
-- (bucket privado, sin acceso público). No se almacena la evidencia en D1.
-- Un usuario solo puede presentar un reclamo por reporte.
CREATE TABLE IF NOT EXISTS reclamos (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    reporte_id        INTEGER NOT NULL
                              REFERENCES reportes(id)
                              ON DELETE CASCADE ON UPDATE CASCADE,
    usuario_id        INTEGER NOT NULL
                              REFERENCES usuarios(id)
                              ON DELETE CASCADE ON UPDATE CASCADE,
    evidencia_privada TEXT    CHECK(evidencia_privada IS NULL
                                OR (evidencia_privada LIKE 'privado/%'
                                    AND length(evidencia_privada) <= 512)),
    estado            TEXT    NOT NULL DEFAULT 'PENDIENTE'
                              CHECK(estado IN ('PENDIENTE','EN_REVISION','APROBADO','RECHAZADO')),
    fecha_creacion    TEXT    NOT NULL
                              DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    UNIQUE(reporte_id, usuario_id)
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_reportes_usuario
    ON reportes(usuario_id);

CREATE INDEX IF NOT EXISTS idx_reportes_categoria
    ON reportes(categoria_id);

CREATE INDEX IF NOT EXISTS idx_reportes_tipo_estado
    ON reportes(tipo, estado, fecha_objeto);

CREATE INDEX IF NOT EXISTS idx_reportes_fecha_objeto
    ON reportes(fecha_objeto);

CREATE INDEX IF NOT EXISTS idx_reportes_estado_ia
    ON reportes(estado_ia);

CREATE INDEX IF NOT EXISTS idx_coincidencias_perdido
    ON coincidencias(reporte_perdido_id);

CREATE INDEX IF NOT EXISTS idx_coincidencias_encontrado
    ON coincidencias(reporte_encontrado_id);

CREATE INDEX IF NOT EXISTS idx_reclamos_reporte
    ON reclamos(reporte_id, estado);

CREATE INDEX IF NOT EXISTS idx_reclamos_usuario
    ON reclamos(usuario_id, estado);
