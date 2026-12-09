import type { BankFile } from "./types";

const T0 = "Liquid Clustering vs. Partitioning / ZORDER";
const T1 = "Deletion vectors, Predictive Optimization y tablas gestionadas";
const T2 = "Delta cache y Change Data Feed";
const T3 = "Query Profile y diagnóstico de rendimiento";

export const BANK_S5: BankFile = {
  questions: [
    /* ---------------- Topic 0: Liquid Clustering vs. Partitioning / ZORDER ---------------- */
    {
      d: 5,
      t: T0,
      q: "A 3 TB unpartitioned Delta table has a nightly job that runs OPTIMIZE ... ZORDER BY (customer_id, product_id). Query patterns are stable, but the team wants to stop maintaining ZORDER jobs and have OPTIMIZE work incrementally. What should they do?",
      es: "Una tabla Delta de 3 TB sin particionar tiene un job nocturno con OPTIMIZE ... ZORDER BY (customer_id, product_id). Los patrones de consulta son estables, pero el equipo quiere dejar de mantener ZORDER y que OPTIMIZE trabaje de forma incremental. ¿Qué deben hacer?",
      o: [
        ["Run ALTER TABLE ... CLUSTER BY (customer_id, product_id), drop ZORDER from the job and keep a plain OPTIMIZE.", "Correcta. Las columnas del ZORDER pasan a ser claves de Liquid Clustering, y OPTIMIZE a secas agrupa de forma incremental."],
        ["Keep ZORDER and add PARTITIONED BY (customer_id) so that each nightly OPTIMIZE rewrites less data per partition.", "Particionar por una columna de alta cardinalidad crea small files, y ZORDER seguiría sin ser incremental."],
        ["Add CLUSTER BY on top of the ZORDER job so that both techniques cooperate on the same files.", "Clustering y ZORDER no son compatibles: no se pueden combinar en la misma tabla."],
        ["Convert the table to external and let Predictive Optimization run ZORDER for it.", "Predictive Optimization solo actúa sobre tablas gestionadas de Unity Catalog, y no hace falta convertir nada."]
      ],
      k: "Migrar de ZORDER a Liquid Clustering usando las mismas columnas"
    },
    {
      d: 5,
      t: T0,
      q: "What is the result of running this statement?",
      es: "¿Cuál es el resultado de ejecutar esta sentencia?",
      code: `CREATE TABLE main.sales.orders (
  a INT, b INT, c INT, d INT, e INT
) CLUSTER BY (a, b, c, d, e);`,
      o: [
        ["It fails, because Liquid Clustering accepts at most four clustering keys.", "Correcta. La documentación limita Liquid Clustering a un máximo de cuatro claves."],
        ["It succeeds and Databricks silently ignores the fifth key.", "No ignora claves en silencio: se rechaza la definición con más de cuatro."],
        ["It succeeds, but only if Predictive Optimization is enabled on the catalog.", "Predictive Optimization no cambia el límite de claves; solo lo necesita CLUSTER BY AUTO."],
        ["It fails, because clustering keys must all be of a different data type.", "No existe esa restricción de tipos; el problema es el número de claves."]
      ],
      k: "Liquid Clustering: máximo de cuatro claves"
    },
    {
      d: 5,
      t: T0,
      q: "A team has a 120-column Delta table and wants to cluster it by `region`, which is column number 74. Which requirement must hold for `region` to be an effective clustering key?",
      es: "Un equipo tiene una tabla Delta de 120 columnas y quiere agruparla por `region`, que es la columna número 74. ¿Qué requisito debe cumplirse para que `region` sea una clave de clustering eficaz?",
      o: [
        ["Statistics must exist on the column; by default Delta only collects them for the first 32 columns.", "Correcta. Las claves de clustering deben tener estadísticas, y por defecto solo se calculan en las primeras 32 columnas."],
        ["The column must be of type STRING, because Liquid Clustering only orders text values and ignores numeric columns.", "Se pueden usar muchos tipos (fechas, números, cadenas); no hay restricción a STRING."],
        ["The table must first be partitioned by `region`, so that clustering can then refine the data inside each partition.", "Clustering no se combina con particionado: es una alternativa, no un complemento."],
        ["The column must be defined as NOT NULL with a CHECK constraint, otherwise Delta skips it when choosing keys.", "No se exigen constraints; lo que se necesita son estadísticas de la columna."]
      ],
      k: "Claves de clustering necesitan estadísticas (primeras 32 columnas)"
    },
    {
      d: 5,
      t: T0,
      q: "A 200 GB events table receives about 0.4 GB of data per day and is queried with filters on `event_date` and `user_id`. A developer proposes PARTITIONED BY (event_date, user_id). What is the best layout?",
      es: "Una tabla de eventos de 200 GB recibe unos 0,4 GB al día y se consulta con filtros por `event_date` y `user_id`. Un desarrollador propone PARTITIONED BY (event_date, user_id). ¿Cuál es el mejor diseño?",
      o: [
        ["CLUSTER BY (event_date, user_id): the table is small for partitioning and user_id has high cardinality.", "Correcta. Cada partición debería tener al menos ~1 GB; con 0,4 GB al día y user_id de alta cardinalidad se crearían small files."],
        ["PARTITIONED BY (event_date) only, because daily partitions always prune well regardless of their size and avoids any extra layout work.", "Con 0,4 GB por partición quedan muy por debajo del tamaño recomendado (~1 GB), lo que genera ficheros pequeños."],
        ["PARTITIONED BY (user_id) and ZORDER BY (event_date), because user_id is the most selective filter.", "Particionar por una columna de alta cardinalidad es justo lo que hay que evitar."],
        ["No layout at all, because Delta statistics make filtering free on any table below 1 TB.", "El data skipping necesita ficheros agrupados por la columna del filtro; sin layout se lee casi todo."]
      ],
      k: "Cuándo no particionar: tamaño de partición y cardinalidad"
    },
    {
      d: 5,
      t: T0,
      q: "A data engineer runs ALTER TABLE main.sales.events CLUSTER BY NONE on a clustered table. What is the effect?",
      es: "Un ingeniero ejecuta ALTER TABLE main.sales.events CLUSTER BY NONE sobre una tabla con clustering. ¿Cuál es el efecto?",
      o: [
        ["The keys are removed so future OPTIMIZE runs ignore them; data already clustered is not rewritten.", "Correcta. NONE quita las claves de cara al futuro pero no reescribe los datos ya agrupados."],
        ["All data files are immediately rewritten in insertion order to undo the clustering that was applied.", "No se reescribe nada de forma inmediata: solo cambia la definición de la tabla."],
        ["The table is converted into a partitioned table using the previous clustering columns as partition columns.", "Quitar el clustering no crea particiones."],
        ["The statement fails, because clustering keys can only be changed to other columns, never removed.", "Sí se pueden quitar con CLUSTER BY NONE."]
      ],
      k: "CLUSTER BY NONE: quitar claves sin reescribir"
    },
    {
      d: 5,
      t: T0,
      q: "A table was clustered by (customer_id). After the access pattern changed, the team ran ALTER TABLE ... CLUSTER BY (region, event_date). Queries on old data still show poor file pruning for region. What command regroups all the existing data with the new keys?",
      es: "Una tabla estaba agrupada por (customer_id). Tras cambiar el patrón de acceso, el equipo ejecutó ALTER TABLE ... CLUSTER BY (region, event_date). Las consultas sobre datos antiguos siguen podando mal por region. ¿Qué comando reagrupa todos los datos existentes con las nuevas claves?",
      o: [
        ["OPTIMIZE main.sales.events FULL", "Correcta. FULL fuerza el reagrupado de todos los datos, incluidos ficheros agrupados con claves anteriores."],
        ["OPTIMIZE main.sales.events ZORDER BY (region, event_date)", "ZORDER no es compatible con tablas con Liquid Clustering."],
        ["REORG TABLE main.sales.events APPLY (PURGE)", "PURGE materializa deletion vectors; no reagrupa los datos por las nuevas claves."],
        ["VACUUM main.sales.events RETAIN 0 HOURS", "VACUUM borra ficheros sin referencia; no reorganiza los datos vigentes."]
      ],
      k: "OPTIMIZE FULL tras cambiar claves de clustering"
    },
    {
      d: 5,
      t: T0,
      q: "A platform team runs 150 Delta tables, each partitioned by date, with a hand-written job per table that executes OPTIMIZE ZORDER, VACUUM and ANALYZE. They want to cut maintenance effort for new workloads whose filter columns change over time. Which design reduces operational overhead the most?",
      es: "Un equipo de plataforma opera 150 tablas Delta particionadas por fecha, con un job manual por tabla que ejecuta OPTIMIZE ZORDER, VACUUM y ANALYZE. Quieren reducir el esfuerzo de mantenimiento en cargas nuevas cuyas columnas de filtro cambian con el tiempo. ¿Qué diseño reduce más la carga operativa?",
      o: [
        ["Create new managed tables with CLUSTER BY AUTO and Predictive Optimization, and retire the per-table jobs.", "Correcta. Las tablas gestionadas permiten que Predictive Optimization ejecute el mantenimiento y que las claves se adapten a la carga."],
        ["Keep the tables as they are and increase the frequency of the ZORDER jobs to hourly to keep files tidy.", "Más mantenimiento manual, no menos, y ZORDER no es incremental."],
        ["Partition the new tables by all columns used in filters, so that no clustering or compaction is needed.", "Sobreparticionado: small files y más mantenimiento."],
        ["Move the data to external tables on a dedicated storage account so that jobs can run in parallel.", "Las tablas externas quedan fuera de Predictive Optimization, así que el mantenimiento sigue siendo manual."]
      ],
      k: "Reducir mantenimiento: gestionadas + CLUSTER BY AUTO + Predictive Optimization"
    },
    {
      d: 5,
      t: T0,
      q: "A table is created with CLUSTER BY (customer_id). Later, an engineer runs the statement below. What happens?",
      es: "Se crea una tabla con CLUSTER BY (customer_id). Más tarde, un ingeniero ejecuta la sentencia siguiente. ¿Qué ocurre?",
      code: `OPTIMIZE main.sales.events ZORDER BY (customer_id);`,
      o: [
        ["It fails, because ZORDER is not supported on Liquid Clustering tables; use a plain OPTIMIZE.", "Correcta. Liquid Clustering no es compatible con ZORDER; OPTIMIZE agrupa por las claves definidas."],
        ["It succeeds and applies Z-order on top of the clustering keys for extra pruning on that column.", "No se pueden combinar: la sentencia se rechaza."],
        ["It succeeds but is silently ignored because the column is already a clustering key of the table.", "No se ignora en silencio: se produce un error."],
        ["It succeeds only if the table has deletion vectors enabled, since they store the order.", "Los deletion vectors no tienen relación con el orden de los datos."]
      ],
      k: "ZORDER no es compatible con tablas con Liquid Clustering"
    },
    {
      d: 5,
      t: T0,
      q: "A new 5 TB fact table will receive data from many concurrent writers. Its dominant filters change every quarter, and a few customers hold most of the rows. Two designs are proposed: PARTITIONED BY (event_date) plus ZORDER BY (customer_id), or CLUSTER BY (customer_id, event_date). Which choice is best and why?",
      es: "Una nueva tabla de hechos de 5 TB recibirá datos de muchos escritores concurrentes. Sus filtros dominantes cambian cada trimestre y unos pocos clientes concentran la mayoría de filas. Se proponen dos diseños: PARTITIONED BY (event_date) más ZORDER BY (customer_id), o CLUSTER BY (customer_id, event_date). ¿Cuál es mejor y por qué?",
      o: [
        ["CLUSTER BY, since keys can change without rewriting the table and it suits skewed data and concurrent writes.", "Correcta. Estos son los casos de uso recomendados: datos sesgados, escrituras concurrentes y patrones de acceso cambiantes."],
        ["Partitioning plus ZORDER, because partitions give stronger isolation between concurrent writers than clustering.", "Las particiones no ofrecen aquí ventaja; cambiar la clave obligaría además a reescribir la tabla."],
        ["Partitioning plus ZORDER, because ZORDER is incremental and only rewrites newly ingested files.", "ZORDER no es incremental; es una propiedad de Liquid Clustering."],
        ["Both are equivalent, because the engine converts partitioning into clustering internally on managed tables.", "No es equivalente: son mecanismos distintos y no se combinan."]
      ],
      k: "Liquid Clustering para datos sesgados, concurrencia y filtros cambiantes"
    },

    /* ---------------- Topic 1: Deletion vectors, Predictive Optimization y tablas gestionadas ---------------- */
    {
      d: 5,
      t: T1,
      q: "A nightly MERGE updates about 0.1% of the rows of a 2 TB Delta table, but each run rewrites hundreds of large Parquet files and takes hours. Which table feature reduces this write amplification?",
      es: "Un MERGE nocturno actualiza alrededor del 0,1% de las filas de una tabla Delta de 2 TB, pero cada ejecución reescribe cientos de ficheros Parquet grandes y tarda horas. ¿Qué característica de la tabla reduce esa amplificación de escritura?",
      o: [
        ["Deletion vectors, which mark changed rows instead of rewriting whole Parquet files.", "Correcta. Con deletion vectors, MERGE/UPDATE/DELETE marcan filas sin reescribir el Parquet."],
        ["Change Data Feed, which stores row changes in a separate feed and avoids rewriting files.", "CDF registra los cambios para consumo posterior; los ficheros se siguen reescribiendo."],
        ["The disk cache, which keeps the modified Parquet files in the SSD of the workers.", "La disk cache acelera lecturas, no reduce lo que escribe el MERGE."],
        ["Partitioning the table by every column in the MERGE condition, so each run touches fewer files.", "Genera muchas particiones diminutas y no evita reescribir ficheros."]
      ],
      k: "Deletion vectors reducen la amplificación de escritura"
    },
    {
      d: 5,
      t: T1,
      q: "After enabling deletion vectors on a table, a partner application that reads it with an old Delta Lake library starts failing. What is the most likely reason?",
      es: "Tras activar deletion vectors en una tabla, una aplicación de un socio que la lee con una librería antigua de Delta Lake empieza a fallar. ¿Cuál es la razón más probable?",
      o: [
        ["It upgrades the table protocol, so readers without support for the feature cannot read the table.", "Correcta. La función sube el protocolo de la tabla; los clientes sin soporte no pueden leerla."],
        ["Deletion vectors encrypt the Parquet files, and the old library has no key to decrypt the stored data.", "No cifran nada: solo guardan qué filas están marcadas como borradas."],
        ["Deletion vectors convert the table to a managed table, which external readers cannot access.", "La característica no cambia el tipo de tabla."],
        ["The old library requires OPTIMIZE to run before it can read any table that contains deletion vectors.", "OPTIMIZE no cambia el protocolo ni resuelve la incompatibilidad del lector."]
      ],
      k: "Deletion vectors suben el protocolo: lectores antiguos fallan"
    },
    {
      d: 5,
      t: T1,
      q: "Predictive Optimization must run on every current and future table of the schema main.finance, without changing the behavior of the rest of the catalog main. Which statement does that?",
      es: "Predictive Optimization debe ejecutarse en todas las tablas actuales y futuras del esquema main.finance, sin cambiar el comportamiento del resto del catálogo main. ¿Qué sentencia lo consigue?",
      o: [
        ["ALTER SCHEMA main.finance ENABLE PREDICTIVE OPTIMIZATION", "Correcta. Se habilita a nivel de esquema y las tablas del esquema heredan la configuración."],
        ["ALTER CATALOG main ENABLE PREDICTIVE OPTIMIZATION", "Afecta a todo el catálogo, no solo al esquema pedido."],
        ["spark.conf.set(\"spark.databricks.delta.autoCompact.enabled\", \"true\") in each notebook", "Auto compaction es otra función de la sesión; no activa Predictive Optimization."],
        ["ALTER TABLE main.finance.* SET TBLPROPERTIES ('delta.predictiveOptimization' = true)", "Esa propiedad y el comodín no existen: se activa con ENABLE PREDICTIVE OPTIMIZATION."]
      ],
      k: "Activar Predictive Optimization a nivel de esquema"
    },
    {
      d: 5,
      t: T1,
      q: "An administrator wants to see which tables Predictive Optimization optimized or vacuumed over the last week, across the whole metastore. Where should they look?",
      es: "Un administrador quiere ver qué tablas ha optimizado o limpiado con VACUUM Predictive Optimization durante la última semana, en todo el metastore. ¿Dónde debe mirar?",
      o: [
        ["The system table system.storage.predictive_optimization_operations_history.", "Correcta. Esa tabla del sistema registra las operaciones que ejecuta Predictive Optimization."],
        ["The system table system.access.audit, filtering by the table securable.", "Es el registro de auditoría de acceso y acciones, no el historial de mantenimiento."],
        ["DESCRIBE DETAIL on the catalog, which lists operations of all its tables.", "DESCRIBE DETAIL describe una tabla concreta, no un historial para todo el metastore."],
        ["The Spark UI of the SQL warehouse, in the Jobs tab.", "El mantenimiento automático no aparece como jobs de un warehouse concreto."]
      ],
      k: "Historial de Predictive Optimization en system.storage"
    },
    {
      d: 5,
      t: T1,
      q: "A catalog has Predictive Optimization enabled, yet a team notices that a table created over a cloud storage path with CREATE EXTERNAL TABLE is never vacuumed or compacted automatically. Why?",
      es: "Un catálogo tiene Predictive Optimization habilitado, pero un equipo nota que una tabla creada sobre una ruta de almacenamiento con CREATE EXTERNAL TABLE nunca se compacta ni se limpia automáticamente. ¿Por qué?",
      o: [
        ["Predictive Optimization only operates on managed Unity Catalog tables, so external tables are excluded.", "Correcta. Las tablas externas quedan fuera; hay que usar tablas gestionadas o programar el mantenimiento."],
        ["External tables require a separate cluster policy with the property delta.autoOptimize.predictive on each cluster.", "No existe esa política ni propiedad."],
        ["Predictive Optimization only runs on tables smaller than 1 TB, and external tables are usually larger.", "No hay un límite de 1 TB; el criterio es que la tabla sea gestionada."],
        ["Predictive Optimization starts only after the table has deletion vectors enabled.", "No depende de los deletion vectors."]
      ],
      k: "Predictive Optimization no cubre tablas externas"
    },
    {
      d: 5,
      t: T1,
      q: "A GDPR request requires deleting a customer from a table that uses deletion vectors, so that the rows are physically gone from the current data files and, later, from the old files too. Which sequence achieves this?",
      es: "Una solicitud GDPR exige borrar a un cliente de una tabla con deletion vectors, de modo que las filas desaparezcan físicamente de los ficheros actuales y, más tarde, también de los antiguos. ¿Qué secuencia lo consigue?",
      o: [
        ["DELETE the rows, run REORG TABLE ... APPLY (PURGE), then VACUUM after the retention period.", "Correcta. PURGE reescribe los ficheros con filas marcadas y VACUUM elimina después los ficheros antiguos."],
        ["DELETE the rows and run ANALYZE TABLE so that the table statistics and file metadata no longer include them.", "ANALYZE recoge estadísticas y no borra datos."],
        ["DELETE the rows and rely on the deletion vectors, which already remove them from storage.", "Los vectores solo los marcan: los datos siguen físicamente en los ficheros."],
        ["DELETE the rows and run OPTIMIZE ZORDER, which always rewrites every file that has vectors.", "OPTIMIZE no garantiza rewrite de todos los ficheros con vectores, y ZORDER no es el mecanismo."]
      ],
      k: "Borrado físico con deletion vectors: REORG PURGE y VACUUM"
    },
    {
      d: 5,
      t: T1,
      q: "After running OPTIMIZE on a table with deletion vectors, DESCRIBE DETAIL still reports some files that carry deletion vectors. What explains this, and what forces a rewrite of every affected file?",
      es: "Tras ejecutar OPTIMIZE en una tabla con deletion vectors, DESCRIBE DETAIL sigue mostrando algunos ficheros con deletion vectors. ¿Qué lo explica y qué fuerza la reescritura de todos los ficheros afectados?",
      o: [
        ["OPTIMIZE rewrites only candidate files; REORG ... APPLY (PURGE) rewrites all files with soft-deleted rows.", "Correcta. La compactación no garantiza aplicar todos los vectores; PURGE sí reescribe todos los ficheros afectados."],
        ["OPTIMIZE never touches files that carry vectors; only VACUUM can apply them to the underlying Parquet files.", "OPTIMIZE sí puede reescribirlos, y VACUUM no materializa vectores."],
        ["The vectors remain because Predictive Optimization locks the files; disable it and run OPTIMIZE again.", "Predictive Optimization no bloquea ficheros."],
        ["The vectors remain until the next MERGE, which always cleans them as a side effect.", "MERGE añade vectores; no es el mecanismo para materializarlos."]
      ],
      k: "OPTIMIZE no garantiza materializar todos los vectores; PURGE sí"
    },
    {
      d: 5,
      t: T1,
      q: "A data engineer must explain why moving a set of Delta tables from external storage paths to Unity Catalog managed tables reduces operational overhead. Which statement is accurate?",
      es: "Un ingeniero debe explicar por qué mover un conjunto de tablas Delta desde rutas de almacenamiento externas a tablas gestionadas de Unity Catalog reduce la carga operativa. ¿Qué afirmación es correcta?",
      o: [
        ["Databricks manages storage and lifecycle, and Predictive Optimization runs maintenance without per-table jobs.", "Correcta. Las tablas gestionadas ceden el almacenamiento y permiten el mantenimiento automático."],
        ["Managed tables ignore the VACUUM retention threshold, so old files are deleted immediately without any job on the managed storage.", "VACUUM y su retención siguen aplicando; lo que cambia es quién lo programa."],
        ["Managed tables store data in the legacy DBFS root, which is faster than cloud object storage for every query.", "Las tablas gestionadas de UC usan el almacenamiento gestionado de UC, no DBFS root."],
        ["Managed tables remove the need for clustering keys because Databricks always picks them automatically.", "Las claves automáticas requieren CLUSTER BY AUTO; no se aplican por defecto."]
      ],
      k: "Tablas gestionadas de UC reducen la carga operativa"
    },
    {
      d: 5,
      t: T1,
      q: "A 6 TB customer table receives frequent small MERGE changes that touch rows scattered across many files, and analysts mostly filter by customer_id. Which combination best fits this access pattern?",
      es: "Una tabla de clientes de 6 TB recibe frecuentes MERGE pequeños que tocan filas dispersas en muchos ficheros, y los analistas filtran sobre todo por customer_id. ¿Qué combinación encaja mejor con este patrón de acceso?",
      o: [
        ["Deletion vectors for the MERGE writes plus Liquid Clustering on customer_id for selective reads.", "Correcta. Los vectores abaratan las escrituras dispersas y el clustering agrupa por la clave del filtro."],
        ["Partitioning by customer_id with auto compaction, so that each customer gets its own folder of files.", "Alta cardinalidad: millones de particiones pequeñas."],
        ["Change Data Feed only, because it avoids rewriting files by tracking changes separately.", "CDF no evita reescrituras ni mejora la lectura selectiva."],
        ["The disk cache only, because repeated MERGE operations always hit the same cached files.", "La caché acelera lecturas repetidas; no reduce la reescritura ni agrupa los datos."]
      ],
      k: "Elegir técnica: deletion vectors más Liquid Clustering"
    },

    /* ---------------- Topic 2: Delta cache y Change Data Feed ---------------- */
    {
      d: 5,
      t: T2,
      q: "Which statement about the Delta (disk) cache is correct?",
      es: "¿Qué afirmación sobre la Delta cache (disk cache) es correcta?",
      o: [
        ["It keeps local copies of remote Parquet files on worker storage and fills automatically on first read.", "Correcta. Se llena sola al leer ficheros remotos y sirve las lecturas posteriores desde el disco local."],
        ["It must be triggered with df.cache() and stores the DataFrame blocks in the memory of the executors.", "Eso describe la caché de Spark, que es en memoria y manual."],
        ["It is a result cache at the driver that stores query results for identical SQL texts.", "No es una caché de resultados: guarda ficheros de datos en los workers."],
        ["It stores the Delta transaction log in the driver memory to speed up table listing and planning.", "Cachea ficheros de datos, no el log del driver."]
      ],
      k: "Disk cache: qué guarda y cómo se llena"
    },
    {
      d: 5,
      t: T2,
      q: "Which workload benefits the most from the disk cache on an SSD-backed cluster?",
      es: "¿Qué carga se beneficia más de la disk cache en un clúster con SSD?",
      o: [
        ["Interactive dashboards that repeatedly scan the same hot Delta files all day.", "Correcta. La disk cache acelera las lecturas repetidas de los mismos ficheros."],
        ["A nightly batch job that reads each file of a 5 TB table exactly once and then discards it.", "Cada fichero se lee una vez: no hay relecturas que aprovechar."],
        ["A streaming job that only appends new records and never reads old files again.", "Solo escribe datos nuevos; no relee ficheros."],
        ["A job that overwrites the whole target table on every run without reading it.", "La escritura no se acelera con la caché de lectura."]
      ],
      k: "Disk cache beneficia lecturas repetidas"
    },
    {
      d: 5,
      t: T2,
      q: "A cluster with SSD workers is restarted at 8 AM. The first dashboard query is as slow as on the first day, and the following ones are fast again. What explains this?",
      es: "Un clúster con workers SSD se reinicia a las 8:00. La primera consulta del dashboard es tan lenta como el primer día y las siguientes vuelven a ser rápidas. ¿Qué lo explica?",
      o: [
        ["The disk cache is local to the workers, so it is lost on restart and refilled on first read.", "Correcta. Los datos cacheados son locales a cada worker y se pierden al reiniciar el clúster."],
        ["The Delta log must be rebuilt from scratch after every restart, which takes the whole first query.", "El log no se reconstruye desde cero en cada reinicio."],
        ["Photon needs a warm-up run that compiles the whole table into native code before it is fast.", "Photon no compila las tablas; no explica la diferencia."],
        ["Unity Catalog revokes the cached permissions at restart and rebuilds them for every table.", "La caché de permisos no es la que acelera la lectura de datos."]
      ],
      k: "La disk cache es local al worker y se pierde al reiniciar"
    },
    {
      d: 5,
      t: T2,
      q: "A table has Change Data Feed enabled from creation. These operations were run in order: version 1 INSERT (1,'a') and (2,'b'); version 2 UPDATE the name of id 2 to 'b2'; version 3 DELETE id 1. What does table_changes('t', 2) return?",
      es: "Una tabla tiene Change Data Feed activado desde su creación. Se ejecutaron en orden: versión 1 INSERT (1,'a') y (2,'b'); versión 2 UPDATE del nombre del id 2 a 'b2'; versión 3 DELETE del id 1. ¿Qué devuelve table_changes('t', 2)?",
      o: [
        ["Three rows: (2,'b') update_preimage and (2,'b2') update_postimage at v2, and (1,'a') delete at v3.", "Correcta. Desde la versión 2 inclusive: pre y postimagen del UPDATE, más el delete de la versión 3."],
        ["Two rows: (2,'b2') update_postimage at version 2 and (1,'a') delete at version 3.", "Faltaría la fila update_preimage, que el feed también registra."],
        ["Four rows: the two original inserts plus the update_postimage and the delete.", "La versión 1 queda fuera: el rango empieza en la 2."],
        ["Three rows: (2,'b2') insert at version 2, (1,'a') delete at version 3 and (2,'b') delete at version 2.", "Un UPDATE no se registra como insert más delete, sino como preimagen y postimagen."]
      ],
      k: "Leer table_changes: update_preimage y update_postimage"
    },
    {
      d: 5,
      t: T2,
      q: "A nightly job compares a full snapshot of a 4 TB silver table against yesterday's copy to detect updates and deletes before loading gold. Which change reduces its cost and exposes row-level updates and deletes directly?",
      es: "Un job nocturno compara una instantánea completa de una tabla silver de 4 TB con la copia de ayer para detectar updates y deletes antes de cargar gold. ¿Qué cambio reduce su coste y expone directamente los updates y deletes a nivel de fila?",
      o: [
        ["Enable Change Data Feed on silver and read only the changes since the last processed version.", "Correcta. CDF expone cambios por fila (insert, update, delete) evitando comparar instantáneas completas."],
        ["Enable deletion vectors on silver so that downstream jobs can read the deleted row markers from the log files.", "Los vectores son un detalle interno de almacenamiento, no una API de cambios para consumidores."],
        ["Run OPTIMIZE on silver before the comparison so that the files are easier to diff.", "Compactar no hace la comparación incremental."],
        ["Use df.cache() on both snapshots to avoid reading them from storage twice.", "Cachear reduce relecturas, pero sigue comparando 4 TB completos."]
      ],
      k: "CDF para procesamiento incremental de cambios por fila"
    },
    {
      d: 5,
      t: T2,
      q: "A compliance team wants to use Change Data Feed on a customer table as the permanent 3-year audit trail of every change. After the weekly VACUUM, old changes can no longer be read. What is the correct design?",
      es: "Un equipo de cumplimiento quiere usar Change Data Feed de una tabla de clientes como registro de auditoría permanente de 3 años. Tras el VACUUM semanal, los cambios antiguos ya no se pueden leer. ¿Cuál es el diseño correcto?",
      o: [
        ["Read the change feed incrementally into a separate audit table, since CDF is not a permanent record.", "Correcta. El CDF es transitorio y sujeto a retención; el histórico debe archivarse en otra tabla."],
        ["Set the VACUUM retention to 3 years on the source table and keep running the weekly VACUUM job.", "Mantener ficheros tanto tiempo encarece el almacenamiento, y el CDF sigue sin diseñarse como registro permanente."],
        ["Enable deletion vectors so that every deleted row remains stored in the change feed.", "Los vectores no archivan cambios."],
        ["Switch to df.cache() of the change feed so that it survives the VACUUM in executor memory across runs.", "La caché en memoria no es persistente ni apta para auditoría."]
      ],
      k: "CDF no es un registro permanente: archiva los cambios"
    },
    {
      d: 5,
      t: T2,
      q: "An engineer renames a column of a table that has Change Data Feed enabled, and then reads the changes for a version range that spans the rename. What happens?",
      es: "Un ingeniero renombra una columna de una tabla con Change Data Feed activado y después lee los cambios de un rango de versiones que incluye el renombrado. ¿Qué ocurre?",
      o: [
        ["The read fails, because non-additive schema changes such as renames or drops block ranges that include them.", "Correcta. Los cambios de esquema no aditivos impiden leer rangos que los incluyen; hay que dividir el rango."],
        ["The read succeeds and returns the old column name in all rows of the range, ignoring the rename event.", "No hay tal traducción: el rango se rechaza."],
        ["The read succeeds and adds a new `_schema_version` column to resolve the rename automatically.", "Esa columna no existe; las columnas de metadatos son tres."],
        ["The read succeeds, but it only returns the rows whose _change_type is 'insert' or 'delete'.", "No se filtra por tipo de cambio: el problema es el esquema."]
      ],
      k: "CDF: cambios de esquema no aditivos bloquean la lectura"
    },
    {
      d: 5,
      t: T2,
      q: "A job reads the change feed of silver.customers as a stream and must skip the initial snapshot, processing only changes from version 120 on. Which approach does it?",
      es: "Un job lee el change feed de silver.customers en streaming y debe omitir la instantánea inicial, procesando solo los cambios desde la versión 120. ¿Qué enfoque lo hace?",
      o: [
        ["Set the startingVersion option to 120 together with readChangeFeed = true.", "Correcta. startingVersion indica desde qué versión leer el feed en lugar de arrancar con la instantánea."],
        ["Set skipChangeCommits = true, which skips every commit older than version 120.", "skipChangeCommits ignora commits que modifican datos existentes; no fija una versión de inicio."],
        ["Call table_changes() inside foreachBatch and ignore the stream checkpoint.", "No es la forma de fijar el punto de arranque de un stream."],
        ["Run VACUUM with a retention that removes versions older than 120 before starting.", "VACUUM no define desde dónde arranca la lectura y puede romper time travel."]
      ],
      k: "Streaming sobre CDF con startingVersion"
    },
    {
      d: 5,
      t: T2,
      q: "A team enables legacy Change Data Feed (delta.enableChangeDataFeed = true) on an append-only ingestion table that never runs UPDATE or DELETE. What is the expected storage impact from CDF?",
      es: "Un equipo activa el Change Data Feed clásico (delta.enableChangeDataFeed = true) en una tabla de ingesta append-only que nunca ejecuta UPDATE ni DELETE. ¿Cuál es el impacto esperado en almacenamiento por el CDF?",
      o: [
        ["Negligible: insert-only operations produce no separate change files, as the feed comes from the log.", "Correcta. Los inserts puros no generan ficheros de cambios aparte."],
        ["It doubles the storage, because every inserted row is also written as a separate change record.", "No se duplican los inserts: se derivan del log."],
        ["It forces a full rewrite of the table every night in order to build the feed columns.", "No se reescribe la tabla para construir el feed."],
        ["It is not possible, because Change Data Feed cannot be enabled on tables that have no updates.", "Se puede activar en cualquier tabla Delta."]
      ],
      k: "CDF en tablas append-only: impacto de almacenamiento"
    },

    /* ---------------- Topic 3: Query Profile y diagnóstico de rendimiento ---------------- */
    {
      d: 5,
      t: T3,
      q: "In the Spark UI, a shuffle stage shows 400 tasks of similar duration, all with a large 'Spill (disk)' value, and no task is much larger than the median. What is the best first fix?",
      es: "En la Spark UI, una etapa de shuffle muestra 400 tareas de duración similar, todas con un valor alto de 'Spill (disk)', y ninguna es mucho mayor que la mediana. ¿Cuál es la mejor primera corrección?",
      o: [
        ["Increase shuffle partitions or use workers with more memory, so each task holds less data in memory.", "Correcta. El spill generalizado sin skew indica que cada tarea maneja demasiados datos para su memoria."],
        ["Apply salting to the join key to spread the hot keys across several tasks and balance the stage.", "El salting corrige skew; aquí las tareas están equilibradas."],
        ["Add a BROADCAST hint to the larger table of the join so that it fits in memory.", "Difundir la tabla grande agravaría el problema de memoria."],
        ["Enable the disk cache so that the shuffle data is read faster from the local SSD of each node.", "La disk cache acelera lecturas de ficheros, no el volumen de shuffle por tarea."]
      ],
      k: "Spill uniforme: más particiones o memoria"
    },
    {
      d: 5,
      t: T3,
      q: "A table is clustered by customer_id. A dashboard query with WHERE region = 'EU' has a Query Profile scan node showing almost no files pruned. What is the most likely cause and fix?",
      es: "Una tabla está agrupada por customer_id. Una consulta de dashboard con WHERE region = 'EU' muestra en el nodo de scan del Query Profile casi ningún fichero podado. ¿Cuál es la causa más probable y la solución?",
      o: [
        ["Files are not grouped by region, so min/max ranges overlap; add region to the clustering keys and optimize.", "Correcta. El skipping solo funciona si los ficheros tienen rangos disjuntos en la columna del filtro."],
        ["The query needs a larger SQL warehouse, since the number of files pruned depends on the compute size.", "El tamaño del warehouse no cambia cuántos ficheros se descartan."],
        ["The table needs deletion vectors, which add per-file filters on the region column for pruning.", "Los vectores marcan filas borradas; no mejoran el pruning por región."],
        ["The query should use CACHE TABLE first, so that the filter is applied in memory.", "La caché no afecta al pruning de ficheros."]
      ],
      k: "Sin pruning: la columna del filtro no está en las claves"
    },
    {
      d: 5,
      t: T3,
      q: "A Query Profile for a 40 GB table shows the scan node reading 120,000 files, with most of the time spent in the scan and an average file size of 300 KB. What should the engineer do?",
      es: "Un Query Profile de una tabla de 40 GB muestra el nodo de scan leyendo 120.000 ficheros, con la mayor parte del tiempo en el scan y un tamaño medio de fichero de 300 KB. ¿Qué debe hacer el ingeniero?",
      o: [
        ["Compact the table with OPTIMIZE (or Predictive Optimization) and fix the writer producing tiny files.", "Correcta. Muchos ficheros diminutos dominan el coste del scan; la compactación los agrupa."],
        ["Raise spark.sql.autoBroadcastJoinThreshold so that the table scan is replaced by a broadcast exchange.", "Ese parámetro afecta a joins, no a cuántos ficheros se leen."],
        ["Increase spark.sql.shuffle.partitions to 10,000 to parallelize the file opens.", "Las particiones de shuffle no reducen el número de ficheros del scan."],
        ["Add ZORDER BY on all columns so that each small file contains more distinct values.", "ZORDER no fusiona ficheros pequeños de forma útil y no es el arreglo para este síntoma."]
      ],
      k: "Small files en el scan: OPTIMIZE o Predictive Optimization"
    },
    {
      d: 5,
      t: T3,
      q: "A job joins a 2 TB fact table with a 30 GB lookup table. A developer added a BROADCAST hint on the lookup, and executors now fail with out-of-memory errors. What is the best action?",
      es: "Un job une una tabla de hechos de 2 TB con una tabla de consulta de 30 GB. Un desarrollador añadió un hint BROADCAST sobre la de consulta y ahora los executors fallan por falta de memoria. ¿Cuál es la mejor acción?",
      o: [
        ["Remove the hint, or filter and project the lookup table until it is small enough to broadcast.", "Correcta. Solo conviene difundir tablas pequeñas; una de 30 GB no cabe en cada executor."],
        ["Broadcast the fact table instead, since it is the one that causes the large shuffle in the plan.", "2 TB no caben en memoria; es peor."],
        ["Set spark.sql.autoBroadcastJoinThreshold to -1 and keep the BROADCAST hint in the query.", "El hint explícito sigue difundiendo la tabla aunque se desactive el umbral automático."],
        ["Increase the driver memory so that it can hold the broadcast table for all executors.", "La difusión se materializa en los executors, y el driver también acumula; no resuelve el OOM de los executors."]
      ],
      k: "Broadcast solo para tablas pequeñas"
    },
    {
      d: 5,
      t: T3,
      q: "What does this query ask the optimizer to do?",
      es: "¿Qué le pide esta consulta al optimizador?",
      code: `SELECT /*+ BROADCAST(d) */ f.order_id, d.region_name
FROM sales_fact f
JOIN dim_region d ON f.region_id = d.region_id;`,
      o: [
        ["Copy dim_region to every executor for a broadcast hash join, avoiding a shuffle of sales_fact.", "Correcta. El hint BROADCAST sobre d difunde esa tabla y evita el shuffle de la grande."],
        ["Cache dim_region on disk of the driver and stream sales_fact through it in a single task.", "No funciona así: la tabla se envía a los executors."],
        ["Force a sort-merge join between both tables so that they are sorted by region_id before joining.", "El hint pide lo contrario: evitar el sort-merge."],
        ["Broadcast sales_fact, because the hint applies to the left side of the join by default.", "El hint se aplica a la tabla indicada entre paréntesis, d."]
      ],
      k: "Hint BROADCAST y broadcast hash join"
    },
    {
      d: 5,
      t: T3,
      q: "A join stage has one task that takes 40 minutes while the median task takes 20 seconds. The profile shows that about 60% of the rows of the large table have a NULL join key, and the join is an inner join. What is the simplest fix?",
      es: "Una etapa de join tiene una tarea que tarda 40 minutos mientras la mediana es de 20 segundos. El perfil muestra que cerca del 60% de las filas de la tabla grande tienen la clave de join NULL, y es un inner join. ¿Cuál es la corrección más simple?",
      o: [
        ["Filter out the NULL-key rows before the join, since they never match in an inner join.", "Correcta. Todos los NULL van a una sola partición; en un inner join no producen coincidencias."],
        ["Increase spark.sql.shuffle.partitions so that the NULL key is split across many more tasks.", "Un mismo valor de clave siempre cae en la misma partición, sin importar su número."],
        ["Use coalesce(1) before the join so that a single task processes all the data in order.", "Concentra aún más trabajo en una sola tarea."],
        ["Change the join into a cross join and apply the key condition as a filter afterwards.", "Genera un producto cartesiano enorme."]
      ],
      k: "Skew por claves NULL en joins"
    },
    {
      d: 5,
      t: T3,
      q: "A query filters a table clustered by customer_name using the predicate below. The Query Profile shows that no files were pruned. Why?",
      es: "Una consulta filtra una tabla agrupada por customer_name con el predicado siguiente. El Query Profile muestra que no se podó ningún fichero. ¿Por qué?",
      code: `WHERE customer_name LIKE '%smith'`,
      o: [
        ["A leading wildcard cannot be compared with each file's min/max values, so no file can be excluded.", "Correcta. Las estadísticas min/max solo ayudan con predicados que acotan el inicio del valor."],
        ["LIKE predicates are never supported by data skipping on Delta tables, so every LIKE causes a full scan.", "LIKE con prefijo fijo sí puede aprovechar el skipping."],
        ["The table needs a partition on customer_name for LIKE to prune files.", "Particionar por un nombre es alta cardinalidad y no resuelve el comodín inicial."],
        ["Statistics are only collected for numeric columns, so a text column never prunes files.", "También se recopilan estadísticas de columnas de texto."]
      ],
      k: "Comodín inicial en LIKE impide el data skipping"
    },
    {
      d: 5,
      t: T3,
      q: "A team moves a notebook job to serverless compute and cannot find the Spark UI Stages tab to analyze a slow join. What should they use to find shuffle and join bottlenecks?",
      es: "Un equipo mueve un job de notebook a cómputo serverless y no encuentra la pestaña Stages de la Spark UI para analizar un join lento. ¿Qué deben usar para encontrar cuellos de botella de shuffle y joins?",
      o: [
        ["The Query Profile of the statement, which shows operators, join strategy and spill.", "Correcta. En serverless se usa el Query Profile, que ofrece el detalle por operador."],
        ["The driver logs of the cluster, since the Spark UI is replaced by log files only.", "No hay clúster propio cuyo driver inspeccionar, y los logs no sustituyen al perfil por operador."],
        ["DESCRIBE HISTORY of the tables, which lists the join strategy of each run.", "DESCRIBE HISTORY recoge operaciones de la tabla, no planes de ejecución."],
        ["The Ganglia metrics page, which exposes shuffle size per stage on serverless.", "Ganglia es de clústeres clásicos y no aplica en serverless."]
      ],
      k: "Serverless: diagnosticar con Query Profile"
    },
    {
      d: 5,
      t: T3,
      q: "A query on a large table clustered by event_ts uses the filter below, and the Query Profile shows that every file is read. Which rewrite lets Delta skip files?",
      es: "Una consulta sobre una tabla grande agrupada por event_ts usa el filtro siguiente, y el Query Profile muestra que se leen todos los ficheros. ¿Qué reescritura permite a Delta omitir ficheros?",
      code: `WHERE year(event_ts) = 2026`,
      o: [
        ["WHERE event_ts >= '2026-01-01' AND event_ts < '2027-01-01'", "Correcta. Un rango directo sobre la columna permite comparar con las estadísticas min/max de cada fichero."],
        ["WHERE CAST(year(event_ts) AS STRING) = '2026'", "Añade otra función sobre la columna; sigue impidiendo el uso de estadísticas."],
        ["WHERE event_ts IS NOT NULL AND year(event_ts) = 2026", "El predicado IS NOT NULL no cambia que la función oculta la columna a las estadísticas."],
        ["The same filter on a larger SQL warehouse", "Más cómputo para leer los mismos ficheros: no habilita el pruning."]
      ],
      k: "Reescribir funciones sobre la columna del filtro como rangos"
    }
  ],
  extras: [
    {
      kind: "boost",
      d: 5,
      title: T0,
      b: [
        "Liquid Clustering admite como máximo cuatro claves, y deben tener estadísticas (por defecto Delta las calcula en las primeras 32 columnas). Ejemplo: una clave en la columna 74 de una tabla ancha no sirve sin ajustar las estadísticas.",
        "`ALTER TABLE t CLUSTER BY NONE` quita las claves sin reescribir lo ya agrupado. `OPTIMIZE t FULL` reagrupa todos los datos con las claves actuales. Si migras desde ZORDER, usa las columnas del ZORDER como claves."
      ]
    },
    {
      kind: "boost",
      d: 5,
      title: T1,
      b: [
        "Activar deletion vectors sube el protocolo de la tabla: lectores sin soporte (por ejemplo, librerías Delta antiguas) dejan de poder leerla. OPTIMIZE no garantiza materializar todos los vectores; `REORG TABLE t APPLY (PURGE)` sí reescribe todos los ficheros afectados.",
        "Para un borrado físico (GDPR): `DELETE`, luego `REORG TABLE t APPLY (PURGE)` y por último `VACUUM` pasada la retención.",
        "Predictive Optimization se activa por catálogo, esquema o tabla con `ALTER ... ENABLE | DISABLE | INHERIT PREDICTIVE OPTIMIZATION`, y su historial está en `system.storage.predictive_optimization_operations_history`. No actúa sobre tablas externas."
      ]
    },
    {
      kind: "boost",
      d: 5,
      title: T2,
      b: [
        "La disk cache vive en el almacenamiento local de cada worker: solo ayuda en lecturas repetidas y se pierde al reiniciar el clúster o por LRU.",
        "El CDF no es un registro permanente: sus cambios caducan con la retención y el VACUUM, así que para auditoría hay que copiarlos a otra tabla. Los cambios de esquema no aditivos (renombrar o borrar columnas) bloquean la lectura de rangos que los incluyen. Las operaciones solo insert no generan ficheros de cambios aparte.",
        "En streaming, `readChangeFeed` empieza con la instantánea como inserts; con `startingVersion` (o `startingTimestamp`) empiezas desde la versión que elijas."
      ]
    },
    {
      kind: "boost",
      d: 5,
      title: T3,
      b: [
        "Más patrones síntoma, causa y solución. Spill con tareas equilibradas: más particiones de shuffle o más memoria (el salting es para skew). Una tarea enorme con clave NULL en un inner join: filtra los NULL antes. Miles de ficheros diminutos en el scan: OPTIMIZE o Predictive Optimization.",
        "`LIKE '%texto'` (comodín inicial) impide el data skipping. Difundir una tabla grande con `BROADCAST` provoca errores de memoria: solo para tablas pequeñas. En serverless no hay Spark UI: usa el Query Profile."
      ]
    }
  ]
};
