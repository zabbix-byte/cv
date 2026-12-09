import type { BankFile } from "./types";

const A0 = "Liquid Clustering vs. Partitioning / ZORDER";
const A1 = "Deletion vectors, Predictive Optimization y tablas gestionadas";
const A2 = "Delta cache y Change Data Feed";
const A3 = "Query Profile y diagnóstico de rendimiento";
const I0 = "Auto Loader";
const I1 = "Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)";
const I2 = "Lakeflow Connect (CDC gestionado)";
const I3 = "OpenSharing, Clean Rooms y Lakehouse Federation";
const M0 = "Funciones de ventana, joins y agregaciones";
const M1 = "Tipo VARIANT";
const M2 = "Funciones de IA (ai_query)";
const M3 = "Expectativas de calidad (warn, drop, fail, cuarentena)";

export const BANK_S235: BankFile = {
  questions: [
    /* ======================= DOMAIN 5: Cost & Performance ======================= */
    {
      d: 5,
      t: A0,
      q: "A PySpark job creates a new Delta table with saveAsTable. The team wants the table to be Liquid Clustered by customer_id and event_date without writing any DDL. Which change to the writer does that?",
      es: "Un job de PySpark crea una tabla Delta nueva con saveAsTable. El equipo quiere que sea una tabla con Liquid Clustering por customer_id y event_date sin escribir DDL. ¿Qué cambio en el writer lo consigue?",
      code: `(df.write
   .format("delta")
   .mode("overwrite")
   .saveAsTable("main.sales.events"))`,
      o: [
        ["Add .clusterBy('customer_id', 'event_date') before saveAsTable.", "Correcta. DataFrameWriter tiene clusterBy, que equivale a CLUSTER BY en el DDL."],
        ["Add .partitionBy('customer_id', 'event_date') before saveAsTable.", "Eso particiona por carpetas; con customer_id (alta cardinalidad) crearía small files y no es Liquid Clustering."],
        ["Add .option('clusterBy', 'customer_id,event_date') to the writer.", "clusterBy no es una opción de escritura: es un método del writer."],
        ["Add .sortBy('customer_id', 'event_date') before saveAsTable.", "sortBy solo se usa junto con bucketBy y crea tablas con buckets, no agrupación por clustering."]
      ],
      k: "Liquid Clustering desde DataFrameWriter: clusterBy"
    },
    {
      d: 5,
      t: A0,
      q: "Two engineers debate whether CLUSTER BY (event_date, customer_id) behaves differently from CLUSTER BY (customer_id, event_date) on a new table. Queries mostly filter on customer_id and a range of event_date. Which statement is correct?",
      es: "Dos ingenieros discuten si CLUSTER BY (event_date, customer_id) se comporta distinto de CLUSTER BY (customer_id, event_date) en una tabla nueva. Las consultas filtran sobre todo por customer_id y un rango de event_date. ¿Qué afirmación es correcta?",
      o: [
        ["The order does not matter: all clustering keys are treated equally, so both definitions give the same benefit.", "Correcta. Las claves de clustering se pueden definir en cualquier orden, a diferencia de un índice compuesto."],
        ["The first key dominates the layout, so customer_id must come first because it is the most frequent filter in the queries.", "Esa es la lógica de un índice compuesto u ordenación lineal; en Liquid Clustering no hay clave dominante."],
        ["Keys must follow the column order of the table schema, otherwise the CREATE TABLE statement is rejected.", "No hay restricción de orden respecto al esquema de la tabla."],
        ["The lowest-cardinality key must come first, because Liquid Clustering builds a directory tree from it.", "Liquid Clustering no crea carpetas por valor; no hay árbol de directorios."]
      ],
      k: "Liquid Clustering: el orden de las claves no importa"
    },
    {
      d: 5,
      t: A0,
      q: "A nightly Lakeflow Job runs OPTIMIZE on 300 Liquid Clustered managed tables using a large cluster, although most tables received little new data. The team wants to cut compute cost and operational work. What should they do?",
      es: "Un Lakeflow Job nocturno ejecuta OPTIMIZE sobre 300 tablas gestionadas con Liquid Clustering en un clúster grande, aunque la mayoría recibió pocos datos nuevos. El equipo quiere reducir coste y trabajo operativo. ¿Qué deben hacer?",
      o: [
        ["Enable Predictive Optimization on the catalog and retire the scheduled OPTIMIZE job.", "Correcta. Predictive Optimization ejecuta OPTIMIZE solo en las tablas que lo necesitan, también con clustering, y se recomienda quitar los OPTIMIZE programados."],
        ["Keep the job but add ZORDER BY on the clustering keys so each run touches fewer files.", "ZORDER no es compatible con tablas con Liquid Clustering y no reduce el trabajo."],
        ["Run the same job on a spot-only cluster and let OPTIMIZE retry when workers are reclaimed.", "Abarata la hora de cómputo, pero se sigue optimizando a ciegas todas las tablas y se mantiene el job."],
        ["Run CLUSTER BY NONE on the tables that received little data so OPTIMIZE skips them.", "CLUSTER BY NONE quita las claves de clustering y perdería el data skipping; no selecciona tablas."]
      ],
      k: "Predictive Optimization sustituye los OPTIMIZE programados"
    },
    {
      d: 5,
      t: A1,
      q: "Predictive Optimization is enabled on the catalog main. The schema main.scratch holds temporary tables that must never be optimized or vacuumed automatically, while every other schema must keep the current behavior. What is the most direct change?",
      es: "Predictive Optimization está activo en el catálogo main. El esquema main.scratch contiene tablas temporales que nunca deben optimizarse ni vacuarse automáticamente, y el resto de esquemas debe mantener el comportamiento actual. ¿Cuál es el cambio más directo?",
      o: [
        ["Run ALTER SCHEMA main.scratch DISABLE PREDICTIVE OPTIMIZATION.", "Correcta. Se puede habilitar, deshabilitar o heredar a nivel de catálogo y de esquema; el valor del esquema prevalece sobre el del catálogo."],
        ["Run ALTER SCHEMA main.scratch INHERIT PREDICTIVE OPTIMIZATION.", "INHERIT hace que el esquema herede el valor del catálogo, que está activo, así que seguiría activo."],
        ["Run ALTER CATALOG main DISABLE PREDICTIVE OPTIMIZATION and enable it on each other schema.", "Funciona, pero apaga todo el catálogo y obliga a habilitar cada esquema: no es el cambio más directo."],
        ["Revoke SELECT on main.scratch from the Predictive Optimization service principal.", "No se gestiona con permisos SELECT de un principal visible; se controla con la sentencia ALTER."]
      ],
      k: "Predictive Optimization: ENABLE, DISABLE o INHERIT por esquema"
    },
    {
      d: 5,
      t: A1,
      q: "Auditors need to query a managed table as it was up to 30 days ago. Predictive Optimization is enabled and nobody ran VACUUM manually, yet a VERSION AS OF query for a 12-day-old version fails because data files are missing. What should the team do?",
      es: "Los auditores necesitan consultar una tabla gestionada tal como estaba hasta 30 días atrás. Predictive Optimization está activo y nadie ejecutó VACUUM a mano, pero una consulta VERSION AS OF de una versión de hace 12 días falla porque faltan ficheros de datos. ¿Qué debe hacer el equipo?",
      o: [
        ["Set delta.deletedFileRetentionDuration to 'interval 30 days' so the automatic VACUUM keeps files that long.", "Correcta. El VACUUM, incluido el de Predictive Optimization, respeta esta propiedad, cuyo valor por defecto es 7 días."],
        ["Set delta.logRetentionDuration to 'interval 30 days' so that the transaction log keeps the old versions of the table.", "El log ya se conserva 30 días por defecto; lo que falta son los ficheros de datos, que dependen de deletedFileRetentionDuration."],
        ["Run VACUUM ... RETAIN 720 HOURS after every Predictive Optimization run to restore the files that were removed.", "VACUUM borra ficheros, no los restaura; los ficheros ya eliminados por el VACUUM automático no vuelven."],
        ["Disable deletion vectors on the table so that compaction no longer removes old versions of the data files.", "Los deletion vectors no determinan cuánto tiempo se conservan los ficheros antiguos."]
      ],
      k: "Time travel de 30 días: deletedFileRetentionDuration"
    },
    {
      d: 5,
      t: A1,
      q: "After a one-time OPTIMIZE on a large external Delta table, the storage bill grows by about 30% instead of shrinking. What explains it?",
      es: "Tras un OPTIMIZE puntual en una tabla Delta externa grande, la factura de almacenamiento sube un 30% en lugar de bajar. ¿Qué lo explica?",
      o: [
        ["The old small files stay in storage, referenced by earlier table versions, until VACUUM removes them.", "Correcta. OPTIMIZE escribe ficheros nuevos y solo los desreferencia; el almacenamiento se libera con VACUUM tras la retención (7 días por defecto)."],
        ["OPTIMIZE keeps a full second copy of the table in a hidden folder so that it can be rolled back later on.", "No existe tal copia oculta; los ficheros antiguos son los de las versiones previas."],
        ["OPTIMIZE adds ZORDER index files for every column of the table, and those files are larger than the data.", "OPTIMIZE a secas no crea ficheros de índice por columna."],
        ["OPTIMIZE enables deletion vectors on the table, which keep a duplicate of every affected row.", "OPTIMIZE no activa deletion vectors, y estos no duplican filas."]
      ],
      k: "OPTIMIZE deja ficheros antiguos hasta VACUUM"
    },
    {
      d: 5,
      t: A1,
      q: "An engineer drops the managed table main.sales.orders by mistake. The table was dropped two days ago and no backup exists. What is the simplest way to recover it?",
      es: "Un ingeniero borra por error la tabla gestionada main.sales.orders. Se borró hace dos días y no hay copia de seguridad. ¿Cuál es la forma más sencilla de recuperarla?",
      o: [
        ["Run UNDROP TABLE main.sales.orders, which works within the default 7-day recovery period.", "Correcta. Unity Catalog permite recuperar tablas borradas dentro del periodo de recuperación, 7 días por defecto."],
        ["Run RESTORE TABLE main.sales.orders TO VERSION AS OF 0, which rebuilds it from the Delta log.", "RESTORE actúa sobre una tabla existente; una tabla borrada ya no está en el catálogo."],
        ["Run CREATE TABLE main.sales.orders DEEP CLONE from the catalog trash folder.", "No existe una carpeta papelera de la que clonar."],
        ["Open a support ticket, because managed tables are removed from storage at DROP time.", "Con UNDROP no hace falta soporte, y los datos se conservan durante el periodo de recuperación."]
      ],
      k: "UNDROP TABLE: recuperar tablas en 7 días"
    },
    {
      d: 5,
      t: A1,
      q: "A streaming job appends a few MB every minute to an external Delta table, leaving thousands of small files. The team wants the files already written to be combined right after each write, by the same job and without a separate maintenance job. Which setting fits?",
      es: "Un job de streaming añade unos pocos MB cada minuto a una tabla Delta externa y deja miles de ficheros pequeños. El equipo quiere que los ficheros ya escritos se combinen justo después de cada escritura, en el mismo job y sin un job de mantenimiento aparte. ¿Qué ajuste encaja?",
      o: [
        ["Set the table property delta.autoOptimize.autoCompact = true, which compacts small files after each successful write.", "Correcta. Auto compaction se ejecuta de forma síncrona en el clúster que escribe, tras el éxito de la escritura, y combina ficheros pequeños existentes."],
        ["Set delta.autoOptimize.optimizeWrite = true, which creates larger files in each batch by shuffling data before writing.", "Optimized writes mejora el tamaño de los ficheros que se escriben, pero no combina los ficheros pequeños que ya existen."],
        ["Enable Predictive Optimization on the table so that serverless compute compacts the files after each micro-batch.", "Predictive Optimization solo actúa en tablas gestionadas y se ejecuta de forma asíncrona, no tras cada micro-lote."],
        ["Add OPTIMIZE ... ZORDER BY to the end of every micro-batch in the same job.", "Es un job de mantenimiento disfrazado, caro y con ZORDER no incremental."]
      ],
      k: "autoCompact frente a optimizeWrite"
    },
    {
      d: 5,
      t: A2,
      q: "A data engineer runs the batch read below on a table that has Change Data Feed enabled, and it fails. What is the problem?",
      es: "Un ingeniero ejecuta la lectura batch siguiente sobre una tabla con Change Data Feed activado y falla. ¿Cuál es el problema?",
      code: `df = (spark.read
      .option("readChangeFeed", "true")
      .table("silver.customers"))`,
      o: [
        ["Batch reads of the change feed require a startingVersion or startingTimestamp.", "Correcta. En lecturas batch del feed es obligatorio indicar la versión o el timestamp de inicio."],
        ["The read must use format('cdf') on the reader instead of the readChangeFeed option.", "No existe ese formato: se usa readChangeFeed sobre la lectura Delta."],
        ["readChangeFeed only works with readStream and is never allowed with spark.read.", "También funciona en batch, siempre que se indique el inicio."],
        ["The table needs OPTIMIZE before its change feed can be read in batch mode at all.", "OPTIMIZE no tiene relación con la lectura del feed."]
      ],
      k: "Lectura batch de CDF: startingVersion obligatorio"
    },
    {
      d: 5,
      t: A2,
      q: "A gold streaming job reads silver.orders as a stream. After the upstream team starts running MERGE statements that update and delete rows in silver.orders, the stream fails. The gold table must also reflect those updates and deletes. What should the team do?",
      es: "Un job de streaming gold lee silver.orders como stream. Cuando el equipo upstream empieza a ejecutar MERGE que actualizan y borran filas de silver.orders, el stream falla. La tabla gold debe reflejar también esas actualizaciones y borrados. ¿Qué debe hacer el equipo?",
      o: [
        ["Enable Change Data Feed on silver.orders, stream it with readChangeFeed and apply the changes to gold with MERGE.", "Correcta. El feed entrega insert, update_postimage y delete como filas, que se pueden propagar con MERGE."],
        ["Add the skipChangeCommits option so that the stream keeps running and the updates reach the gold table.", "skipChangeCommits ignora los commits que modifican datos: el stream no falla, pero los cambios no llegan a gold."],
        ["Add the legacy ignoreChanges option so that the stream re-emits the rewritten files and gold stays current.", "Reemite ficheros reescritos completos y genera duplicados; los borrados siguen sin propagarse."],
        ["Restart the stream with a fresh checkpoint after every upstream MERGE, to read the whole table again.", "Reprocesa la tabla entera cada vez: caro, y no propaga los borrados a gold sin lógica extra."]
      ],
      k: "Stream sobre tabla con updates: CDF frente a skipChangeCommits"
    },
    {
      d: 5,
      t: A2,
      q: "Analysts repeatedly query 2 TB of CSV and JSON files that land in a volume every hour, on an SSD-backed cluster with the disk cache enabled. Repeated queries are no faster. The results must always include the newest files. What should the team do?",
      es: "Unos analistas consultan repetidamente 2 TB de ficheros CSV y JSON que llegan a un volume cada hora, en un clúster con SSD y la disk cache activada. Las consultas repetidas no se aceleran. Los resultados deben incluir siempre los ficheros más recientes. ¿Qué debe hacer el equipo?",
      o: [
        ["Ingest the files into Delta tables, because the disk cache works on Parquet data files.", "Correcta. La disk cache se aplica a ficheros de datos Parquet (incluido Delta) y no a CSV ni JSON."],
        ["Raise the disk cache size on each worker so that the raw text files fit completely on the local SSD.", "El tamaño no es el problema: el formato no es compatible con la caché."],
        ["Run df.cache() on the CSV and JSON DataFrames at the start of each notebook session.", "Es una caché de Spark en memoria, por sesión: puede dejar fuera los ficheros nuevos."],
        ["Set spark.databricks.io.cache.enabled to true again and restart the cluster to apply it.", "Ya estaba activa; reiniciar no cambia que el formato no esté soportado."]
      ],
      k: "Disk cache solo cachea ficheros Parquet/Delta"
    },
    {
      d: 5,
      t: A2,
      q: "A stream reads the change feed of silver.customers with maxFilesPerTrigger set to a small value. A single UPDATE commit produced an update_preimage row and an update_postimage row for the same customer. How are these two rows delivered?",
      es: "Un stream lee el change feed de silver.customers con maxFilesPerTrigger fijado en un valor pequeño. Un único commit UPDATE generó una fila update_preimage y una update_postimage del mismo cliente. ¿Cómo se entregan esas dos filas?",
      o: [
        ["In the same micro-batch, because rate limits are applied to whole commits of the change feed.", "Correcta. Los límites de tasa se aplican a commits completos, de modo que la imagen previa y la posterior de un commit van juntas."],
        ["In two consecutive micro-batches, because each row counts as one file for the limit.", "El límite no parte un commit en filas sueltas."],
        ["Only the update_postimage row, because the rate limit discards preimages by default.", "No se descarta ninguna fila por el límite de tasa."],
        ["In any order across batches, so the target must handle a postimage arriving before its preimage.", "No hay reordenación entre lotes dentro de un commit."]
      ],
      k: "CDF en streaming: el límite de tasa respeta commits completos"
    },
    {
      d: 5,
      t: A3,
      q: "A query profile shows a Python UDF applied row by row to 3 billion rows, and the stage is the slowest in the job. The UDF only removes non-digit characters from a phone column. What is the best fix?",
      es: "Un perfil de consulta muestra una UDF de Python aplicada fila a fila sobre 3.000 millones de filas, y esa etapa es la más lenta del job. La UDF solo elimina los caracteres no numéricos de una columna de teléfono. ¿Cuál es la mejor solución?",
      code: `@udf("string")
def digits(s):
    return re.sub(r"\\D", "", s) if s else None

df = df.withColumn("phone", digits("phone"))`,
      o: [
        ["Replace the UDF with the built-in regexp_replace(col('phone'), '\\\\D', '').", "Correcta. Las funciones nativas se ejecutan dentro del motor (y de Photon) sin serializar cada fila hacia Python."],
        ["Keep the UDF and increase spark.sql.shuffle.partitions to run it with more parallelism.", "La UDF no depende del shuffle: el cuello de botella es la serialización fila a fila."],
        ["Keep the UDF and wrap the DataFrame with df.cache() before applying it.", "Cachear no acelera el cálculo de la UDF sobre cada fila."],
        ["Move the same function into a UDF registered with spark.udf.register and call it from SQL.", "Es la misma UDF de Python con la misma sobrecarga."]
      ],
      k: "Evitar UDF de Python: usar funciones nativas"
    },
    {
      d: 5,
      t: A3,
      q: "A dashboard on a serverless SQL warehouse reruns the same query every minute. The underlying table changes only once an hour. In the Query Profile, most runs finish almost instantly without scanning files. What explains this?",
      es: "Un dashboard en un SQL warehouse serverless repite la misma consulta cada minuto. La tabla subyacente cambia solo una vez por hora. En el Query Profile, la mayoría de las ejecuciones terminan casi al instante sin escanear ficheros. ¿Qué lo explica?",
      o: [
        ["The query result cache returns the stored result until the underlying table changes.", "Correcta. Databricks SQL cachea resultados de consultas idénticas y los invalida cuando cambian las tablas."],
        ["The disk cache keeps the table files on local SSD storage, so the scan is skipped completely.", "La disk cache acelera la lectura de ficheros, pero la consulta seguiría escaneando."],
        ["Photon stores intermediate join state in memory across queries run by the same warehouse.", "Photon no conserva estado entre consultas."],
        ["Predictive Optimization precomputes the dashboard query and stores it as a materialized view.", "Predictive Optimization hace mantenimiento de tablas, no precalcula consultas."]
      ],
      k: "Query result cache de Databricks SQL"
    },
    {
      d: 5,
      t: A3,
      q: "A Lakeflow Job runs a nightly stream with Trigger.AvailableNow from a Delta bronze table. After a three-week outage the first run has 6 TB to process, executors spill heavily and a single huge micro-batch is planned. The cluster size cannot change. Which option helps?",
      es: "Un Lakeflow Job ejecuta un stream nocturno con Trigger.AvailableNow desde una tabla Delta bronze. Tras tres semanas de caída, la primera ejecución tiene 6 TB por procesar, los executors hacen spill y se planifica un único micro-lote enorme. El tamaño del clúster no puede cambiar. ¿Qué opción ayuda?",
      o: [
        ["Set maxBytesPerTrigger on the source; AvailableNow then splits the backlog into several micro-batches.", "Correcta. AvailableNow respeta los límites de tasa y procesa el atraso en varios micro-lotes dentro de la misma ejecución."],
        ["Switch to Trigger.Once, which processes the backlog in several batches sized by the same rate limits.", "Trigger.Once ignora los límites de tasa y procesa todo en un único lote."],
        ["Set startingVersion to the latest table version so that the stream skips the whole backlog.", "Se saltaría los datos del atraso, que se perderían para gold."],
        ["Lower spark.sql.shuffle.partitions to 8 so that each task handles a larger share of the data.", "Menos particiones significan tareas mayores y más spill, no menos."]
      ],
      k: "AvailableNow con maxBytesPerTrigger para atrasos"
    },
    {
      d: 5,
      t: A3,
      q: "After joining orders to customers on customer_id, a report shows about three times the expected number of rows. The Query Profile shows the join node outputting many more rows than either input. What is the most likely cause and fix?",
      es: "Tras unir orders con customers por customer_id, un informe muestra unas tres veces las filas esperadas. El Query Profile muestra que el nodo del join produce muchas más filas que cualquiera de sus entradas. ¿Cuál es la causa más probable y la solución?",
      code: `orders.join(customers, "customer_id", "left")`,
      o: [
        ["customers has several rows per customer_id; keep only the current row per key before joining.", "Correcta. Claves duplicadas en la dimensión multiplican las filas del join (explosión); se deduplica por clave antes del join."],
        ["The join strategy is sort-merge; forcing a broadcast removes the extra rows from the output.", "La estrategia de join cambia el rendimiento, nunca el número de filas del resultado."],
        ["Shuffle partitions are too few; raising spark.sql.shuffle.partitions removes the duplicated rows.", "Las particiones afectan al reparto, no al resultado."],
        ["A left join keeps unmatched rows; switching to an inner join removes the surplus rows.", "El inner join solo quita las filas sin pareja, pero la multiplicación por duplicados seguiría."]
      ],
      k: "Explosión de filas en un join por claves duplicadas"
    },
    {
      d: 5,
      t: A3,
      q: "In the Spark UI, the final stage after a join shows only 8 tasks, although spark.sql.shuffle.partitions keeps the default of 200 and nobody changed it. What explains this?",
      es: "En la Spark UI, la etapa final tras un join muestra solo 8 tareas, aunque spark.sql.shuffle.partitions mantiene el valor por defecto de 200 y nadie lo cambió. ¿Qué lo explica?",
      o: [
        ["Adaptive Query Execution coalesced the small shuffle partitions at runtime, using the real map output sizes.", "Correcta. AQE fusiona particiones de shuffle pequeñas al ejecutar, de modo que el número final puede ser menor que el configurado."],
        ["The Delta table was written as 8 files, and Spark always creates one shuffle partition per input file read.", "El número de particiones de shuffle no depende del número de ficheros de entrada."],
        ["Photon overrides the shuffle partitions with the number of cores of the cluster.", "Photon no reemplaza esa configuración por el número de núcleos."],
        ["Dynamic partition pruning removed 192 shuffle partitions that held no matching rows.", "El pruning dinámico filtra lecturas de particiones de tabla, no particiones de shuffle."]
      ],
      k: "AQE fusiona particiones de shuffle pequeñas"
    },
    {
      d: 5,
      t: A3,
      q: "A nightly classic job cluster of 20 workers runs a 90-minute batch ETL. The team wants to cut the compute bill by roughly half, and the job must still finish if cloud capacity is reclaimed. Which configuration fits?",
      es: "Un clúster de job clásico nocturno de 20 workers ejecuta un ETL batch de 90 minutos. El equipo quiere recortar la factura de cómputo aproximadamente a la mitad, y el job debe terminar aunque se recupere capacidad de la nube. ¿Qué configuración encaja?",
      o: [
        ["Use spot instances for the workers with fallback to on-demand, and keep the driver on-demand.", "Correcta. Los workers en spot abaratan el coste y el fallback a on-demand cubre la pérdida de capacidad; el driver no debe ir en spot."],
        ["Use spot instances for all nodes including the driver, since Spark retries lost tasks automatically.", "Si se pierde el driver se pierde el job entero; el driver debe ser on-demand."],
        ["Use on-demand workers and set the autoscaling minimum equal to the maximum.", "Con on-demand fijo no baja el coste a la mitad."],
        ["Move the ETL to an all-purpose cluster shared with analysts, to use idle capacity.", "Mezclar cargas no reduce el coste del ETL y empeora el aislamiento."]
      ],
      k: "Coste: workers en spot y driver on-demand"
    },
    {
      d: 5,
      t: A3,
      q: "A Delta table has 120 columns. Queries filter on the string column promo_code (column 45) that is not a clustering key, and the Query Profile shows no files pruned. The team sets delta.dataSkippingStatsColumns to include promo_code, but old queries still read every file. What else is required?",
      es: "Una tabla Delta tiene 120 columnas. Las consultas filtran por la columna string promo_code (columna 45), que no es clave de clustering, y el Query Profile no muestra ficheros descartados. El equipo fija delta.dataSkippingStatsColumns para incluir promo_code, pero las consultas siguen leyendo todos los ficheros. ¿Qué más hace falta?",
      o: [
        ["Run ANALYZE TABLE ... COMPUTE DELTA STATISTICS to recompute the stats of the existing files.", "Correcta. El cambio solo afecta a escrituras futuras; las estadísticas de los ficheros existentes se recalculan con ANALYZE ... COMPUTE DELTA STATISTICS."],
        ["Nothing more: the new statistics apply retroactively to all existing files at the next query.", "No se aplican con carácter retroactivo a los ficheros ya escritos."],
        ["Run OPTIMIZE ... ZORDER BY (promo_code), which also collects the missing statistics for the old files.", "ZORDER reordena datos; las estadísticas no se recalculan solo por ello."],
        ["Move promo_code to the first 32 columns of the schema with ALTER COLUMN ... FIRST, so stats are collected.", "Mover columnas no recalcula las estadísticas de los ficheros ya escritos."]
      ],
      k: "dataSkippingStatsColumns y ANALYZE COMPUTE DELTA STATISTICS"
    },
    {
      d: 5,
      t: A3,
      q: "A SQL join between a 3 TB fact table and a 40 MB lookup table is planned as a sort-merge join with a full shuffle of the fact table, and the team prefers a configuration fix instead of changing every query. The default autoBroadcastJoinThreshold applies. What should they do?",
      es: "Un join SQL entre una tabla de hechos de 3 TB y una tabla de referencia de 40 MB se planifica como sort-merge con shuffle completo de la tabla de hechos, y el equipo prefiere una solución de configuración en lugar de cambiar cada consulta. Se aplica el valor por defecto de autoBroadcastJoinThreshold. ¿Qué deben hacer?",
      o: [
        ["Raise spark.sql.autoBroadcastJoinThreshold above 40 MB so the lookup is broadcast automatically.", "Correcta. El umbral por defecto es 10 MB; subirlo por encima del tamaño de la tabla pequeña permite el broadcast automático."],
        ["Set spark.sql.shuffle.partitions to 2000 so the sort-merge join processes the fact table faster.", "Seguiría el shuffle completo de los 3 TB."],
        ["Run OPTIMIZE ZORDER on the lookup table so that Spark detects that it is small.", "El tamaño ya es conocido; ZORDER no cambia el umbral."],
        ["Disable Adaptive Query Execution so that the planner picks a hash join.", "Desactivar AQE le quita opciones al optimizador, no activa el broadcast."]
      ],
      k: "autoBroadcastJoinThreshold para broadcast automático"
    },

    /* ======================= DOMAIN 2: Ingestion ======================= */
    {
      d: 2,
      t: I0,
      q: "An Auto Loader stream infers column types. A zip_code field holds values like '02134', and the inferred type is an integer, so leading zeros are lost. The rest of the schema should keep being inferred. What is the best fix?",
      es: "Un stream de Auto Loader infiere los tipos de columna. Un campo zip_code contiene valores como '02134' y el tipo inferido es entero, por lo que se pierden los ceros iniciales. El resto del esquema debe seguir infiriéndose. ¿Cuál es la mejor solución?",
      o: [
        ["Add .option('cloudFiles.schemaHints', 'zip_code STRING') to pin that column type only.", "Correcta. schemaHints fija el tipo de columnas concretas sin declarar el esquema completo."],
        ["Pass the complete schema with .schema(...) so that every column type is declared explicitly in code.", "Funciona para los tipos, pero se declara todo el esquema y se pierde la inferencia y evolución del resto."],
        ["Set cloudFiles.schemaEvolutionMode to rescue so the integer values go to the _rescued_data column.", "rescue trata columnas nuevas y tipos incompatibles; no cambia el tipo inferido de una columna."],
        ["Set cloudFiles.inferColumnTypes to false so that every column of the JSON files is read as a string.", "Funciona para el código postal, pero convierte todas las columnas en string."]
      ],
      k: "Auto Loader: cloudFiles.schemaHints para fijar un tipo"
    },
    {
      d: 2,
      t: I0,
      q: "An upstream system rewrites existing files in the landing folder with corrected data, keeping the same file names. The Auto Loader stream ignores the corrections. What must the team change?",
      es: "Un sistema upstream reescribe ficheros existentes de la carpeta de aterrizaje con datos corregidos, manteniendo los mismos nombres. El stream de Auto Loader ignora las correcciones. ¿Qué debe cambiar el equipo?",
      o: [
        ["Set cloudFiles.allowOverwrites to true, accepting that rewritten files are processed again.", "Correcta. Por defecto es false y cada fichero se ingiere una vez; con true se reprocesan los ficheros modificados."],
        ["Set cloudFiles.includeExistingFiles to true so that files already seen are read again by the stream.", "Solo afecta al arranque inicial, no a ficheros modificados después."],
        ["Switch from directory listing to file notification mode, which detects the modified files in the folder.", "El modo de detección no cambia que un fichero ya procesado no se vuelva a leer."],
        ["Delete the schemaLocation directory so that the stream reloads all the changed files.", "Eso afecta al esquema inferido, no a los ficheros procesados, que están en el checkpoint."]
      ],
      k: "Auto Loader: cloudFiles.allowOverwrites"
    },
    {
      d: 2,
      t: I0,
      q: "A production Auto Loader job uses the default addNewColumns mode. When a producer adds a new field, the job fails with an UnknownFieldException and a data engineer asks whether this is a bug. What is the right answer and action?",
      es: "Un job de producción con Auto Loader usa el modo addNewColumns por defecto. Cuando un productor añade un campo nuevo, el job falla con una UnknownFieldException y un ingeniero pregunta si es un error. ¿Cuál es la respuesta y la acción correctas?",
      o: [
        ["It is expected: the schema is saved on failure, so configure job retries to restart the stream with it.", "Correcta. addNewColumns falla una vez, guarda el esquema evolucionado y al reiniciar continúa con la columna nueva."],
        ["It is a bug that appears when schemaLocation is missing; adding schemaLocation stops the failure from happening again.", "Auto Loader exige schemaLocation siempre con inferencia; el fallo es el comportamiento esperado."],
        ["The failure means the new field cannot be added; switch to failOnNewColumns to accept new fields automatically.", "failOnNewColumns falla y no evoluciona el esquema hasta una intervención manual."],
        ["The new data is lost at that point; the job must be started again from scratch with a new checkpoint.", "No se pierden datos: el stream reanuda desde el checkpoint."]
      ],
      k: "addNewColumns: fallo esperado y reintento del job"
    },
    {
      d: 2,
      t: I0,
      q: "A team wants a declarative pipeline written in SQL that incrementally ingests new JSON files from a Unity Catalog volume into a bronze table, without writing file-tracking code. Which statement should they use?",
      es: "Un equipo quiere un pipeline declarativo en SQL que ingiera de forma incremental ficheros JSON nuevos de un volumen de Unity Catalog en una tabla bronze, sin escribir código de seguimiento de ficheros. ¿Qué sentencia deben usar?",
      o: [
        ["CREATE OR REFRESH STREAMING TABLE bronze AS SELECT * FROM STREAM read_files('/Volumes/main/raw/events/', format => 'json');", "Correcta. STREAM read_files usa Auto Loader y la streaming table procesa solo los ficheros nuevos en cada actualización."],
        ["CREATE TABLE bronze AS SELECT * FROM read_files('/Volumes/main/raw/events/', format => 'json', mode => 'FAILFAST');", "Un CTAS carga los ficheros una sola vez y no es incremental."],
        ["CREATE OR REFRESH MATERIALIZED VIEW bronze AS SELECT * FROM read_files('/Volumes/main/raw/events/', format => 'json');", "Una vista materializada define el resultado de una consulta; no es una ingesta incremental de tipo append."],
        ["CREATE TEMPORARY VIEW bronze AS SELECT * FROM STREAM read_files('/Volumes/main/raw/events/', format => 'json');", "Una vista temporal no persiste datos, así que no hay tabla bronze."]
      ],
      k: "STREAM read_files en una streaming table"
    },
    {
      d: 2,
      t: I0,
      q: "An Auto Loader stream in classic file notification mode (cloudFiles.useNotifications) occasionally misses a file that was written to the bucket, because an event notification was lost. The team needs guaranteed completeness without moving to directory listing. What should they configure?",
      es: "Un stream de Auto Loader en modo clásico de notificación de ficheros (cloudFiles.useNotifications) pierde de vez en cuando un fichero escrito en el bucket porque se perdió una notificación de evento. El equipo necesita garantizar la completitud sin pasar a directory listing. ¿Qué deben configurar?",
      o: [
        ["Set cloudFiles.backfillInterval, for example to 1 day, so that Auto Loader runs periodic backfills.", "Correcta. Los backfills asíncronos periódicos detectan los ficheros cuyo evento se perdió."],
        ["Set cloudFiles.includeExistingFiles to true, which rescans the whole folder at every micro-batch.", "Solo se aplica en el primer arranque, no en cada micro-lote."],
        ["Increase cloudFiles.maxFilesPerTrigger so the queue is drained faster than the events are lost.", "Ese límite regula el tamaño de lote; no recupera eventos perdidos."],
        ["Delete the checkpoint every night so that the next run lists all the files again from scratch.", "Reprocesaría todos los datos y generaría duplicados."]
      ],
      k: "Auto Loader en notificaciones: backfillInterval"
    },
    {
      d: 2,
      t: I1,
      q: "A team on Azure must ingest events from Azure Event Hubs into a bronze Delta table with Structured Streaming, using the connector that is already used for other message buses. Which approach fits?",
      es: "Un equipo en Azure debe ingerir eventos de Azure Event Hubs en una tabla Delta bronze con Structured Streaming, usando el conector que ya se usa para otros buses de mensajes. ¿Qué enfoque encaja?",
      o: [
        ["Use the Kafka source on the Event Hubs Kafka-compatible endpoint, with SASL_SSL.", "Correcta. Event Hubs expone un endpoint compatible con Kafka, de modo que se lee con format('kafka') y SASL_SSL."],
        ["Use format('eventhubs') built into Databricks Runtime with the namespace connection string as option.", "No hay un formato eventhubs integrado en el runtime; se usa el endpoint Kafka."],
        ["Use Auto Loader with cloudFiles.format set to eventhubs on the namespace URL of the hub.", "Auto Loader lee ficheros de almacenamiento, no buses de mensajes."],
        ["Use format('pubsub') with the Event Hubs namespace as the subscription id.", "pubsub es el conector de Google Cloud Pub/Sub."]
      ],
      k: "Event Hubs mediante el endpoint compatible con Kafka"
    },
    {
      d: 2,
      t: I1,
      q: "A streaming query reads a Kafka topic with JSON messages and fails with a data type mismatch in from_json. What change fixes it?",
      es: "Una consulta de streaming lee un topic de Kafka con mensajes JSON y falla con un error de tipo de datos en from_json. ¿Qué cambio lo soluciona?",
      code: `schema = "id INT, amount DOUBLE"
df = (spark.readStream.format("kafka")
      .option("kafka.bootstrap.servers", "broker:9092")
      .option("subscribe", "orders").load()
      .select(from_json(col("value"), schema).alias("o")))`,
      o: [
        ["Cast value to string first: from_json(col('value').cast('string'), schema).", "Correcta. value llega como binario y from_json espera una cadena."],
        ["Set startingOffsets to earliest so that the value column is deserialized as text by the source.", "startingOffsets controla desde dónde leer, no el tipo de value."],
        ["Add .option('value.deserializer', 'StringDeserializer') to the reader so that value is not binary.", "Las opciones de deserializador están fijadas en el conector; value siempre llega como bytes."],
        ["Use the key column as input, because key is deserialized to a string by default.", "key también es binario."]
      ],
      k: "Kafka: value es binario, castear antes de from_json"
    },
    {
      d: 2,
      t: I2,
      q: "A central platform team owns a Lakeflow Connect connection to Salesforce. Data engineers must create ingestion pipelines that use it, following least privilege. Which grants should they receive?",
      es: "Un equipo de plataforma central es propietario de una conexión de Lakeflow Connect a Salesforce. Los ingenieros de datos deben crear pipelines de ingesta que la usen, con mínimo privilegio. ¿Qué permisos deben recibir?",
      o: [
        ["USE CONNECTION on it, plus the privileges to create tables in the target catalog and schema.", "Correcta. USE CONNECTION permite usar la conexión en pipelines de ingesta sin ver las credenciales."],
        ["CREATE CONNECTION on the metastore, so that each engineer can create their own Salesforce connection.", "Da más de lo necesario y multiplica credenciales; basta con usar la conexión existente."],
        ["MANAGE on the connection, so that the engineers can also grant it to the rest of the team.", "MANAGE permite administrar y conceder, más de lo que necesitan para ingerir."],
        ["Metastore admin, because ingestion pipelines are always created by metastore administrators.", "No hace falta ser administrador: es un exceso de privilegio."]
      ],
      k: "Lakeflow Connect: USE CONNECTION con mínimo privilegio"
    },
    {
      d: 2,
      t: I3,
      q: "A provider shares a Databricks-to-Open share with a partner that reads it with a bearer token. A leaked token must not be usable from outside the partner's office network. What should the provider configure?",
      es: "Un proveedor comparte un share Databricks-to-Open con un socio que lo lee con un bearer token. Un token filtrado no debe poder usarse desde fuera de la red de oficinas del socio. ¿Qué debe configurar el proveedor?",
      o: [
        ["An IP access list on that recipient that allows only the partner's office address range.", "Correcta. Los recipients abiertos admiten listas de IP permitidas, que bloquean el uso del token desde otras direcciones."],
        ["An IP access list on the provider workspace that allows only the partner's office range.", "Las listas del workspace controlan el acceso al workspace, no al servidor de sharing para ese recipient."],
        ["A GRANT SELECT with a row filter that checks the caller's IP address on every shared table.", "Un row filter no ve la IP, y las tablas con row filters no se pueden compartir."],
        ["A network rule on the storage account so that only Databricks compute can read the files.", "Los destinatarios abiertos leen mediante URLs prefirmadas; una regla de almacenamiento rompería la lectura."]
      ],
      k: "OpenSharing: lista de IP en el recipient"
    },
    {
      d: 2,
      t: I3,
      q: "A provider keeps one table sales with a country column. Each of 30 recipients must see only the rows of its own country through a single share, without creating 30 shares or copies of the data. What should the provider use?",
      es: "Un proveedor tiene una tabla sales con una columna country. Cada uno de 30 destinatarios debe ver solo las filas de su país mediante un único share, sin crear 30 shares ni copias de los datos. ¿Qué debe usar el proveedor?",
      o: [
        ["Partition sharing with PARTITION (country = CURRENT_RECIPIENT().country) and a country property per recipient.", "Correcta. Se comparte la tabla una vez y cada destinatario ve solo la partición que coincide con su propiedad."],
        ["A row filter on sales that compares country with the recipient identity, then ADD TABLE to the share.", "Las tablas con row filters de tabla no se pueden compartir."],
        ["WITH HISTORY on the table, so that each recipient can time travel to the rows of its own country.", "WITH HISTORY permite time travel y streaming, no filtra filas."],
        ["One Clean Room per country, with the same notebook approved in every one of the clean rooms.", "Es un mecanismo de colaboración y no de compartir una tabla filtrada con 30 destinatarios."]
      ],
      k: "OpenSharing: compartición por partición con CURRENT_RECIPIENT"
    },

    /* ======================= DOMAIN 3: Data Manipulation ======================= */
    {
      d: 3,
      t: M0,
      q: "A nightly MERGE starts failing with DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE after the source began to contain several change rows for the same customer. What is the correct fix?",
      es: "Un MERGE nocturno empieza a fallar con DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE después de que la fuente empezara a contener varias filas de cambio del mismo cliente. ¿Cuál es la solución correcta?",
      code: `MERGE INTO main.sales.customers t
USING updates s ON t.customer_id = s.customer_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      o: [
        ["Deduplicate the source to the latest row per customer_id, for example with ROW_NUMBER, before the MERGE.", "Correcta. MERGE falla si varias filas de origen coinciden con la misma fila de destino; se preprocesa el origen."],
        ["Add a second WHEN MATCHED clause so that each duplicate source row takes its own branch.", "Una sola cláusula coincide por fila de destino; añadir otra no resuelve la ambigüedad."],
        ["Add WITH SCHEMA EVOLUTION to the MERGE statement so that the extra source rows are accepted.", "Eso afecta a columnas nuevas, no a duplicados de clave."],
        ["Replace WHEN MATCHED THEN UPDATE SET * with WHEN MATCHED THEN DELETE for the duplicated keys.", "Cambiaría la lógica de negocio, y seguiría la ambigüedad de coincidencias."]
      ],
      k: "MERGE: duplicados en el origen"
    },
    {
      d: 3,
      t: M0,
      q: "Each night a full snapshot of a dimension arrives in snapshot_df. In one MERGE, rows must be upserted and target rows that are missing from the snapshot must be flagged is_active = false instead of deleted. Which clause provides the flagging?",
      es: "Cada noche llega una instantánea completa de una dimensión en snapshot_df. En un único MERGE hay que hacer upsert de las filas y marcar con is_active = false las filas del destino que faltan en la instantánea, en lugar de borrarlas. ¿Qué cláusula realiza el marcado?",
      o: [
        ["WHEN NOT MATCHED BY SOURCE THEN UPDATE SET is_active = false", "Correcta. Esa cláusula actúa sobre las filas del destino que no tienen pareja en el origen y permite UPDATE o DELETE."],
        ["WHEN NOT MATCHED THEN UPDATE SET is_active = false", "WHEN NOT MATCHED se refiere a filas del origen sin pareja en el destino, que solo se pueden insertar."],
        ["WHEN MATCHED AND s.customer_id IS NULL THEN UPDATE SET is_active = false", "WHEN MATCHED exige que exista fila de origen, así que nunca se evalúa para filas ausentes."],
        ["WHEN NOT MATCHED BY TARGET THEN UPDATE SET is_active = false", "BY TARGET es el significado normal de NOT MATCHED: filas del origen que faltan en el destino."]
      ],
      k: "MERGE: WHEN NOT MATCHED BY SOURCE"
    },
    {
      d: 3,
      t: M0,
      q: "A readings table has sensor_id, ts and temp, and temp is NULL for some rows. A report needs every NULL replaced by the last known non-null temp of the same sensor in time order. Which expression does this?",
      es: "Una tabla readings tiene sensor_id, ts y temp, y temp es NULL en algunas filas. Un informe necesita sustituir cada NULL por el último temp no nulo conocido del mismo sensor en orden temporal. ¿Qué expresión lo hace?",
      o: [
        ["last_value(temp, true) OVER (PARTITION BY sensor_id ORDER BY ts)", "Correcta. Con ignoreNull = true y el frame por defecto (hasta la fila actual) devuelve el último valor no nulo anterior."],
        ["lag(temp, 1) OVER (PARTITION BY sensor_id ORDER BY ts)", "LAG solo mira la fila anterior, que puede ser también NULL."],
        ["last_value(temp) OVER (PARTITION BY sensor_id ORDER BY ts ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING)", "Devuelve el último valor de toda la partición y respeta los NULL, no el último conocido en cada fila."],
        ["coalesce(temp, avg(temp) OVER (PARTITION BY sensor_id))", "Rellena con la media del sensor, no con el último valor conocido."]
      ],
      k: "Relleno hacia delante con last_value ignorando NULL"
    },
    {
      d: 3,
      t: M0,
      q: "A dashboard counts distinct user_id over about 80 billion events and takes minutes. The business accepts roughly 2% error and wants a much faster, cheaper query. What should the engineer use?",
      es: "Un dashboard cuenta user_id distintos sobre unos 80.000 millones de eventos y tarda minutos. El negocio acepta un error de aproximadamente el 2% y quiere una consulta mucho más rápida y barata. ¿Qué debe usar el ingeniero?",
      o: [
        ["approx_count_distinct(user_id, 0.02), which uses HyperLogLog++ with that relative error.", "Correcta. Estima los distintos sin guardar todos los valores, con el error relativo indicado."],
        ["count(DISTINCT user_id) with spark.sql.shuffle.partitions raised to 4000 for more parallelism.", "Sigue siendo un conteo exacto con un shuffle muy costoso."],
        ["size(collect_set(user_id)) to avoid the shuffle that a distinct aggregation needs.", "collect_set reúne todos los valores en memoria y puede agotarla."],
        ["count(user_id) over a subquery that groups by user_id, cached with CACHE TABLE.", "Sigue siendo exacto y cachear 80.000 millones de filas no es viable."]
      ],
      k: "approx_count_distinct para conteos aproximados"
    },
    {
      d: 3,
      t: M0,
      q: "The table sales has the rows (region, product, amt) = ('EU','A',10), ('EU','B',5) and ('US','A',7). How many rows does this query return?",
      es: "La tabla sales tiene las filas (region, product, amt) = ('EU','A',10), ('EU','B',5) y ('US','A',7). ¿Cuántas filas devuelve esta consulta?",
      code: `SELECT region, product, SUM(amt) AS s
FROM sales
GROUP BY ROLLUP (region, product);`,
      o: [
        ["6 rows: 3 detail rows, 2 region subtotals and 1 grand total.", "Correcta. ROLLUP genera los niveles (region, product), (region) y el total general: 3 + 2 + 1."],
        ["8 rows: the detail rows, 2 region subtotals, 2 product subtotals and the grand total.", "Eso es CUBE, que añade también los subtotales por product."],
        ["5 rows: the detail rows and the region subtotals, without the grand total.", "ROLLUP incluye siempre el total general (ambas columnas a NULL)."],
        ["4 rows: the detail rows and the grand total, without the region subtotals.", "ROLLUP produce también un subtotal por cada región."]
      ],
      k: "ROLLUP: subtotales y total general"
    },
    {
      d: 3,
      t: M1,
      q: "A VARIANT column payload holds {'items': [{'sku': 'A'}, {'sku': 'B'}]}. What does this query return?",
      es: "Una columna VARIANT payload contiene {'items': [{'sku': 'A'}, {'sku': 'B'}]}. ¿Qué devuelve esta consulta?",
      code: `SELECT payload:items[1].sku::string AS a,
       payload:items[2].sku::string AS b,
       payload:ship.zip::string     AS c
FROM events;`,
      o: [
        ["a = B, b = NULL, c = NULL", "Correcta. Los índices empiezan en 0 y un índice fuera de rango o una ruta inexistente devuelven NULL sin error."],
        ["a = A, b = B, c = NULL", "Los índices de array empiezan en 0, no en 1."],
        ["a = B, b = NULL, and the query fails for c because ship does not exist", "Una ruta inexistente en VARIANT devuelve NULL; no es un error."],
        ["The query fails at b because index 2 is outside the array", "Un índice fuera de rango devuelve NULL."]
      ],
      k: "VARIANT: índices desde 0 y rutas inexistentes dan NULL"
    },
    {
      d: 3,
      t: M2,
      q: "A pipeline calls ai_query with failOnError => false and stores the result in a column named result. Some calls fail. How should a downstream query keep only the successful responses?",
      es: "Un pipeline llama a ai_query con failOnError => false y guarda el resultado en una columna llamada result. Algunas llamadas fallan. ¿Cómo debe una consulta posterior quedarse solo con las respuestas correctas?",
      o: [
        ["Filter on result.errorMessage IS NULL and read the answer from result.response.", "Correcta. Con failOnError => false el resultado es un STRUCT con response y errorMessage."],
        ["Filter on result IS NOT NULL, because failed calls return a NULL result.", "El struct nunca es NULL: el fallo va en el campo errorMessage."],
        ["Wrap the call in try_cast(result AS STRING) and drop the rows that return NULL.", "No es la forma de leer el STRUCT; los campos se leen por nombre."],
        ["Query the event log of the endpoint for the failed requests and anti-join them.", "Es innecesario: cada fila ya lleva su propio errorMessage."]
      ],
      k: "ai_query con failOnError: filtrar por errorMessage"
    },
    {
      d: 3,
      t: M3,
      q: "The pipeline below has two expectations with ON VIOLATION DROP ROW. The source contains the rows (id, amount) = (1, 10), (NULL, 5), (2, -3) and (NULL, -1). How many rows are written to the table?",
      es: "El pipeline siguiente tiene dos expectativas con ON VIOLATION DROP ROW. La fuente contiene las filas (id, amount) = (1, 10), (NULL, 5), (2, -3) y (NULL, -1). ¿Cuántas filas se escriben en la tabla?",
      code: `CREATE OR REFRESH STREAMING TABLE clean_orders (
  CONSTRAINT has_id EXPECT (id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT positive EXPECT (amount > 0) ON VIOLATION DROP ROW
) AS SELECT * FROM STREAM raw_orders;`,
      o: [
        ["1 row, (1, 10): a row that violates any expectation is dropped.", "Correcta. Se descarta la fila que incumple cualquiera de las expectativas; la última incumple las dos y cuenta en ambas métricas."],
        ["2 rows: only a row that violates both of the expectations is dropped.", "Basta con incumplir una para que se descarte."],
        ["3 rows: DROP ROW only applies to the first expectation that fails for a row.", "Se evalúan todas las expectativas."],
        ["0 rows: the whole update fails because some rows violate the constraints.", "Eso ocurriría con FAIL UPDATE, no con DROP ROW."]
      ],
      k: "Varias expectativas DROP ROW: se descarta si incumple alguna"
    },
    {
      d: 3,
      t: M3,
      q: "A team adds the constraint below to a Delta table that is not part of a pipeline, and the statement fails. What is the most likely reason?",
      es: "Un equipo añade la restricción siguiente a una tabla Delta que no forma parte de un pipeline y la sentencia falla. ¿Cuál es la razón más probable?",
      code: `ALTER TABLE main.sales.orders
ADD CONSTRAINT positive_amount CHECK (amount > 0);`,
      o: [
        ["Some existing rows already violate the condition, and adding a CHECK validates the current data.", "Correcta. Al añadir un CHECK se valida la tabla existente y falla si alguna fila lo incumple."],
        ["CHECK constraints only exist in pipelines, where they are named EXPECT and enforced per update.", "Delta admite restricciones CHECK en tablas normales."],
        ["Constraints can only be added in the CREATE TABLE statement, never with ALTER TABLE.", "ALTER TABLE ... ADD CONSTRAINT es la sintaxis válida."],
        ["The constraint needs ON VIOLATION FAIL UPDATE after it to choose the failure behavior.", "Esa cláusula es de las expectativas de pipelines; un CHECK siempre rechaza las escrituras."]
      ],
      k: "CHECK en Delta: valida los datos existentes"
    },
    {
      d: 3,
      t: M3,
      q: "A team suspects that a new rule, amount < 10000, would flag about 3% of the rows of a production streaming table. They want to measure the real impact before enforcing anything, without losing rows. What should they do first?",
      es: "Un equipo sospecha que una regla nueva, amount < 10000, marcaría alrededor del 3% de las filas de una streaming table de producción. Quieren medir el impacto real antes de aplicar nada, sin perder filas. ¿Qué deben hacer primero?",
      o: [
        ["Add the rule as a plain EXPECT, which keeps all rows and reports pass and fail counts in the event log.", "Correcta. Sin acción, EXPECT solo registra métricas (warn) y conserva todas las filas."],
        ["Add the rule with ON VIOLATION DROP ROW and compare the row counts before and after the change.", "Descarta filas y se pierden datos que luego habría que reprocesar."],
        ["Add the rule with ON VIOLATION FAIL UPDATE and watch whether the pipeline update stops.", "Detiene la actualización en la primera violación y no mide cuántas filas hay."],
        ["Add a CHECK constraint to the target table and read the rejected writes from the logs afterwards.", "Un CHECK rechaza la escritura completa, y no devuelve un porcentaje de filas."]
      ],
      k: "Desplegar una regla nueva con EXPECT (warn) antes de forzarla"
    }
  ],
  extras: [
    { kind: "boost", d: 5, title: A0, b: [
      "En PySpark, el writer también admite clustering: `df.write.clusterBy(\"c1\", \"c2\").saveAsTable(\"t\")` crea la tabla con Liquid Clustering sin DDL. En un pipeline se usa `cluster_by=[...]` en el decorador de la tabla.",
      "En Liquid Clustering las claves se pueden definir en cualquier orden: `CLUSTER BY (a, b)` y `CLUSTER BY (b, a)` dan el mismo beneficio. No es una ordenación lineal ni un índice compuesto.",
      "Predictive Optimization ejecuta OPTIMIZE automáticamente en las tablas gestionadas, también con clustering, solo donde hace falta. Con ella se recomienda eliminar los OPTIMIZE programados a mano."
    ] },
    { kind: "boost", d: 5, title: A1, b: [
      "Predictive Optimization se controla por niveles: `ALTER CATALOG c` y `ALTER SCHEMA s` admiten `ENABLE`, `DISABLE` o `INHERIT` `PREDICTIVE OPTIMIZATION`. El valor del esquema prevalece sobre el del catálogo, y `INHERIT` vuelve a heredar.",
      "VACUUM (también el de Predictive Optimization) respeta `delta.deletedFileRetentionDuration`, 7 días por defecto. Para hacer time travel a 30 días hay que subir esa propiedad, por ejemplo `'interval 30 days'`. El log (`delta.logRetentionDuration`) ya dura 30 días.",
      "OPTIMIZE no libera almacenamiento: escribe ficheros nuevos y los antiguos siguen referenciados por versiones previas hasta que VACUUM los borra tras la retención.",
      "`UNDROP TABLE main.sales.orders` recupera una tabla de Unity Catalog borrada, dentro del periodo de recuperación (7 días por defecto, configurable en el catálogo o el esquema).",
      "Auto compaction (`delta.autoOptimize.autoCompact`) combina ficheros pequeños ya escritos justo después de cada escritura, de forma síncrona en el clúster que escribe. Optimized writes (`delta.autoOptimize.optimizeWrite`) solo mejora el tamaño de lo que se escribe en ese momento."
    ] },
    { kind: "boost", d: 5, title: A2, b: [
      "Una lectura batch del feed exige `startingVersion` o `startingTimestamp`: `spark.read.option(\"readChangeFeed\", \"true\").option(\"startingVersion\", 5).table(\"t\")`. En streaming no es obligatorio.",
      "Un stream sobre una tabla Delta falla si la tabla origen sufre UPDATE, DELETE o MERGE. `skipChangeCommits` hace que el stream ignore esos commits (los cambios no se propagan). Para propagarlos hay que leer el change feed con `readChangeFeed` y aplicarlos al destino.",
      "La disk cache solo cachea ficheros de datos Parquet, incluidas las tablas Delta. CSV, JSON y otros formatos no se benefician: conviene ingerirlos en Delta.",
      "Al leer el change feed en streaming, `maxFilesPerTrigger` y `maxBytesPerTrigger` se aplican a commits completos: las filas `update_preimage` y `update_postimage` de un mismo commit van en el mismo micro-lote."
    ] },
    { kind: "boost", d: 5, title: A3, b: [
      "Las UDF de Python se ejecutan fila a fila fuera del motor, lo que las hace lentas. Si existe una función nativa equivalente (`regexp_replace`, `when`, etc.), úsala: se ejecuta en el motor y en Photon.",
      "Databricks SQL tiene caché de resultados: una consulta idéntica devuelve el resultado guardado mientras las tablas no cambien (hasta 24 horas), sin escanear ficheros. No es la disk cache.",
      "`Trigger.AvailableNow` respeta `maxFilesPerTrigger` y `maxBytesPerTrigger` y divide un gran atraso en varios micro-lotes. `Trigger.Once` procesa todo en un único lote e ignora esos límites.",
      "Si un join multiplica las filas, mira si la clave se repite en alguno de los lados (explosión de filas): se deduplica por clave antes del join. Cambiar la estrategia de join no modifica el número de filas del resultado.",
      "Con AQE activo, `spark.sql.shuffle.partitions` es un máximo inicial: AQE fusiona en ejecución las particiones de shuffle pequeñas, por lo que la etapa puede mostrar menos tareas.",
      "Para ahorrar coste en clústeres clásicos, los workers pueden ir en spot con fallback a on-demand. El driver debe ser siempre on-demand: si se pierde, se pierde el job.",
      "Las estadísticas de data skipping cubren por defecto las primeras 32 columnas. `delta.dataSkippingStatsColumns` fija las columnas, pero solo afecta a escrituras futuras: para los ficheros existentes se ejecuta `ANALYZE TABLE t COMPUTE DELTA STATISTICS`.",
      "El broadcast automático ocurre cuando la tabla pequeña es menor que `spark.sql.autoBroadcastJoinThreshold` (10 MB por defecto). Subir el umbral por encima del tamaño de la dimensión evita cambiar cada consulta."
    ] },
    { kind: "boost", d: 2, title: I0, b: [
      "`cloudFiles.schemaHints` fija el tipo de columnas concretas, por ejemplo `'zip_code STRING'`, y el resto se sigue infiriendo. Sirve cuando la inferencia convierte en entero un código con ceros iniciales.",
      "Por defecto Auto Loader ingiere cada fichero una sola vez por ruta. Si un sistema sobrescribe ficheros con el mismo nombre, hay que poner `cloudFiles.allowOverwrites = true`, asumiendo que se reprocesan y pueden duplicar filas.",
      "En SQL de pipelines se usa `CREATE OR REFRESH STREAMING TABLE t AS SELECT * FROM STREAM read_files('/Volumes/...', format => 'json')`: la palabra `STREAM` activa la ingesta incremental con Auto Loader. Sin `STREAM`, `read_files` es una lectura batch.",
      "En modo de notificación de ficheros, un evento perdido puede dejar ficheros sin procesar. `cloudFiles.backfillInterval` (por ejemplo `1 day`) lanza backfills asíncronos periódicos que listan el directorio para garantizar la completitud."
    ] },
    { kind: "boost", d: 2, title: I1, b: [
      "Azure Event Hubs expone un endpoint compatible con Kafka: se lee con `format(\"kafka\")`, bootstrap en el puerto 9093 y autenticación `SASL_SSL`. No hay un formato `eventhubs` integrado en el runtime.",
      "En Kafka, `key` y `value` son binarios: `from_json(col(\"value\"), schema)` falla por tipo. Hay que usar `from_json(col(\"value\").cast(\"string\"), schema)`."
    ] },
    { kind: "boost", d: 2, title: I2, b: [
      "Mínimo privilegio en Lakeflow Connect: un administrador crea la conexión una vez (`CREATE CONNECTION`) y los ingenieros reciben `USE CONNECTION` sobre ella, más permisos para crear tablas en el catálogo y esquema destino. No necesitan `CREATE CONNECTION` ni `MANAGE`."
    ] },
    { kind: "boost", d: 2, title: I3, b: [
      "Un recipient abierto (Databricks-to-Open) puede tener una lista de IP permitidas: un token filtrado solo funciona desde esas direcciones. Es independiente de las listas de acceso del workspace del proveedor.",
      "Compartición por partición: `ALTER SHARE s ADD TABLE t PARTITION (country = CURRENT_RECIPIENT().country)`. Cada recipient tiene una propiedad `country` y ve solo esa partición, con un único share y sin copias."
    ] },
    { kind: "boost", d: 3, title: M0, b: [
      "`MERGE` falla con `DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE` si varias filas del origen coinciden con la misma fila del destino. Se deduplica el origen (por ejemplo con `ROW_NUMBER` o `QUALIFY`) antes del MERGE.",
      "`WHEN NOT MATCHED BY SOURCE` actúa sobre las filas del destino sin pareja en el origen, con `DELETE` o `UPDATE SET`: sirve para marcar como inactivas las filas que desaparecen de una instantánea completa. `WHEN NOT MATCHED` (BY TARGET) son filas del origen que faltan en el destino.",
      "Relleno hacia delante: `last_value(col, true) OVER (PARTITION BY k ORDER BY ts)`. El segundo argumento `true` ignora los NULL y el frame por defecto llega hasta la fila actual.",
      "`approx_count_distinct(col, rsd)` estima los valores distintos con HyperLogLog++ y error relativo `rsd`; es mucho más barato que `count(DISTINCT col)` en tablas enormes.",
      "`GROUP BY ROLLUP (a, b)` genera los niveles (a, b), (a) y el total general; `CUBE (a, b)` añade además el nivel (b). Las columnas agregadas aparecen como NULL."
    ] },
    { kind: "boost", d: 3, title: M1, b: [
      "En rutas de VARIANT los índices de array empiezan en 0, y un índice fuera de rango o un campo inexistente devuelve NULL en lugar de error: `payload:items[1].sku::string`."
    ] },
    { kind: "boost", d: 3, title: M3, b: [
      "Con varias expectativas `ON VIOLATION DROP ROW` en una tabla, se descarta la fila que incumpla cualquiera de ellas; una fila que incumple varias cuenta en las métricas de cada expectativa.",
      "En una tabla Delta normal, `ALTER TABLE t ADD CONSTRAINT c CHECK (cond)` valida los datos existentes y falla si alguna fila lo incumple; después, las escrituras que lo incumplen se rechazan. Es distinto de las expectativas de un pipeline.",
      "Para introducir una regla nueva sin perder filas, empieza con `EXPECT (cond)` sin acción (warn): conserva todas las filas y registra en el event log cuántas pasan y cuántas fallan. Después se endurece a `DROP ROW` o `FAIL UPDATE`."
    ] }
  ]
};
