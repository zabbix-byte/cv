import type { DomainPractice } from "./types";

// S5: Cost and Performance Optimization.
export const S5: DomainPractice = {
"Liquid Clustering vs. Partitioning / ZORDER": {
g:[
{k:"compare",t:"Partitioning + ZORDER frente a Liquid Clustering",cols:[["Partitioning + ZORDER",["Carpetas por valor de columna","Solo para baja cardinalidad y tablas enormes","Alta cardinalidad: millones de small files","Cambiar la clave implica reescribir la tabla","ZORDER va dentro de cada partición y no es incremental"]],["Liquid Clustering",["`CLUSTER BY (c1, c2)`","Claves cambiables con `ALTER TABLE ... CLUSTER BY`","Incremental: OPTIMIZE solo reescribe lo necesario","No es compatible con particionado ni con ZORDER","`CLUSTER BY AUTO` elige las claves por la carga (gestionadas + Predictive Optimization)"]]]},
{k:"table",t:"Qué pasa con 2 millones de clientes (ejemplo del examen)",cols:["Diseño","Particiones / carpetas","Ficheros por partición","Resultado"],rows:[["PARTITIONED BY (customer_id)","~2.000.000","1 diminuto","small files, consultas lentas"],["PARTITIONED BY (customer_id, event_date)","muchas más","1 diminuto","peor todavía"],["CLUSTER BY (customer_id, event_date)","0 (sin carpetas)","ficheros de tamaño razonable","pruning por estadísticas"]],hl:[2],note:"Cifras orientativas para ilustrar el orden de magnitud."}],
q:["Liquid Clustering vs. Partitioning/ZORDER según tamaño de tabla y cardinalidad.","CLUSTER BY AUTO y Predictive Optimization."],
r:[
{q:"Una tabla de 800 GB está particionada por `customer_id` (unos 2 millones de valores). Se filtra por `customer_id` y `event_date`, hay millones de ficheros pequeños y las consultas son lentas. ¿Qué haces?",
o:[["Recrearla sin particionado y con `CLUSTER BY (customer_id, event_date)`","Correcta. Liquid Clustering agrupa por varias claves sin crear una carpeta por valor."],
["Mantener el particionado y añadir `OPTIMIZE ... ZORDER BY (event_date)` a diario","ZORDER trabaja dentro de cada partición: no arregla la explosión de particiones diminutas."],
["Particionar también por `event_date`","Multiplica aún más las particiones y los small files."],
["Desactivar las estadísticas de data skipping","Empeora las lecturas: el skipping depende de ellas."]]},
{q:"Intentas crear esta tabla. ¿Qué ocurre?",
code:`CREATE TABLE workspace.default.t (id INT, d DATE)
PARTITIONED BY (d)
CLUSTER BY (id);`,
o:[["Falla: Liquid Clustering no es compatible con el particionado","Correcta. La documentación lo indica: clustering no se combina con partitioning ni con ZORDER."],
["Se crea y Databricks usa ambos: particiona por d y agrupa por id dentro","No se pueden combinar."],
["Se crea e ignora `PARTITIONED BY` en silencio","No: la combinación se rechaza."],
["Se crea solo si añades `OPTIMIZE ZORDER BY (id)`","ZORDER tampoco es compatible con clustering."]]},
{q:"Una tabla gestionada de Unity Catalog con Predictive Optimization la usan muchos equipos con filtros que cambian cada mes. No quieres elegir ni mantener claves. ¿Qué haces?",
o:[["`ALTER TABLE ... CLUSTER BY AUTO`","Correcta. Databricks elige y adapta las claves según el historial de consultas."],
["Particionar por todas las columnas de los WHERE","Sobreparticionado y small files."],
["Programar `OPTIMIZE ... ZORDER BY` de todas las columnas cada semana","ZORDER con muchas columnas pierde eficacia y requiere mantenimiento manual."],
["Convertir la tabla a externa para que la selección sea automática","Al revés: la selección automática necesita tablas gestionadas."]]},
{q:"Tu tabla tiene `CLUSTER BY (customer_id)`. Ahora todas las consultas filtran por `region`. ¿Qué cambio es el más barato?",
o:[["`ALTER TABLE ... CLUSTER BY (region)`: cambia las claves sin reescribir la tabla; OPTIMIZE agrupará los datos nuevos incrementalmente","Correcta. Las claves se pueden cambiar en cualquier momento. Para reagrupar todo lo existente existe `OPTIMIZE ... FULL`."],
["Recrear la tabla con `PARTITIONED BY (region)` y copiar todo","Es caro y obliga a reescribir. No hace falta."],
["No se puede: las claves de clustering son inmutables","Se pueden modificar con ALTER TABLE."],
["Añadir `ZORDER BY (region)` sobre la tabla clusterizada","ZORDER no es compatible con liquid clustering."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Ejecuta una sentencia cada vez (o selecciónala): un notebook solo muestra el resultado de la última.
DROP TABLE IF EXISTS workspace.default.eventos;
CREATE TABLE workspace.default.eventos (customer_id INT, event_date DATE, valor DOUBLE)
CLUSTER BY (customer_id, event_date);

INSERT INTO workspace.default.eventos
SELECT CAST(rand() * 100000 AS INT), date_add(DATE'2026-01-01', CAST(rand() * 300 AS INT)), rand()
FROM range(2000000);

DESCRIBE DETAIL workspace.default.eventos;
OPTIMIZE workspace.default.eventos;

-- Cambiar las claves sin recrear
ALTER TABLE workspace.default.eventos CLUSTER BY (event_date);
DESCRIBE DETAIL workspace.default.eventos;

-- Rómpelo: mezclar con particionado
CREATE OR REPLACE TABLE workspace.default.malo (id INT, d DATE) PARTITIONED BY (d) CLUSTER BY (id);`,
steps:["PREDICE: ¿se puede cambiar `CLUSTER BY` con ALTER TABLE sin reescribir los datos? Ejecuta los dos `DESCRIBE DETAIL` y compara la columna `clusteringColumns` (y `numFiles`) de cada uno: las claves cambian, los ficheros no.",
"Ejecuta `OPTIMIZE` y mira en la fila de resultado `metrics` cuántos ficheros se añaden y se eliminan (`numFilesAdded`, `numFilesRemoved`). Vuelve a ejecutar `OPTIMIZE` sin insertar nada: debería hacer poco o nada (es incremental). Puedes confirmarlo con `DESCRIBE HISTORY workspace.default.eventos`.",
"Ejecuta la última sentencia: observa el error al mezclar `PARTITIONED BY` con `CLUSTER BY`.",
"Opcional: prueba `ALTER TABLE workspace.default.eventos CLUSTER BY AUTO`. La documentación dice que la selección automática requiere tabla gestionada de Unity Catalog con Predictive Optimization; si tu workspace lo rechaza, anota el mensaje: no está verificado que Free Edition lo soporte.",
"Limpia: `DROP TABLE workspace.default.eventos;` y `DROP TABLE IF EXISTS workspace.default.malo;` (la tabla `malo` no llega a crearse, el IF EXISTS evita el error)."]}},
"Deletion vectors, Predictive Optimization y tablas gestionadas": {
g:[
{k:"flow",t:"Ciclo de vida de una fila borrada con deletion vectors",n:[["DELETE / UPDATE / MERGE","marca filas en un vector, sin reescribir el Parquet"],["Lecturas","leen el fichero y aplican el vector (coste extra)"],["OPTIMIZE o Predictive Optimization","reescribe y materializa los vectores"],["REORG ... APPLY (PURGE)","fuerza la reescritura de ficheros afectados"],["VACUUM","borra físicamente los ficheros viejos tras la retención"]],note:"OPTIMIZE no garantiza resolver todos los vectores (solo reescribe los ficheros candidatos). PURGE reescribe todos los ficheros con cambios de vectores. Los datos antiguos siguen en ficheros viejos hasta el VACUUM."},
{k:"compare",t:"Mantenimiento manual frente a Predictive Optimization",cols:[["Tabla externa + jobs propios",["Tú programas OPTIMIZE, VACUUM y ANALYZE","400 tablas = 400 decisiones","Predictive Optimization no actúa sobre ellas"]],["Tabla gestionada de UC",["Predictive Optimization ejecuta OPTIMIZE, VACUUM y ANALYZE según el uso","Ciclo de vida gestionado por Databricks","Menos operación manual"]]]}],
q:["Deletion Vectors en MERGE/UPDATE/DELETE y su mantenimiento.","Unity Catalog managed tables y Predictive Optimization."],
r:[
{q:"Activaste deletion vectors en una tabla con muchos MERGE pequeños. Las escrituras mejoraron, pero semanas después las lecturas van más lentas porque muchos ficheros llevan vectores. ¿Cómo lo resuelves manteniendo el beneficio?",
o:[["Que Predictive Optimization (o un OPTIMIZE programado) compacte los ficheros; usar `REORG TABLE ... APPLY (PURGE)` si hace falta una reescritura completa","Correcta. La compactación aplica los vectores acumulados y PURGE reescribe todos los ficheros con vectores."],
["Desactivar los deletion vectors y no hacer nada más","Vuelve la amplificación de escritura y los vectores ya existentes siguen ahí."],
["`VACUUM ... RETAIN 0 HOURS`","VACUUM borra ficheros no referenciados; no materializa vectores y RETAIN 0 es peligroso."],
["Subir `spark.sql.shuffle.partitions`","El coste viene de aplicar los vectores al leer, no del shuffle."]]},
{q:"Un equipo mantiene 400 tablas Delta externas con jobs propios de OPTIMIZE, VACUUM y ANALYZE. Quieren que Databricks lo programe según el uso. ¿Qué cambia?",
o:[["Migrar a tablas gestionadas de Unity Catalog, donde Predictive Optimization lo ejecuta automáticamente","Correcta. Predictive Optimization actúa sobre tablas gestionadas de UC."],
["Activar Predictive Optimization en la external location","No se aplica a tablas externas."],
["Activar `delta.autoOptimize.optimizeWrite` en cada tabla","Mejora el tamaño de fichero al escribir, pero no programa VACUUM ni ANALYZE."],
["Convertirlas a Parquet para que no necesiten mantenimiento","Pierde ACID, time travel y optimizaciones de Delta."]]},
{q:"Haces un `DELETE` de 100 filas en una tabla con deletion vectors, ejecutas `REORG TABLE t APPLY (PURGE)` y consultas el time travel de la versión anterior. ¿Qué te encuentras, desde el punto de vista del borrado físico?",
o:[["Los datos antiguos pueden seguir en ficheros viejos hasta que haga VACUUM tras la retención","Correcta. PURGE reescribe los ficheros vigentes, pero los antiguos siguen existiendo hasta VACUUM."],
["Las 100 filas se han destruido físicamente de forma inmediata en todas las versiones","No: los ficheros anteriores siguen referenciados por versiones antiguas hasta VACUUM."],
["REORG falla porque DELETE ya ha reescrito todo","Con deletion vectors, DELETE no reescribe los ficheros."],
["Necesitas ejecutar ANALYZE TABLE para borrar los datos","ANALYZE recoge estadísticas, no borra datos."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Ejecuta una sentencia cada vez: un notebook solo muestra el resultado de la última.
DROP TABLE IF EXISTS workspace.default.dv_demo;
CREATE TABLE workspace.default.dv_demo (id INT, v STRING)
TBLPROPERTIES ('delta.enableDeletionVectors' = true);

INSERT INTO workspace.default.dv_demo SELECT id, 'x' FROM range(100000);

-- MERGE que borra filas
MERGE INTO workspace.default.dv_demo t
USING (SELECT id FROM range(0, 100000, 1000)) s
ON t.id = s.id
WHEN MATCHED THEN DELETE;

DESCRIBE HISTORY workspace.default.dv_demo;   -- mira operationMetrics del MERGE
OPTIMIZE workspace.default.dv_demo;
REORG TABLE workspace.default.dv_demo APPLY (PURGE);
DESCRIBE HISTORY workspace.default.dv_demo;`,
steps:["PREDICE: tras el MERGE, ¿cuántos ficheros se han reescrito? Ejecuta `DESCRIBE HISTORY` y, en la fila `MERGE`, abre la columna `operationMetrics`: mira `numTargetDeletionVectorsAdded`, `numTargetFilesRemoved` y `numTargetRowsCopied`. Con vectores deberías ver 0 filas copiadas y 0 ficheros eliminados.",
"Repite el experimento cambiando la propiedad a `'delta.enableDeletionVectors' = false` (hazlo con `DROP TABLE IF EXISTS` antes de crear). Compara las mismas métricas: ahora se eliminan ficheros y suben las filas copiadas, porque se reescribe el Parquet.",
"Vuelve a la versión con vectores, ejecuta `OPTIMIZE` y después `REORG TABLE ... APPLY (PURGE)`. Mira en el historial qué operaciones nuevas aparecen (`OPTIMIZE`, `REORG`). Si el `OPTIMIZE` ya reescribió el fichero, el `REORG` puede no hacer nada: es normal.",
"Comprueba que puedes consultar la versión anterior tras el PURGE con `SELECT count(*) FROM workspace.default.dv_demo VERSION AS OF 1` (debe dar 100000: es la versión del INSERT, la 0 es el CREATE). Time travel sigue funcionando hasta que se hace VACUUM; con la retención por defecto de 7 días un `VACUUM` ahora no borraría nada, así que el borrado físico no se puede observar en este experimento.",
"Predictive Optimization se activa por esquema o catálogo, no por tabla: `ALTER SCHEMA workspace.default ENABLE PREDICTIVE OPTIMIZATION`. No está verificado que Free Edition lo permita; si lo rechaza, anota el mensaje y quédate con `OPTIMIZE` manual.",
"Limpia: `DROP TABLE workspace.default.dv_demo;`."]}},
"Delta cache y Change Data Feed": {
g:[
{k:"table",t:"CDF de silver.customers tras 4 operaciones",cols:["id","name","_change_type","_commit_version"],rows:[["1","Ana","insert","1"],["2","Luis","insert","1"],["2","Luis","update_preimage","2"],["2","Luis M.","update_postimage","2"],["1","Ana","delete","3"]],hl:[3,4],note:"Para propagar el estado final: insert, update_postimage y delete, y la última versión por clave. La fila update_preimage es el valor anterior y se descarta. Versión 0 sería el CREATE TABLE."},
{k:"compare",t:"Disk cache frente a Spark cache",cols:[["Disk cache (Delta cache)",["Copia local en el SSD de los workers de ficheros remotos","Automática en la primera lectura","Consistente: detecta ficheros creados, modificados o borrados","`spark.databricks.io.cache.enabled`"]],["`df.cache()` / `CACHE TABLE`",["Bloques en memoria de Spark","Hay que pedirla desde el código","Por sesión: puede dar datos obsoletos si la tabla cambia","Se libera con unpersist o LRU"]]]}],
q:["Delta cache (disk cache) vs. caché de Spark.","Change Data Feed: _change_type, _commit_version y propagación incremental."],
r:[
{q:"Dashboards sobre un clúster con workers SSD leen las mismas tablas Delta cientos de veces por hora, y las tablas se actualizan cada 15 minutos. ¿Qué acelera las lecturas repetidas reflejando siempre los datos actuales?",
o:[["La disk cache (Delta cache): copia local de ficheros Parquet que detecta ficheros cambiados","Correcta. Es automática y consistente: los ficheros modificados se invalidan."],
["`df.cache()` al arrancar el clúster","Es una instantánea en memoria por sesión: se queda obsoleta."],
["`CACHE TABLE` una vez al día","Mismo problema: datos desfasados y memoria ocupada."],
["Más memoria en el driver","Las lecturas se hacen en los executors."]]},
{q:"CDF está activado en `silver.customers` y un job incremental hace MERGE en gold con `table_changes('silver.customers', last_version + 1)`. ¿Qué filas deben alimentar el MERGE para reflejar el estado final?",
o:[["`insert`, `update_postimage` y `delete`, quedándote con la última `_commit_version` por clave y aplicando los delete como DELETE","Correcta. update_preimage es el valor anterior y no debe aplicarse."],
["Todas las filas, incluido `update_preimage`","Las preimágenes sobrescribirían con valores antiguos."],
["Solo `insert`","Perdería actualizaciones y borrados."],
["Solo `update_preimage`, porque contiene la fila completa","Contiene el valor previo al cambio, no el nuevo."]]},
{q:"Un compañero activa `delta.enableChangeDataFeed = true` hoy sobre una tabla con 30 versiones y ejecuta esto. ¿Qué ocurre?",
code:`SELECT * FROM table_changes('silver.customers', 5, 10);`,
o:[["Falla: el CDF solo registra los cambios posteriores a su activación, y las versiones anteriores no se pueden leer","Correcta. La documentación indica que solo registra cambios ocurridos después de habilitarlo."],
["Devuelve todos los cambios históricos reconstruyéndolos del log","No reconstruye el histórico: solo hay feed desde la activación."],
["Devuelve las filas pero con `_change_type = 'insert'` en todas","No se genera feed retroactivo."],
["Funciona si antes haces OPTIMIZE","OPTIMIZE no crea el feed histórico."]]},
{q:"Un ingeniero lee el change feed en streaming, con `spark.readStream.option(\"readChangeFeed\",\"true\").table(...)`. ¿Qué devuelve el stream en su primera ejecución?",
o:[["La instantánea actual de la tabla como inserts, y después los cambios posteriores","Correcta. Es el comportamiento documentado de la primera ejecución en streaming."],
["Solo los cambios futuros, sin el estado actual","El stream arranca con el estado actual de la tabla como inserts."],
["Un error si no se pasa `startingVersion`","En streaming no es obligatorio."],
["Solo filas con `update_postimage`","En la primera ejecución son inserts de la instantánea."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Ejecuta una sentencia cada vez: un notebook solo muestra el resultado de la última.
-- DROP + CREATE (no CREATE OR REPLACE) para que las versiones empiecen en 0 en cada repetición.
DROP TABLE IF EXISTS workspace.default.clientes;
CREATE TABLE workspace.default.clientes (id INT, nombre STRING)
TBLPROPERTIES ('delta.enableChangeDataFeed' = true);

INSERT INTO workspace.default.clientes VALUES (1, 'Ana'), (2, 'Luis');   -- v1
UPDATE workspace.default.clientes SET nombre = 'Luis M.' WHERE id = 2;   -- v2
DELETE FROM workspace.default.clientes WHERE id = 1;                      -- v3

-- 1) PREDICE las filas y sus _change_type antes de ejecutar
SELECT * FROM table_changes('workspace.default.clientes', 1) ORDER BY _commit_version, id;

-- 2) Estado final: quita la preimagen
SELECT * FROM table_changes('workspace.default.clientes', 1)
WHERE _change_type != 'update_preimage' ORDER BY _commit_version, id;

-- 3) Rómpelo: pide una versión anterior a la activación (v0 CREATE, v1 INSERT, v2 ALTER que activa el CDF)
DROP TABLE IF EXISTS workspace.default.tarde;
CREATE TABLE workspace.default.tarde (id INT);
INSERT INTO workspace.default.tarde VALUES (1);
ALTER TABLE workspace.default.tarde SET TBLPROPERTIES ('delta.enableChangeDataFeed' = true);
SELECT * FROM table_changes('workspace.default.tarde', 1);`,
steps:["Antes del paso 1, dibuja en papel la tabla de salida (cuántas filas y qué `_change_type`; deberían ser 5). Compárala con el resultado.",
"En el paso 2, razona qué pasaría si olvidas excluir `update_preimage` y haces MERGE con todas las filas: la fila `Luis` (valor viejo) llega con la misma clave que `Luis M.` y podría dejar el valor antiguo.",
"Paso 3: observa el error al pedir una versión previa a la activación del CDF (el mensaje dice que no se registraron cambios para esa versión). Prueba también `table_changes('workspace.default.tarde', 2)` y comprueba que ya no falla.",
"Nota: la documentación describe también un CDF automático (Databricks Runtime 19 o superior) que no requiere la propiedad. Aquí usamos la propiedad explícita, que es lo que se examina.",
"Disk cache: en serverless no controlas la disk cache ni los tipos de worker, y `df.cache()` y `CACHE TABLE` no están disponibles en el cómputo serverless, así que ese contraste no se puede probar en Free Edition: es solo teoría.",
"Limpia: `DROP TABLE workspace.default.clientes;` y `DROP TABLE workspace.default.tarde;`."]}},
"Query Profile y diagnóstico de rendimiento": {
g:[
{k:"tree",t:"Dónde mirar según el síntoma",n:[[0,"Consulta lenta"],[1,"Escanea demasiado","files pruned = 0"],[2,"Causa: función sobre la columna del filtro","Solución: filtro por rango"],[1,"Una tarea gigante","max muy por encima de la mediana, spill"],[2,"Causa: skew por claves calientes","Solución: AQE skew join, salting o aislar las claves"],[1,"Shuffle enorme de la tabla grande","SortMergeJoin con dimensión pequeña"],[2,"Causa: no se difunde la dimensión","Solución: BROADCAST o `autoBroadcastJoinThreshold`"]],note:"Síntoma, causa, solución: el formato de las preguntas."},
{k:"compare",t:"Dos formas de escribir el mismo filtro",cols:[["Impide el pruning",["`WHERE date_format(event_ts, 'yyyy-MM') = '2026-10'`","La función oculta la columna a las estadísticas min/max","files pruned = 0"]],["Permite el pruning",["`WHERE event_ts >= '2026-10-01' AND event_ts < '2026-11-01'`","Predicado directo sobre la columna","Se descartan los ficheros fuera del rango"]]]},
{k:"compare",t:"Estrategia de join",cols:[["Broadcast Hash Join",["Un lado pequeño (40 MB)","Se copia a cada executor","Sin shuffle de la tabla grande"]],["Sort-Merge Join",["Dos lados grandes","Shuffle y ordenación de ambos","Es el que ves en el plan si no se difunde"]]]}],
q:["Query Profile: ineficiencias de data skipping.","Diagnóstico de data skew y spill con Spark UI / Query Profile.","Query Profile: broadcast hash join vs. sort-merge join."],
r:[
{q:"Una consulta sobre 20 TB escanea todos los ficheros (`files pruned: 0`). ¿Causa más probable y arreglo?",
code:`WHERE date_format(event_ts, 'yyyy-MM') = '2026-10'`,
o:[["La función sobre la columna impide el data skipping. Reescribe como rango: `event_ts >= '2026-10-01' AND event_ts < '2026-11-01'`","Correcta. Las estadísticas min/max solo se aprovechan con predicados directos sobre la columna."],
["Hay que particionar por `event_ts`","Un timestamp es de alta cardinalidad: small files. El problema es el predicado."],
["Activar la disk cache","Acelera la lectura de ficheros, pero seguiría leyendo todos."],
["Subir el tamaño del warehouse","Más cómputo para leer lo mismo."]]},
{q:"Un join tarda 45 minutos: 199 tareas de 200 acaban en menos de 1 minuto y una lee 180 GB de shuffle y hace spill a disco. La clave es `customer_id` y unas cuentas de prueba tienen cientos de millones de filas. ¿Qué haces?",
o:[["Es skew: confirmar AQE skew join, filtrar o procesar aparte las claves calientes, o aplicar salting","Correcta. Una única tarea gigante en el shuffle es la firma del skew."],
["Subir la memoria del driver","El trabajo sesgado ocurre en un executor."],
["`coalesce(1)` antes del join","Concentra todo en una tarea y lo empeora."],
["Difundir los dos lados","El lado grande no cabe en memoria para broadcast."]]},
{q:"Una tabla de hechos de 6 TB se une con una dimensión de 40 MB. El perfil muestra un SortMergeJoin con shuffle masivo de la tabla de hechos. ¿Optimización más efectiva?",
o:[["Hacer la dimensión difundible (hint `BROADCAST` o subir `autoBroadcastJoinThreshold`) para obtener un broadcast hash join","Correcta. Difundir la tabla pequeña evita el shuffle de la grande."],
["Difundir la tabla de hechos","6 TB no caben en memoria."],
["Reparticionar ambas a 10.000 particiones","Aumenta el coste del shuffle."],
["Convertir la dimensión a CSV","Empeora la lectura sin cambiar la estrategia."]]},
{q:"Tras reescribir el filtro como rango, una consulta sigue leyendo todos los ficheros de una tabla de 50 GB. Los datos de cada fichero cubren el rango completo de fechas (se cargaron mezclados). ¿Por qué?",
o:[["El min/max de cada fichero abarca todo el rango, así que ninguno se puede descartar. Hay que agrupar los datos por esa columna, por ejemplo con clustering","Correcta. El data skipping depende de que los ficheros tengan rangos disjuntos en la columna del filtro."],
["Porque Databricks ignora las estadísticas por debajo de 100 GB","No existe tal umbral."],
["Porque falta `CACHE TABLE`","La caché no afecta al pruning."],
["Porque hay que usar un join broadcast","No hay join en el problema."]]}],
e:{code:`# Notebook Python en Free Edition (serverless). El Query Profile se abre desde el enlace bajo la celda ("See performance") o desde Query History.
# Spark UI y logs de Spark NO están disponibles en serverless (según la documentación de limitaciones).
spark.sql("DROP TABLE IF EXISTS workspace.default.ventas")
spark.sql("CREATE TABLE workspace.default.ventas (event_ts TIMESTAMP, v DOUBLE)")

# 12 inserciones = 12 ficheros con rangos de fechas disjuntos (un mes cada uno)
for m in range(1, 13):
    spark.sql(f"""
      INSERT INTO workspace.default.ventas
      SELECT timestamp'2026-{m:02d}-01 00:00:00' + make_interval(0,0,0,0,0,0,CAST(rand()*2000000 AS INT)), rand()
      FROM range(200000)""")

# A: función sobre la columna
spark.sql("SELECT count(*) FROM workspace.default.ventas WHERE date_format(event_ts,'yyyy-MM') = '2026-10'").show()
# B: rango
spark.sql("SELECT count(*) FROM workspace.default.ventas WHERE event_ts >= '2026-10-01' AND event_ts < '2026-11-01'").show()

# C: estrategia de join. Mira el plan: BroadcastHashJoin frente a SortMergeJoin
spark.range(5000000).createOrReplaceTempView("grande")
spark.range(100).createOrReplaceTempView("pequena")
spark.sql("SELECT /*+ BROADCAST(p) */ count(*) FROM grande g JOIN pequena p ON g.id = p.id").explain()
spark.sql("SELECT /*+ MERGE(p) */ count(*) FROM grande g JOIN pequena p ON g.id = p.id").explain()`,
steps:["PREDICE: ¿cuál de A o B descartará ficheros? Abre el Query Profile de cada una (enlace `See performance` bajo la celda, o menú Compute > Query history si no aparece) y en el nodo Scan de la tabla mira `Files pruned` frente a `Files read`. B debería leer 1 de 12 ficheros; A, los 12.",
"Rómpelo a propósito: reescribe B con `CAST(event_ts AS STRING) >= '2026-10'` y compara de nuevo: vuelve a no podar.",
"Si repites la misma consulta, el Query Profile puede no estar disponible porque se sirve de la caché de resultados: cambia el literal (por ejemplo '2026-09') para esquivarla.",
"Parte C: lee los dos planes impresos. Con la pista `BROADCAST(p)` debe aparecer `BroadcastHashJoin`; con `MERGE(p)` aparece `SortMergeJoin` con un `Exchange` (shuffle) a cada lado. Ese `Exchange` de la tabla grande es el que evitas al difundir la dimensión. El skew y el spill no se pueden provocar de forma fiable aquí: son solo teoría.",
"Los meses generados con rand() pueden solaparse un poco: no te fijes en cifras exactas, solo en cuál consulta poda más.",
"Spark UI no existe en serverless: si no encuentras la pestaña Stages, es lo esperado. Usa el Query Profile.",
"Limpia: `spark.sql(\"DROP TABLE workspace.default.ventas\")` (las vistas temporales `grande` y `pequena` desaparecen al terminar la sesión)."]}},
};
