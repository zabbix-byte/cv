import type { DomainPractice } from "./types";

// S9: Data Modeling.
export const S9: DomainPractice = {
"Diseño físico Delta / Iceberg y compactación": {
g:[
{k:"compare",t:"Particionado vs. Liquid Clustering",cols:[["Partitioning",["Una carpeta por valor de la columna","Solo columnas de baja cardinalidad","Una mala clave crea miles de ficheros pequeños","Cambiar de clave exige reescribir la tabla"]],["Liquid Clustering",["`CLUSTER BY (a, b)`, hasta 4 claves","Sirve para columnas de alta cardinalidad","Cambias las claves sin reescribir lo ya escrito","No es compatible con partitioning ni `ZORDER`"]]]},
{k:"table",t:"fact_sales de 300 TB: qué diseño encaja con el patrón de acceso",cols:["diseño","filtra por date_key","join por store_key","ficheros"],rows:[["partition by store_key","no ayuda","ayuda","muchos pequeños"],["partition by date_key + store_key","ayuda","ayuda","explosión de particiones"],["CLUSTER BY (date_key, store_key)","ayuda","ayuda","equilibrados"],["CLUSTER BY (sale_id)","no ayuda","no ayuda","equilibrados, sin skipping útil"]],hl:[2]},
{k:"flow",t:"Streaming que escribe cada 30 s: cómo evitar ficheros de 2 MB",n:[["Micro-batch","muchos ficheros diminutos"],["Optimized writes","menos ficheros por escritura"],["Auto compaction / Predictive Optimization","compacta después"],["Consultas","ficheros de tamaño sano"]],note:"Con tablas gestionadas de UC, Predictive Optimization quita el trabajo manual."}],
q:["Diseño físico Delta: compactación y tamaño equilibrado de ficheros.","Modelado físico: alinear clustering con patrones de filtro y join."],
r:[
{q:"Una tabla de eventos se particiona por `event_ts` (timestamp con segundos). Cada partición contiene unos pocos KB. ¿Qué consecuencia tiene y qué arregla el diseño?",
o:[["Miles de ficheros diminutos. Se quita el particionado y se usa Liquid Clustering por `event_ts`","Correcta. El particionado exige baja cardinalidad. Liquid Clustering admite claves de alta cardinalidad."],
["Ninguna: más particiones siempre aceleran las consultas","Demasiadas particiones crean el problema de small files."],
["Se arregla con `ZORDER BY (event_ts)` sobre la tabla particionada","No arregla el exceso de particiones."],
["Se arregla subiendo el número de shuffle partitions","No cambia el diseño físico de la tabla."]]},
{q:"Ya tienes una tabla con `CLUSTER BY (date_key)`. Ejecutas `ALTER TABLE t CLUSTER BY (store_key, date_key)`. ¿Qué ocurre con los ficheros ya escritos?",
o:[["No se reescriben al instante. Los datos nuevos usan las nuevas claves y para reclusterizar los existentes se ejecuta `OPTIMIZE t FULL`","Correcta. Cambiar las claves no obliga a reescribir. OPTIMIZE FULL recluster los datos existentes."],
["Se reescriben todos de inmediato","La documentación dice que no se reescriben hasta forzarlo."],
["Falla: no se pueden cambiar las claves una vez creada la tabla","Sí se pueden cambiar."],
["Se pierde el historial de la tabla","Cambiar claves no borra historial."]]},
{q:"Intentas `CREATE TABLE t (...) PARTITIONED BY (pais) CLUSTER BY (cliente_id)`. ¿Qué dice la documentación?",
o:[["El clustering no es compatible con partitioning ni con ZORDER: hay que elegir una de las dos estrategias","Correcta."],
["Funciona y combina lo mejor de ambos","La documentación dice que no son compatibles."],
["Funciona pero ignora CLUSTER BY","No se describe ese comportamiento."],
["Funciona solo con Iceberg","No es lo que indica la documentación."]]},
{q:"Alguien propone `CLUSTER BY (a, b, c, d, e, f)` para cubrir todos los filtros posibles. ¿Cuál es el límite?",
o:[["Liquid Clustering admite hasta 4 claves. Hay que elegir las de los filtros y joins más frecuentes","Correcta. Más claves no es mejor: se eligen por el patrón de acceso."],
["No hay límite, pero ordena de izquierda a derecha","Hay un máximo de 4."],
["El límite es 1 clave","Se admiten hasta 4."],
["El límite es 32, el mismo que las estadísticas Delta","No es lo que dice la documentación."]]}],
e:{code:`# Notebook Python en Free Edition (serverless). Small files y compactación sobre una tabla con Liquid Clustering.
spark.sql("DROP TABLE IF EXISTS workspace.default.hechos")
spark.sql("CREATE TABLE workspace.default.hechos (date_key INT, store_key INT, importe DOUBLE) CLUSTER BY (date_key)")

# 20 inserciones pequeñas = al menos 20 ficheros pequeños
for i in range(20):
    spark.sql(f"INSERT INTO workspace.default.hechos VALUES ({i % 7 + 1}, {i % 3 + 1}, {i * 10.0})")

def detalle():
    spark.sql("DESCRIBE DETAIL workspace.default.hechos").select("numFiles", "clusteringColumns").show(truncate=False)

detalle()                                                        # mira numFiles y clusteringColumns
spark.sql("OPTIMIZE workspace.default.hechos").show(truncate=False)
detalle()

spark.sql("ALTER TABLE workspace.default.hechos CLUSTER BY (store_key, date_key)")
detalle()
spark.sql("OPTIMIZE workspace.default.hechos FULL").show(truncate=False)

# romper: mezclar partitioning y clustering
spark.sql("CREATE TABLE workspace.default.hechos_mal (a INT, b INT) PARTITIONED BY (a) CLUSTER BY (b)")`,
steps:["Predice `numFiles` antes y después de `OPTIMIZE`: unos 20 antes (cada INSERT crea al menos un fichero) y muy pocos (probablemente 1) después, porque los datos son minúsculos. Cuando falle el último comando, el resto ya se habrá ejecutado.",
"Ejecuta y compara las dos salidas de `detalle()`. Si otro proceso de mantenimiento (por ejemplo Predictive Optimization) compacta antes que tú, el número puede no coincidir: no he verificado cómo se comporta en Free Edition. Mira también el resultado del `OPTIMIZE`: `numFilesAdded` y `numFilesRemoved` en la columna `metrics`.",
"Mira `clusteringColumns` antes y después del `ALTER TABLE ... CLUSTER BY`: cambia de `[date_key]` a `[store_key, date_key]` sin tocar `numFiles`. Después el `OPTIMIZE ... FULL` reagrupa los datos ya escritos; con tan pocos datos no verás cambio de tamaño, solo que el comando acepta `FULL`.",
"Rómpelo: la última sentencia (partitioned + clustered) falla; observa el mensaje de error.",
"Prueba también `spark.sql(\"CREATE TABLE workspace.default.hechos_5 (a INT, b INT, c INT, d INT, e INT) CLUSTER BY (a, b, c, d, e)\")` y observa qué rechaza el motor (el límite es 4 claves).",
"Limpia con celdas Python: `spark.sql(\"DROP TABLE IF EXISTS workspace.default.hechos\")`, y lo mismo para `hechos_mal` y `hechos_5` (esas dos no se crean si fallan, el `IF EXISTS` evita el error)."]}},

"Materialized Views + Unity Catalog Metric Views": {
g:[
{k:"compare",t:"Materialized View vs. Metric View",cols:[["Materialized View",["Resuelve el RENDIMIENTO","Precalcula joins y agregaciones","Se refresca de forma incremental","Es una tabla derivada"]],["Metric View",["Resuelve la CONSISTENCIA","Define dimensiones y medidas una vez (YAML)","Se consulta con `MEASURE(medida)`","Se reutiliza en dashboards, Genie y SQL"]]],note:"Patrón de examen: KPI distinto en cada dashboard y consultas lentas, metric view sobre una MV."},
{k:"flow",t:"Cómo se combinan",n:[["Tablas de hechos y dims","datos base"],["Materialized View","agregación diaria precalculada"],["Metric View","`gross_margin` definido una vez"],["12 dashboards","`SELECT region, MEASURE(gross_margin) ... GROUP BY region`"]]},
{k:"table",t:"Por qué SUM de un ratio o AVG de un ratio engaña",cols:["región","revenue","cost","margen"],rows:[["A","100","50","0,50"],["B","900","90","0,90"],["total (correcto)","1000","140","0,86"],["AVG de los márgenes","","","0,70"]],hl:[2],note:"La medida `(SUM(revenue) - SUM(cost)) / SUM(revenue)` se calcula sobre el total de cada agrupación. Promediar ratios da 0,70."}],
q:["Materialized Views + Unity Catalog Metric Views para KPIs gobernados."],
r:[
{q:"Un dashboard ejecuta `SELECT * FROM main.sales.sales_metrics` sobre una metric view. ¿Qué ocurre?",
o:[["No está soportado: hay que listar cada campo y envolver cada medida en `MEASURE()`","Correcta. La documentación indica que SELECT * no se admite al consultar una metric view."],
["Devuelve todas las dimensiones y medidas precalculadas","No se puede consultar así."],
["Devuelve las medidas con el último GROUP BY usado","No existe ese estado."],
["Funciona solo con `GROUP BY ALL`","GROUP BY ALL se usa con campos explícitos, no para habilitar SELECT *."]]},
{q:"Para el KPI de margen bruto, un analista calcula en su dashboard `AVG(margen)` por región y luego promedia las regiones. Los datos: A (revenue 100, cost 50) y B (900, 90). ¿Qué obtiene frente a `MEASURE(gross_margin)` total?",
o:[["0,70 frente a 0,86: promediar ratios pondera mal las regiones; la medida calcula sobre los totales","Correcta. (1000-140)/1000 = 0,86; el promedio de 0,5 y 0,9 es 0,7."],
["0,86 en ambos casos","Promediar ratios no es equivalente."],
["0,90 en ambos casos","Eso es solo la región B."],
["0,50 en ambos casos","Eso es solo la región A."]]},
{q:"El equipo quiere que los dashboards sean rápidos y a la vez coherentes. ¿Cuál es el reparto de responsabilidades correcto?",
o:[["La MV precalcula la agregación pesada (rendimiento) y la metric view define el KPI una sola vez (consistencia)","Correcta. Cada objeto resuelve un problema distinto."],
["La MV define el KPI y la metric view lo precalcula","Están al revés."],
["Una streaming table sustituye a ambas","No sirve para agregados que cambian."],
["Basta con un COMMENT en cada dashboard","Mantiene definiciones divergentes."]]},
{q:"Creas una metric view con un YAML cuyo `source` es una tabla y le defines la medida `gross_margin`. Un compañero pregunta cuál es el comando que la crea. ¿Cuál?",
o:[["`CREATE VIEW ... WITH METRICS LANGUAGE YAML AS $$ ... $$`","Correcta. El YAML va entre $$."],
["`CREATE MATERIALIZED VIEW ... WITH METRICS`","Una materialized view es otro objeto."],
["`CREATE FUNCTION ... RETURNS METRIC`","No existe tal sintaxis."],
["`ALTER TABLE ... SET METRICS`","No existe."]]}],
e:{code:`-- Free Edition: SQL editor (warehouse serverless) o celda %sql en un notebook serverless. Ejecuta sentencia a sentencia.
-- La documentación pide runtime 17.3 o superior para metric views; si el notebook falla, prueba en el SQL editor.
-- (Se llama ventas_mv para no pisar la tabla ventas del tema de Query Profile.)
CREATE OR REPLACE TABLE workspace.default.ventas_mv AS
SELECT * FROM VALUES ('A',100.0,50.0),('B',900.0,90.0) AS t(region, revenue, cost);

CREATE OR REPLACE VIEW workspace.default.ventas_metrics
WITH METRICS LANGUAGE YAML AS
$$
version: 1.1
source: workspace.default.ventas_mv
fields:
  - name: region
    expr: region
measures:
  - name: gross_margin
    expr: (SUM(revenue) - SUM(cost)) / SUM(revenue)
$$;

SELECT region, MEASURE(gross_margin) FROM workspace.default.ventas_metrics GROUP BY ALL;
SELECT MEASURE(gross_margin) FROM workspace.default.ventas_metrics;`,
steps:["Predice el margen de cada región (A 0,50 y B 0,90) y el total antes de ejecutar.",
"Ejecuta las dos consultas. El total debería ser 0,86, es decir (1000-140)/1000, y no 0,70.",
"Rómpelo: `SELECT * FROM workspace.default.ventas_metrics`. Luego `SELECT region, SUM(gross_margin) FROM workspace.default.ventas_metrics GROUP BY region`. Observa los errores: una metric view no admite `SELECT *` y las medidas se consultan con `MEASURE()`.",
"Compara con `SELECT AVG((revenue-cost)/revenue) FROM workspace.default.ventas_mv`: da 0,70, el error de promediar ratios.",
"Si te da error la clave `fields`, la documentación indica que `dimensions` se acepta como sinónimo por compatibilidad: prueba esa palabra.",
"Si quieres usar una materialized view como `source`, no he verificado que Free Edition lo permita; sería crear la MV y apuntar `source` a ella.",
"Limpia: `DROP VIEW workspace.default.ventas_metrics;` y `DROP TABLE workspace.default.ventas_mv;`."]}},
};
