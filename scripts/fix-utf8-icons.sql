-- Corrección de iconos UTF-8 usando char() de SQLite
-- Para evitar problemas de encoding en PowerShell

-- Iconos de categorías (char codes Unicode):
-- 📱 = char(128241)
-- 📄 = char(128196)
-- 👕 = char(128085)
-- 🔑 = char(128273)
-- 🐾 = char(128062)
-- 💍 = char(128141)
-- 📦 = char(128230)

UPDATE categorias SET icono = char(128241) WHERE id = 1;
UPDATE categorias SET icono = char(128196) WHERE id = 2;
UPDATE categorias SET icono = char(128085) WHERE id = 3;
UPDATE categorias SET icono = char(128273) WHERE id = 4;
UPDATE categorias SET icono = char(128062) WHERE id = 5;
UPDATE categorias SET icono = char(128141) WHERE id = 6;
UPDATE categorias SET icono = char(128230) WHERE id = 7;

-- Verificación de descripciones (ya corregidas parcialmente)
UPDATE categorias SET descripcion = 'Telefonos, laptops, auriculares, cargadores y similares' WHERE id = 1 AND descripcion LIKE '%Telefon%';
UPDATE categorias SET descripcion = 'Animales domesticos perdidos o encontrados' WHERE id = 5 AND descripcion LIKE '%domestic%';
UPDATE categorias SET descripcion = 'Objetos que no encajan en las categorias anteriores' WHERE id = 7 AND descripcion LIKE '%categor%';
