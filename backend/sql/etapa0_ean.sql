-- Etapa 0 del plan "escanear y decidir dónde comprar": limpieza de EAN.
-- Correr en el SQL Editor de Supabase. Primero el SELECT de control, después
-- el bloque BEGIN ... COMMIT.

-- 0) Control: cómo están hoy (esperado: 3 filas con 7790895000997 y 3 con 12 dígitos)
SELECT id_prod, nombre_prod, comercio_prod, ean_prod, length(ean_prod) AS largo
FROM producto
WHERE ean_prod = '7790895000997' OR length(ean_prod) = 12
ORDER BY ean_prod;

BEGIN;

-- 1) 7790895000997 es Coca-Cola 2,25 L (confirmado en Open Food Facts).
--    Queda solo en "Gaseosa Coca Cola 2,25 Litros" (Carnicería "Los Amigos").
--    Se saca de "Aceite de Girasol" (Autoservicio Real) y de "Conexion" (El Jerci).
UPDATE producto SET ean_prod = NULL
WHERE ean_prod = '7790895000997'
  AND id_prod IN ('efba6dee-804f-4115-aa83-64071bce1f7c',   -- Aceite de Girasol
                  '836b44cc-0eca-4ddb-8651-96f15927c76b');  -- Conexion

-- 2) UPC-A guardados con 12 dígitos -> EAN-13 con un 0 adelante
--    (forma en que los lee el escáner). Los dos tienen dígito verificador válido.
UPDATE producto SET ean_prod = '0' || ean_prod
WHERE length(ean_prod) = 12
  AND id_prod IN ('2f402962-cb35-4922-90d5-1baa633567d3',   -- Maquina de Afeitar Bic Comfort 2 (070330709485)
                  '3c9b4bdf-8eef-4328-83f3-d538921344c0');  -- Papas Fritas (788070700647)

-- 3) "Pan de Miga" (779872800033) NO se toca: tiene 12 dígitos y el dígito
--    verificador no da, ni como UPC-A ni con un 0 adelante. Parece un EAN-13
--    al que le falta un dígito: hay que volver a escanearlo en el comercio.

COMMIT;

-- 4) Verificación (esperado: 1 fila con 7790895000997 y 1 sola con 12 dígitos, Pan de Miga)
SELECT id_prod, nombre_prod, comercio_prod, ean_prod
FROM producto
WHERE ean_prod IN ('7790895000997', '0070330709485', '0788070700647') OR length(ean_prod) = 12;

-- 5) Después de unos días: códigos escaneados que no tiene ningún comercio
-- SELECT search_term AS ean, count(*) AS veces, max(created_at) AS ultimo
-- FROM search_history
-- WHERE search_type = 'ean' AND results_count = 0
-- GROUP BY search_term ORDER BY veces DESC;
