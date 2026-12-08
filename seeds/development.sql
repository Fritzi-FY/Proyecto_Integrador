-- =====================================================================
-- FindIt AI - Seed de desarrollo
-- Idempotente: usa INSERT OR IGNORE para no duplicar registros.
-- password_hash: valor ficticio con formato bcrypt válido (60 chars).
--   En producción se genera con bcrypt/argon2 en la capa de aplicación.
-- imagen_key: claves ficticias con prefijo reportes/ que apuntarían a R2.
-- NO se insertan coincidencias: las genera el pipeline de Workers AI.
-- =====================================================================

-- Usuarios ficticios
INSERT OR IGNORE INTO usuarios (id, nombre, correo, password_hash, rol)
VALUES
  (1, 'Ana Torres',   'ana.torres@example.com',
   '$2b$12$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'USUARIO'),
  (2, 'Luis Quispe',  'luis.quispe@example.com',
   '$2b$12$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', 'USUARIO'),
  (3, 'Admin FindIt', 'admin@findit-ai.example.com',
   '$2b$12$CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC', 'ADMIN');

-- Categorias (7)
INSERT OR IGNORE INTO categorias (id, nombre, descripcion, icono)
VALUES
  (1, 'Electrónica',    'Teléfonos, laptops, auriculares, cargadores y similares', '📱'),
  (2, 'Documentos',     'DNI, pasaportes, carnets universitarios, libretas, etc.',  '📄'),
  (3, 'Ropa y calzado', 'Prendas, zapatos, gorros, bolsos y mochilas',              '👕'),
  (4, 'Llaves',         'Llaveros, llaves de casa, candados y controles',           '🔑'),
  (5, 'Mascotas',       'Animales domésticos perdidos o encontrados',               '🐾'),
  (6, 'Joyas y accesorios', 'Anillos, collares, relojes, pulseras, lentes',        '💍'),
  (7, 'Otros',          'Objetos que no encajan en las categorías anteriores',      '📦');

-- Reportes (12): 6 PERDIDO, 6 ENCONTRADO
-- Los image_key ficticios apuntan a rutas de R2 (bucket: reportes/).
INSERT OR IGNORE INTO reportes
  (id, usuario_id, categoria_id, tipo, titulo, descripcion,
   color, lugar, fecha_objeto, imagen_key, estado, estado_ia)
VALUES
  -- PERDIDOS
  (1,  1, 1, 'PERDIDO',
   'iPhone 14 negro',
   'Teléfono iPhone 14 de color negro con funda transparente. Tiene una calcomanía de luna en la parte trasera.',
   'Negro', 'Pabellón A - UNSCH, Ayacucho', '2026-11-20',
   'reportes/u1/iphone14-negro.jpg', 'ACTIVO', 'PENDIENTE'),

  (2,  1, 2, 'PERDIDO',
   'DNI a nombre de Ana Torres',
   'Documento Nacional de Identidad con foto. Fondo azul. Expedido en Ayacucho.',
   NULL, 'Comedor universitario, UNSCH', '2026-11-22',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (3,  2, 4, 'PERDIDO',
   'Llavero con tres llaves y dije de pelota',
   'Llavero metálico con 3 llaves plateadas y un dije pequeño de pelota de fútbol de color rojo.',
   'Plateado/Rojo', 'Biblioteca central, UNSCH', '2026-11-25',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (4,  2, 3, 'PERDIDO',
   'Mochila negra con laptop adentro',
   'Mochila marca Samsonite color negro. Contiene laptop HP plateada y cuadernos de ingeniería.',
   'Negro', 'Auditorio principal, UNSCH', '2026-11-28',
   'reportes/u2/mochila-samsonite.jpg', 'ACTIVO', 'PENDIENTE'),

  (5,  1, 6, 'PERDIDO',
   'Reloj Casio plateado',
   'Reloj Casio modelo MW-240 color plateado con correa metálica. Tiene una pequeña rasguño en el cristal.',
   'Plateado', 'Cafetería central, UNSCH', '2026-12-01',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (6,  2, 1, 'PERDIDO',
   'Auriculares JBL azules',
   'Auriculares inalámbricos JBL Tune 510BT color azul. Sin estuche.',
   'Azul', 'Sala de cómputo 2, UNSCH', '2026-12-03',
   'reportes/u2/auriculares-jbl.jpg', 'ACTIVO', 'PENDIENTE'),

  -- ENCONTRADOS
  (7,  2, 1, 'ENCONTRADO',
   'Teléfono smartphone negro encontrado',
   'Encontré un smartphone color negro sin funda en uno de los asientos del pabellón A. Pantalla bloqueada.',
   'Negro', 'Pabellón A - UNSCH, Ayacucho', '2026-11-20',
   'reportes/u2/smartphone-negro.jpg', 'ACTIVO', 'PENDIENTE'),

  (8,  3, 2, 'ENCONTRADO',
   'DNI encontrado en el comedor',
   'Encontré un DNI de mujer en el suelo del comedor universitario cerca de las mesas del fondo.',
   NULL, 'Comedor universitario, UNSCH', '2026-11-23',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (9,  1, 4, 'ENCONTRADO',
   'Llavero con llaves plateadas',
   'Llavero con 3 llaves plateadas y algo colgante de color rojo. Lo encontré en las gradas de la biblioteca.',
   'Plateado', 'Biblioteca central, UNSCH', '2026-11-26',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (10, 3, 3, 'ENCONTRADO',
   'Mochila negra encontrada en el auditorio',
   'Mochila negra olvidada en una silla del auditorio. Tiene varios compartimentos. No se abrió.',
   'Negro', 'Auditorio principal, UNSCH', '2026-11-29',
   'reportes/u3/mochila-negra.jpg', 'ACTIVO', 'PENDIENTE'),

  (11, 2, 6, 'ENCONTRADO',
   'Reloj metálico plateado encontrado',
   'Reloj de pulsera plateado encontrado en la cafetería sobre una de las mesas. Marca no visible.',
   'Plateado', 'Cafetería central, UNSCH', '2026-12-02',
   NULL, 'ACTIVO', 'PENDIENTE'),

  (12, 1, 1, 'ENCONTRADO',
   'Auriculares inalámbricos azules',
   'Auriculares inalámbricos de color azul encontrados en la sala de cómputo. Parecen JBL.',
   'Azul', 'Sala de cómputo 2, UNSCH', '2026-12-04',
   'reportes/u1/auriculares-azules.jpg', 'ACTIVO', 'PENDIENTE');
