import type { DomainPractice } from "./types";

// S3: Data Manipulation.
export const S3: DomainPractice = {
"Funciones de ventana, joins y agregaciones": {
g:[
{k:"table",t:"RANK con empate frente a ROW_NUMBER con desempate",cols:["order_id","updated_at","ingest_seq","RANK (solo updated_at)","ROW_NUMBER (updated_at, ingest_seq)"],rows:[["7","10:00","1","1","2"],["7","10:00","2","1","1"],["8","09:00","1","1","1"]],hl:[0,1],note:"Con RANK = 1 el pedido 7 sale dos veces. Con ROW_NUMBER y desempate por ingest_seq DESC solo pasa una fila por pedido."},
{k:"table",t:"LAG para detectar cambios de plan (PARTITION BY customer_id ORDER BY change_ts)",cols:["change_ts","plan","LAG(plan)","¿cambio?"],rows:[["1","basic","NULL","sí (primera fila)"],["2","basic","basic","no"],["3","pro","basic","sí"],["4","pro","pro","no"],["5","basic","pro","sí"]],hl:[0,2,4],note:"La comparación plan <> LAG(plan) da NULL en la primera fila. Usa NOT (plan <=> prev) o añade OR prev IS NULL."},
{k:"flow",t:"Dónde actúa QUALIFY",n:[["FROM / WHERE","filtra filas"],["Función de ventana","se calcula sobre el resultado"],["QUALIFY","filtra por el valor de la ventana"],["SELECT","resultado"]],note:"Es lo que permite deduplicar en una sola consulta, sin subconsulta. La ventana debe aparecer en SELECT o en QUALIFY, y QUALIFY no admite agregados."}],
q:["Funciones de ventana para deduplicación: ROW_NUMBER vs. RANK/DENSE_RANK.","Window functions analíticas: LAG/LEAD para detección de cambios."],
r:[
{q:"Deduplicas pedidos con RANK y siguen apareciendo repetidos. ¿Qué ocurre y cómo se arregla?",
code:`SELECT * FROM silver.orders
QUALIFY RANK() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1;`,
o:[["Los empates en updated_at reciben el mismo rank: usar ROW_NUMBER con un desempate determinista","Correcta. ROW_NUMBER garantiza una única fila por partición; el desempate hace estable cuál se queda."],
["Cambiar RANK por DENSE_RANK","DENSE_RANK también da el mismo valor a los empates."],
["Añadir DISTINCT al SELECT","Solo elimina filas idénticas en todas las columnas, y las versiones empatadas difieren en otras."],
["Particionar por updated_at","Agruparía por instante y no por pedido."]]},
{q:"Intentas filtrar la última versión de cada pedido así. ¿Qué pasa?",
code:`SELECT *
FROM silver.orders
WHERE ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1;`,
o:[["Error: las funciones de ventana no se permiten en WHERE; hay que usar QUALIFY o una subconsulta","Correcta. QUALIFY existe justo para filtrar por el resultado de una ventana."],
["Funciona igual que con QUALIFY","WHERE se evalúa antes de calcular las ventanas."],
["Devuelve todas las filas","No llega a ejecutarse: es un error de análisis."],
["Funciona pero solo en Photon","No depende de Photon."]]},
{q:"Quieres todas las filas donde el plan cambia respecto al anterior del mismo cliente, incluida la primera. ¿Qué condición es la correcta?",
code:`SELECT * FROM (
  SELECT *, LAG(plan) OVER (PARTITION BY customer_id ORDER BY change_ts) AS prev
  FROM subs)
WHERE ______;`,
o:[["NOT (plan <=> prev)","Correcta. <=> trata NULL como un valor comparable, así la primera fila (prev NULL) se conserva."],
["plan <> prev","Para la primera fila da NULL y se descarta."],
["plan = prev","Es la condición inversa: filas sin cambio."],
["prev IS NOT NULL","Solo descarta la primera fila y no compara planes."]]},
{q:"Alguien resuelve el mismo problema con LEAD(plan) y mantiene las filas donde plan = LEAD(plan). ¿Qué obtiene?",
o:[["Filas cuyo plan es igual al siguiente: no son los cambios respecto al anterior","Correcta. LEAD mira hacia delante y la condición es de igualdad."],
["Exactamente los mismos cambios que con LAG","LEAD y LAG miran filas distintas."],
["Un error porque LEAD no admite PARTITION BY","LEAD admite PARTITION BY y ORDER BY como cualquier ventana."],
["Los cambios, pero más rápido","No es el mismo resultado."]]}],
e:{code:`-- Pega en un notebook SQL de Free Edition (una celda por bloque). Datos propios, sin dependencias.
CREATE OR REPLACE TEMP VIEW orders AS
SELECT * FROM VALUES
 (7,'10:00',1,'v1'),(7,'10:00',2,'v2'),(8,'09:00',1,'x') AS t(order_id, updated_at, ingest_seq, payload);

-- 1) PREDICE cuantas filas salen
SELECT * FROM orders
QUALIFY RANK() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1;

-- 2) Con ROW_NUMBER y desempate
SELECT * FROM orders
QUALIFY ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC, ingest_seq DESC) = 1;

-- 3) LAG sobre cambios de plan
CREATE OR REPLACE TEMP VIEW subs AS
SELECT * FROM VALUES (1,1,'basic'),(1,2,'basic'),(1,3,'pro'),(1,4,'pro'),(1,5,'basic') AS t(customer_id, change_ts, plan);
SELECT * FROM (SELECT *, LAG(plan) OVER (PARTITION BY customer_id ORDER BY change_ts) AS prev FROM subs)
WHERE NOT (plan <=> prev);`,
steps:["Usa un notebook SQL (o una celda `%sql`) y ejecuta cada bloque en su propia celda: primero las dos vistas temporales (`CREATE OR REPLACE TEMP VIEW`) y luego cada consulta por separado.",
"Antes del paso 1, predice cuántas filas devuelve (el pedido 7 tiene dos filas empatadas en `updated_at`). Ejecútalo y compara (esperado: 3 filas).",
"Ejecuta el paso 2: ¿qué fila del pedido 7 se queda y por qué? (esperado: 2 filas; la del pedido 7 es la de `ingest_seq` 2, por el desempate DESC).",
"Rómpelo: cambia `NOT (plan <=> prev)` por `plan <> prev` en el paso 3. ¿Qué fila desaparece? (la primera de la partición, con `prev` NULL).",
"Rómpelo otra vez: ejecuta `SELECT * FROM orders WHERE ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1` y lee el error: una función de ventana no puede ir en `WHERE`.",
"Limpia: `DROP VIEW orders` y `DROP VIEW subs` (si no lo haces, desaparecen al terminar la sesión)."]}},

"Tipo VARIANT": {
g:[
{k:"table",t:"Extracción de un VARIANT (payload = parse_json de este JSON)",cols:["Expresión","Resultado"],rows:[["payload","{\"device\":{\"os\":\"ios\"},\"items\":[{\"sku\":\"A1\"},{\"sku\":\"B2\"}],\"amount\":\"12.5abc\"}"],["payload:device.os::string","ios"],["payload:items[0].sku::string","A1"],["payload:items[1].sku::string","B2"],["payload:Device.os::string","NULL (los nombres de campo distinguen mayúsculas)"],["payload:items[9].sku","NULL (índice fuera de rango)"],["try_variant_get(payload, '$.amount', 'decimal(10,2)')","NULL (cast imposible)"],["variant_get(payload, '$.amount', 'decimal(10,2)')","ERROR (cast imposible)"]],hl:[6,7],note:"Los índices empiezan en 0. Un campo o índice que no existe da NULL, no error."},
{k:"compare",t:"Funciones y sus versiones try_",cols:[["Sin try_ (falla)",["parse_json: error con JSON inválido","variant_get: error si el cast es imposible"]],["Con try_ (NULL)",["try_parse_json: NULL con JSON inválido","try_variant_get: NULL si el cast falla"]]]}],
q:["VARIANT: acceso col:ruta, índices de array, cast :: y variant_get.","VARIANT: variant_get vs. try_variant_get, y parse_json vs. try_parse_json."],
r:[
{q:"payload es VARIANT. ¿Qué expresión devuelve el sku del primer elemento de items como STRING?",
o:[["payload:items[0].sku::string","Correcta. Ruta con dos puntos, índices desde 0 y :: para el cast."],
["payload.items[0].sku","El punto es para STRUCT; en VARIANT se usa :."],
["payload:items[1].sku::string","El índice 1 es el segundo elemento."],
["variant_get(payload, 'items.0.sku')","La ruta debe ser JSONPath ($.items[0].sku) y falta el tipo."]]},
{q:"Una consulta usa variant_get para un amount que a veces vale 12.5abc y falla. Negocio quiere NULL en esas filas y que el resto se procese.",
o:[["try_variant_get(payload, '$.amount', 'decimal(10,2)')","Correcta. Devuelve NULL cuando el cast no es posible en lugar de lanzar error."],
["parse_json(payload):amount","payload ya es VARIANT y parse_json espera un STRING."],
["Convertir payload a un STRUCT con esquema fijo","Impone un esquema rígido y el cast inválido seguiría fallando."],
["CAST(payload AS STRING) y regexp_extract","Pierde las ventajas de VARIANT y es frágil."]]},
{q:"Lees un campo escrito con distinta capitalización. ¿Qué devuelve?",
code:`-- el JSON tiene {"Owner": "ana"}
SELECT parse_json('{"Owner":"ana"}'):owner::string AS o;`,
o:[["NULL: los nombres de campo distinguen mayúsculas y minúsculas","Correcta. owner no coincide con Owner y un campo no encontrado da NULL."],
["ana: VARIANT ignora las mayúsculas","Los nombres de campo siempre distinguen mayúsculas."],
["Error: campo no encontrado","Un camino inexistente da NULL, no error."],
["El JSON completo","Solo se devolvería el objeto si se pidiera la raíz."]]},
{q:"Ingestas una columna STRING con JSON que a veces llega roto. Quieres que las filas rotas den NULL en lugar de tumbar la consulta. ¿Qué usas?",
o:[["try_parse_json(col)","Correcta. Devuelve NULL si el texto no es JSON válido."],
["parse_json(col)","Lanza error con JSON inválido."],
["to_json(col)","Convierte a texto JSON; es la dirección contraria."],
["from_json(col, 'STRING')","Es para STRUCT con esquema, no para VARIANT."]]}],
e:{code:`-- Free Edition (serverless): VARIANT disponible en runtimes recientes.
CREATE OR REPLACE TEMP VIEW ev AS
SELECT parse_json(j) AS payload FROM VALUES
 ('{"device":{"os":"ios"},"items":[{"sku":"A1"},{"sku":"B2"}],"amount":"12.5"}'),
 ('{"device":{"os":"android"},"items":[],"amount":"12.5abc"}') AS t(j);

SELECT payload:device.os::string AS os,
       payload:items[0].sku::string AS first_sku,
       try_variant_get(payload, '$.amount', 'decimal(10,2)') AS amount
FROM ev;

-- ROMPELO: cambia try_variant_get por variant_get y ejecuta
-- ROMPELO: parse_json('{ bad }')   frente a   try_parse_json('{ bad }')
-- ROMPELO: payload:Device.os::string`,
steps:["Usa un notebook SQL (o una celda `%sql`): primero la vista temporal y luego cada consulta en su propia celda.",
"Predice cada fila del resultado antes de ejecutar: ¿`first_sku` de la segunda fila (items vacío)? ¿`amount` de la segunda? (esperado: NULL y NULL).",
"Cambia `try_variant_get` por `variant_get` y ejecuta: ¿qué error ves y por qué? (la segunda fila trae `12.5abc`, que no se puede convertir a decimal).",
"Ejecuta `SELECT parse_json('{ bad }')` (error) frente a `SELECT try_parse_json('{ bad }')` (NULL).",
"Ejecuta `SELECT payload:Device.os::string FROM ev` (NULL: distingue mayúsculas) y `SELECT typeof(payload:items[0].sku) FROM ev`: sin `::` el resultado sigue siendo de tipo VARIANT.",
"Limpia: `DROP VIEW ev` (es temporal, desaparece con la sesión)."]}},

"Funciones de IA (ai_query)": {
g:[
{k:"flow",t:"ai_query en un pipeline batch",n:[["Tabla de tickets","silver.tickets"],["ai_query(endpoint, prompt)","una llamada al endpoint por fila"],["Endpoint de model serving","el modelo responde"],["Resultado por fila","response o error"]],note:"Con failOnError por defecto (true), un error de una fila puede abortar toda la consulta."},
{k:"table",t:"Con failOnError => false cada fila trae su propio resultado",cols:["ticket_id","r.response","r.errorMessage"],rows:[["1","billing","NULL"],["2","bug","NULL"],["3","NULL","mensaje de error del endpoint"]],hl:[2],note:"response es NULL cuando el endpoint devuelve un error; errorMessage es NULL cuando la inferencia va bien. Las filas con errorMessage no nulo se envían a una tabla de revisión."},
{k:"compare",t:"Qué función usar",cols:[["ai_query",["General: cualquier endpoint de model serving","Admite responseFormat (solo modelos de chat) y failOnError"]],["Funciones de tarea",["ai_classify, ai_extract, ai_summarize, ai_mask...","Una sola tarea, menos parámetros"]]]}],
q:["Funciones de IA: ai_query en pipelines, failOnError y manejo de errores."],
r:[
{q:"Clasificas 5 millones de tickets con ai_query y unos pocos tickets malformados tumban toda la consulta. Quieres terminar el lote y revisar los fallos después. ¿Qué haces?",
code:`SELECT ticket_id,
       ai_query('my-endpoint', CONCAT('Classify: ', body)) AS r
FROM silver.tickets;`,
o:[["Añadir failOnError => false y enviar a revisión las filas con errorMessage no nulo","Correcta. Devuelve un STRUCT con response y errorMessage por fila en lugar de abortar."],
["Envolver la consulta en un Job con 10 reintentos","Los registros malformados fallan igual en cada reintento."],
["Reducir el tamaño del SQL warehouse","No evita errores de datos."],
["Reescribirlo como un bucle Python llamando al REST fila a fila","Pierdes la paralelización de la inferencia batch."]]},
{q:"Con failOnError => false, ¿cómo identificas las filas que fallaron?",
code:`SELECT ticket_id, r.response, r.errorMessage
FROM (SELECT ticket_id,
        ai_query('my-endpoint', body, failOnError => false) AS r
      FROM silver.tickets);`,
o:[["errorMessage no es NULL (y response sí lo es)","Correcta. errorMessage es NULL cuando la inferencia va bien."],
["response no es NULL","Esas son las filas correctas."],
["El STRUCT completo es NULL","Siempre hay STRUCT; lo que cambia son sus campos."],
["No se pueden identificar: los errores se ignoran","Justo para eso se devuelve errorMessage."]]},
{q:"Ejecutas ai_query sobre una tabla en un SQL warehouse clásico (Classic). ¿Qué ocurre?",
o:[["No está disponible: ai_query no funciona en Databricks SQL Classic","Correcta. La documentación lo indica expresamente."],
["Funciona igual, solo más lento","No está disponible en Classic."],
["Funciona solo con responseFormat","responseFormat no cambia la disponibilidad."],
["Funciona si el endpoint es externo","El tipo de endpoint no cambia la restricción."]]},
{q:"Usas failOnError => false y aun así toda la consulta falla en una fila. ¿Qué dice la documentación?",
o:[["failOnError cubre los errores del endpoint por fila, pero si la inferencia falla por otros errores falla toda la consulta","Correcta. No es una red de seguridad universal."],
["Es un bug: failOnError => false nunca puede fallar","La documentación indica la excepción."],
["Hay que poner failOnError => true","Eso aborta ante más errores, no menos."],
["Hay que subir el timeout del warehouse","No es un problema de timeout."]]}]},

"Expectativas de calidad (warn, drop, fail, cuarentena)": {
g:[
{k:"table",t:"Qué pasa con una fila que incumple, según la acción",cols:["Acción","SQL","La fila inválida","El resto"],rows:[["warn","EXPECT (cond)","Entra en el destino; se registran métricas","Entra"],["drop","EXPECT (cond) ON VIOLATION DROP ROW","No llega al destino y no se guarda en ningún sitio","Entra"],["fail","EXPECT (cond) ON VIOLATION FAIL UPDATE","La actualización se detiene y se revierte","No se escribe"]],hl:[1],note:"Para conservar las filas descartadas hace falta el patrón de cuarentena."},
{k:"flow",t:"Patrón de cuarentena",n:[["bronze","STREAM(...)"],["Dataset con flag","is_quarantined = NOT(reglas)"],["silver","WHERE is_quarantined = false"],["cuarentena","WHERE is_quarantined = true"]],note:"expect_or_drop descarta las filas sin guardarlas en ningún sitio. Para conservarlas hace falta este patrón. El event log solo guarda métricas agregadas."},
{k:"compare",t:"Qué se conserva",cols:[["warn (EXPECT)",["Filas inválidas entran","Se registran métricas"]],["DROP ROW",["Filas inválidas no llegan al destino","Se registra el recuento de descartes","Las filas no se guardan"]],["FAIL UPDATE",["La actualización se detiene y se revierte","Hay que corregir el código antes de relanzar","No se registran métricas"]]]}],
q:["Expectativas en Lakeflow Pipelines: warn, DROP ROW y FAIL UPDATE.","Expectativas de calidad: patrón de cuarentena."],
r:[
{q:"Necesitas: filas sin email se conservan pero se reportan; payment_id NULL se descarta; importe negativo detiene la actualización. ¿Qué definición es correcta?",
o:[["has_email EXPECT (...), valid_id EXPECT (...) ON VIOLATION DROP ROW, non_negative EXPECT (...) ON VIOLATION FAIL UPDATE","Correcta. Sin acción es warn, DROP ROW descarta y FAIL UPDATE detiene la actualización."],
["Las tres con ON VIOLATION DROP ROW","Descartaría las filas sin email y no pararía con importes negativos."],
["FAIL UPDATE para email y EXPECT simple para las otras","Invierte la semántica."],
["Un CHECK de Delta por cada regla","Rechaza la escritura entera y no da warn/drop ni métricas de calidad."]]},
{q:"Quieres que los registros inválidos no lleguen a silver pero se guarden para revisarlos. Usas @dp.expect_or_drop. ¿Dónde están las filas descartadas?",
o:[["En ningún sitio: drop no las guarda; hay que aplicar el patrón de cuarentena","Correcta. Los descartes solo dejan un recuento en las métricas."],
["En una tabla de cuarentena que se crea sola","No existe tal tabla automática."],
["En el event log, para reprocesarlas","El event log guarda métricas agregadas, no las filas."],
["En el checkpoint del stream","El checkpoint no guarda filas descartadas."]]},
{q:"Una expectativa ON VIOLATION FAIL UPDATE salta en una streaming table. ¿Qué ocurre y qué tienes que hacer?",
o:[["La actualización se detiene y la transacción se revierte; hay que corregir el problema antes de relanzar","Correcta. Es el comportamiento documentado de FAIL UPDATE."],
["Solo se descarta la fila y la actualización continúa","Eso es DROP ROW."],
["La fila se marca como cuarentena","FAIL no conserva filas ni crea cuarentena."],
["El pipeline reintenta sin cambios hasta que pasa","Los datos siguen violando la regla."]]},
{q:"Calculas is_quarantined = NOT (payment_id IS NOT NULL AND amount >= 0). Llega una fila con payment_id = 5 y amount NULL. ¿En qué tabla acaba?",
code:`silver:      SELECT * FROM STREAM(flagged) WHERE is_quarantined = false
cuarentena:  SELECT * FROM STREAM(flagged) WHERE is_quarantined = true`,
o:[["En ninguna: is_quarantined es NULL por la lógica de tres valores y ambos filtros descartan NULL","Correcta. TRUE AND NULL da NULL y NOT NULL sigue siendo NULL. Hay que tratar los NULL, por ejemplo con COALESCE(amount >= 0, false)."],
["En cuarentena, porque amount es NULL","El flag es NULL, no true."],
["En silver, porque payment_id es válido","El flag es NULL, no false."],
["En las dos","Un filtro con = NULL nunca deja pasar la fila."]]}],
e:{code:`-- 1) NOTEBOOK SQL (Free Edition): origen
CREATE OR REPLACE TABLE workspace.default.pagos_raw AS
SELECT * FROM VALUES
 (1,'a@x',10.0),(2,NULL,5.0),(NULL,'b@x',7.0),(4,'c@x',-3.0) AS t(payment_id, email, amount);

-- 2) FICHERO SQL de un pipeline (destino workspace.default). Free Edition: un pipeline activo por tipo.
CREATE OR REFRESH STREAMING TABLE pagos_silver (
  CONSTRAINT has_email    EXPECT (email IS NOT NULL),
  CONSTRAINT valid_id     EXPECT (payment_id IS NOT NULL) ON VIOLATION DROP ROW
) AS SELECT * FROM STREAM(workspace.default.pagos_raw);

CREATE OR REFRESH PRIVATE STREAMING TABLE pagos_flag AS
SELECT *, NOT (payment_id IS NOT NULL AND amount >= 0) AS is_quarantined
FROM STREAM(workspace.default.pagos_raw);

CREATE OR REFRESH STREAMING TABLE pagos_ok AS
SELECT * FROM STREAM(pagos_flag) WHERE is_quarantined = false;
CREATE OR REFRESH STREAMING TABLE pagos_quarantine AS
SELECT * FROM STREAM(pagos_flag) WHERE is_quarantined = true;`,
steps:["Ejecuta el bloque 1 en un notebook SQL. Free Edition permite un pipeline activo por tipo: si ya tienes uno de otro experimento, bórralo. Crea el pipeline (Jobs & Pipelines > Create > ETL pipeline) con catálogo por defecto `workspace`, esquema por defecto `default` y un fichero SQL con el bloque 2.",
"Predice cuántas filas tendrán `pagos_silver`, `pagos_ok` y `pagos_quarantine` (esperado: 3, 2 y 2), pulsa Run pipeline y comprueba con `SELECT * FROM workspace.default.<tabla>`.",
"En el panel inferior del pipeline abre la pestaña Tables y pulsa View data quality en la columna Expectations de `pagos_silver`: comprueba cuántas filas incumplen `has_email` (se conservan) y `valid_id` (se descartan). Busca la fila con `payment_id` NULL en `pagos_quarantine`.",
"Rómpelo 1: en el notebook ejecuta `INSERT INTO workspace.default.pagos_raw VALUES (6,'e@x',NULL)` y relanza el pipeline. Esa fila (con `amount` NULL) aparece en `pagos_silver` pero no en `pagos_ok` ni en `pagos_quarantine`: el flag es NULL y ambos filtros la descartan.",
"Rómpelo 2: añade `CONSTRAINT non_negative EXPECT (amount >= 0) ON VIOLATION FAIL UPDATE` a `pagos_silver`, inserta `INSERT INTO workspace.default.pagos_raw VALUES (5,'d@x',-9.0)` y relanza. La actualización se detiene y se revierte: `pagos_silver` queda como estaba. (La fila ya procesada `4, -3.0` no vuelve a evaluarse porque una streaming table lee cada registro una sola vez.) Las demás tablas del update sí avanzan: `pagos_quarantine` recibe la fila `5, -9.0`.",
"Limpia: elimina el pipeline (Delete: sus tablas se borran con él) y ejecuta `DROP TABLE workspace.default.pagos_raw`."]}},
};
