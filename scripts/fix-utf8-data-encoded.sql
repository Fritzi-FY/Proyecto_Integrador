-- =====================================================================
-- FindIt AI - Corrección UTF-8 de registros ficticios
-- Este script corrige SOLO los registros de demostración dañados
-- sin eliminar ni reinicializar la base de datos.
-- =====================================================================

-- Corregir categorías
UPDATE categorias SET nombre = 'Electrónica', descripcion = 'Teléfonos, laptops, auriculares, cargadores y similares' WHERE id = 1;
UPDATE categorias SET descripcion = 'Animales domésticos perdidos o encontrados' WHERE id = 5;
UPDATE categorias SET descripcion = 'Objetos que no encajan en las categorías anteriores' WHERE id = 7;

-- Corregir reportes PERDIDOS (1-6)
UPDATE reportes SET 
    descripcion = 'Teléfono iPhone 14 de color negro con funda transparente. Tiene una calcomanía de luna en la parte trasera.',
    lugar = 'Pabellón A - UNSCH, Ayacucho'
WHERE id = 1;

UPDATE reportes SET 
    descripcion = 'Llavero metálico con 3 llaves plateadas y un dije pequeño de pelota de fútbol de color rojo.'
WHERE id = 3;

UPDATE reportes SET 
    descripcion = 'Mochila marca Samsonite color negro. Contiene laptop HP plateada y cuadernos de ingeniería.'
WHERE id = 4;

UPDATE reportes SET 
    descripcion = 'Reloj Casio modelo MW-240 color plateado con correa metálica. Tiene una pequeña rasguño en el cristal.',
    lugar = 'Cafetería central, UNSCH'
WHERE id = 5;

UPDATE reportes SET 
    titulo = 'Auriculares JBL azules',
    descripcion = 'Auriculares inalámbricos JBL Tune 510BT color azul. Sin estuche.',
    lugar = 'Sala de cómputo 2, UNSCH'
WHERE id = 6;

-- Corregir reportes ENCONTRADOS (7-12)
UPDATE reportes SET 
    titulo = 'Teléfono smartphone negro encontrado',
    descripcion = 'Encontré un smartphone color negro sin funda en uno de los asientos del pabellón A. Pantalla bloqueada.',
    lugar = 'Pabellón A - UNSCH, Ayacucho'
WHERE id = 7;

UPDATE reportes SET 
    descripcion = 'Encontré un DNI de mujer en el suelo del comedor universitario cerca de las mesas del fondo.'
WHERE id = 8;

UPDATE reportes SET 
    descripcion = 'Llavero con 3 llaves plateadas y algo colgante de color rojo. Lo encontré en las gradas de la biblioteca.'
WHERE id = 9;

UPDATE reportes SET 
    descripcion = 'Mochila negra olvidada en una silla del auditorio. Tiene varios compartimentos. No se abrió.'
WHERE id = 10;

UPDATE reportes SET 
    titulo = 'Reloj metálico plateado encontrado',
    descripcion = 'Reloj de pulsera plateado encontrado en la cafetería sobre una de las mesas. Marca no visible.',
    lugar = 'Cafetería central, UNSCH'
WHERE id = 11;

UPDATE reportes SET 
    titulo = 'Auriculares inalámbricos azules',
    descripcion = 'Auriculares inalámbricos de color azul encontrados en la sala de cómputo. Parecen JBL.',
    lugar = 'Sala de cómputo 2, UNSCH'
WHERE id = 12;
