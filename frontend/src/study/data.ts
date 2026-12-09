// Data Engineer Professional study kit: exam domains, the question bank, notes per domain, the
// 21-day plan, labs and sources. Copied as is from the original single-file simulator; the app
// around it is study/main.tsx. Original practice questions, not taken from the real exam.

/** n: section number; en/es: its name; w: weight in the exam (%); q: questions in a full exam. */
export type Domain = { n: number; en: string; es: string; w: number; q: number };

/** d: domain; q: stem (English, as in the exam); es: its translation; code: an optional snippet;
 * o: options as [text, why], the first one is always the right answer (shuffled per session);
 * k: the concept it tests. */
export type Question = { d: number; q: string; es: string; code?: string; o: [string, string][]; k: string };

/** t: title; s: docs search term; b: key points (`code` between backticks); c: a snippet;
 * x: exam traps; l: links as [label, docs path or URL]. Practice for each topic (checks,
 * challenges, an experiment, diagrams) lives in ./practice, keyed by the title. */
export type Topic = { t: string; s: string; b: string[]; c?: string; x?: string[]; l: [string, string][] };

export const DOM: Domain[] = [
{n:0,en:"Foundations (Associate level)",es:"Fase 0: fundamentos de nivel Associate",w:0,q:0},
{n:1,en:"Developing Code for Data Processing using Python and SQL",es:"Desarrollo de código (Python y SQL)",w:23,q:14},
{n:2,en:"Data Ingestion & Acquisition",es:"Ingesta y adquisición de datos",w:12,q:7},
{n:3,en:"Data Manipulation",es:"Manipulación de datos",w:12,q:7},
{n:4,en:"Monitoring and Alerting",es:"Monitorización y alertas",w:10,q:6},
{n:5,en:"Cost & Performance Optimization",es:"Optimización de coste y rendimiento",w:15,q:9},
{n:6,en:"Ensuring Data Security and Compliance",es:"Seguridad y cumplimiento",w:8,q:5},
{n:7,en:"Data Governance",es:"Gobierno del dato",w:5,q:3},
{n:8,en:"Debugging and Deploying",es:"Depuración y despliegue",w:10,q:6},
{n:9,en:"Data Modeling",es:"Modelado de datos",w:5,q:3}];

/* ======================= BANCO DE 60 PREGUNTAS =======================
   o[0] es siempre la correcta en los datos; las opciones se barajan en cada sesión. */
export const Q: Question[] = [
/* ---------- S1 · Developing Code (14) ---------- */
{d:1,q:"A team deploys the same Lakeflow Jobs and pipelines to dev and prod with Declarative Automation Bundles. Every resource must write to the catalog dev_sales in dev and prod_sales in prod, without duplicating resource definitions. Which databricks.yml design meets the requirement?",
es:"Un equipo despliega los mismos Lakeflow Jobs y pipelines en dev y prod con Declarative Automation Bundles. Cada recurso debe escribir en el catálogo dev_sales en dev y prod_sales en prod, sin duplicar definiciones de recursos. ¿Qué diseño de databricks.yml cumple el requisito?",
o:[["Declare a bundle variable catalog with default dev_sales, override it in targets.prod.variables, and use ${var.catalog} in the resources.","Correcta. Las variables de bundle con valor por defecto y override por target permiten una única definición de recursos parametrizada; ${var.catalog} se resuelve al desplegar con -t prod."],
["Keep two copies of the resources block, one under each target, and deploy each copy with databricks bundle deploy -t dev or -t prod.","Duplica definiciones (justo lo que se quiere evitar) y provoca drift entre entornos."],
["Pass the catalog at deploy time with databricks bundle deploy --catalog prod_sales.","No existe un flag --catalog; los valores se pasan como variables (--var=\"catalog=...\") o se definen por target."],
["Read the catalog inside each notebook from an environment variable that an admin sets manually in each workspace's cluster configuration.","Configuración manual fuera del bundle: no es reproducible ni versionada y rompe el enfoque declarativo de CI/CD."]],
k:"Declarative Automation Bundles: variables, targets (dev/staging/prod) y overrides por entorno."},

{d:1,q:"A bundle builds a local wheel (dist/sales_etl-1.4.0-py3-none-any.whl) and runs it as a python_wheel_task on serverless compute. The task fails with ModuleNotFoundError: No module named 'sales_etl'. The task currently declares:",
es:"Un bundle construye un wheel local y lo ejecuta como python_wheel_task en cómputo serverless. La tarea falla con ModuleNotFoundError: No module named 'sales_etl'. La tarea declara actualmente lo siguiente. ¿Qué corrección es la adecuada?",
code:`tasks:
  - task_key: run_etl
    python_wheel_task:
      package_name: sales_etl
      entry_point: main
    libraries:
      - whl: ./dist/*.whl`,
o:[["Define a job-level serverless environment with ./dist/*.whl in spec.dependencies and reference it from the task via environment_key.","Correcta. En serverless las dependencias se declaran en environments (spec.dependencies) y la tarea se enlaza con environment_key; el campo libraries de tarea es para cómputo clásico."],
["Add an init script that runs pip install on the wheel before the task starts, as serverless compute supports init scripts for custom libraries.","Serverless no admite init scripts."],
["Attach the wheel as a cluster library through the Compute UI and rerun the task from the same job.","En serverless no hay clúster gestionado por el usuario al que adjuntar librerías."],
["Rename the wheel to remove the version number so the glob pattern in the task definition matches it.","El glob ya coincide; el problema es dónde se declara la dependencia, no el nombre del fichero."]],
k:"Gestión de dependencias en serverless: environments, environment_key y wheels locales en bundles."},

{d:1,q:"In a Lakeflow Pipeline, raw clickstream events (about 2 billion per day, append-only, never updated) land in cloud storage. Analysts need the bronze table to be available within seconds to a few minutes at the lowest possible cost. Which dataset type should the engineer define for this bronze layer?",
es:"En un Lakeflow Pipeline, eventos clickstream en bruto (unos 2.000 millones/día, solo inserción, nunca se actualizan) llegan a almacenamiento cloud. Los analistas necesitan la tabla bronze disponible en segundos o pocos minutos con el menor coste posible. ¿Qué tipo de dataset debe definir el ingeniero para la capa bronze?",
o:[["A streaming table fed by Auto Loader, processing each new file once, incrementally.","Correcta. Las Streaming Tables procesan cada registro nuevo una sola vez y son la opción de menor latencia/coste para ingesta append-only."],
["A materialized view over read_files(), so the full dataset is recomputed on every refresh and results stay consistent.","Una MV está pensada para resultados que deben reflejar cambios de la fuente (agregaciones, joins); para append-only puro añade coste innecesario."],
["A temporary view, because it has no storage cost.","Una vista temporal no persiste datos ni ofrece una tabla bronze consultable por los analistas."],
["A materialized view with a 1-minute refresh schedule, because MVs always have lower latency than streaming tables.","Las MVs no tienen menor latencia por definición; refrescar cada minuto sobre 2.000M de filas diarias sería más caro."]],
k:"Streaming Tables vs. Materialized Views según latencia, coste y patrón de refresco."},

{d:1,q:"An SCD Type 2 dimension is built with the AUTO CDC API. The source updates last_login on every user session, so the dimension accumulates millions of history versions that nobody needs. History must still be kept for address and segment changes. What should the engineer change?",
es:"Una dimensión SCD Tipo 2 se construye con la AUTO CDC API. La fuente actualiza last_login en cada sesión, así que la dimensión acumula millones de versiones históricas que nadie necesita. Hay que seguir guardando historial de los cambios de address y segment. ¿Qué debe cambiar el ingeniero?",
code:`from pyspark import pipelines as dp
from pyspark.sql.functions import col

dp.create_streaming_table("dim_customer")
dp.create_auto_cdc_flow(
    target="dim_customer",
    source="customers_cdc",
    keys=["customer_id"],
    sequence_by=col("op_ts"),
    stored_as_scd_type=2)`,
o:[["Set track_history_column_list=[\"address\", \"segment\"] so only those columns create new versions.","Correcta. track_history_column_list (o track_history_except_column_list) limita qué columnas generan nueva versión en SCD2; los demás cambios actualizan la versión vigente."],
["Change stored_as_scd_type to 1, which overwrites rows in place so no history versions are created at all.","SCD1 elimina todo el historial, incluido el de address y segment, que sí se requiere."],
["Use last_login as the sequence_by column.","sequence_by define el orden de los eventos, no qué columnas generan historial; además last_login no es un orden fiable de cambios."],
["Add ignore_null_updates=True.","Solo evita sobrescribir con nulos; no impide que cambios de last_login generen versiones."]],
k:"AUTO CDC APIs con SCD Tipo 2: track_history_column_list, __START_AT/__END_AT."},

{d:1,q:"CDC events from an operational database arrive in the bronze table out of order: an UPDATE for a key can land before the INSERT, and two updates of the same key can arrive in reverse order. The silver table must always contain the latest state per key (SCD Type 1). What is the correct approach in a Lakeflow Pipeline?",
es:"Eventos CDC de una base de datos operacional llegan desordenados a bronze: un UPDATE puede llegar antes que el INSERT y dos updates de la misma clave pueden llegar en orden inverso. Silver debe contener siempre el último estado por clave (SCD Tipo 1). ¿Cuál es el enfoque correcto en un Lakeflow Pipeline?",
o:[["AUTO CDC with keys on the primary key, sequence_by on the source commit sequence (LSN or commit timestamp), and SCD type 1.","Correcta. AUTO CDC usa sequence_by para resolver eventos fuera de orden y aplicar siempre el más reciente por clave."],
["Define silver as an append-only streaming table and deduplicate later in gold with a ROW_NUMBER window over the latest event.","Silver acumularía todas las versiones y no representaría el estado actual."],
["Sort each micro-batch by ingestion time before writing it with a plain MERGE INTO inside foreachBatch.","El tiempo de ingesta no refleja el orden real de los cambios, y ordenar dentro del micro-batch no resuelve eventos de lotes distintos."],
["Use the legacy APPLY CHANGES INTO syntax, which reorders events automatically while the newer AUTO CDC API does not.","APPLY CHANGES es el nombre antiguo de la misma funcionalidad; AUTO CDC es la API vigente y también ordena por sequence_by."]],
k:"AUTO CDC: keys, sequence_by y tratamiento de eventos desordenados (SCD1)."},

{d:1,q:"A Structured Streaming query computes 10-minute tumbling-window counts with withWatermark(\"event_time\", \"15 minutes\") and outputMode(\"append\"). During testing, no rows appear in the sink for the first ~25 minutes even though events arrive continuously. What explains this?",
es:"Una consulta de Structured Streaming calcula conteos en ventanas fijas de 10 minutos con withWatermark(\"event_time\", \"15 minutes\") y outputMode(\"append\"). En pruebas no aparecen filas en el sink durante los primeros ~25 minutos aunque llegan eventos continuamente. ¿Qué lo explica?",
o:[["Append mode emits a window only after the watermark passes its end, about 15 minutes after the window closes.","Correcta. En append cada ventana se emite una única vez, cuando el watermark (max event_time - 15 min) supera el final de la ventana y ya no puede cambiar."],
["The watermark discards all incoming events until the checkpoint has been created for the query.","El watermark no descarta eventos al inicio; descarta solo los que llegan más tarde del umbral."],
["Append mode is not supported for aggregations, so results are buffered until the query is restarted by the scheduler.","Append sí está soportado en agregaciones con watermark; sin watermark es cuando no se permite."],
["The trigger interval defaults to 25 minutes.","El trigger por defecto lanza micro-batches en cuanto termina el anterior; no es de 25 minutos."]],
k:"Semántica stateful: watermarks, modos de salida (append/update/complete) y emisión de ventanas."},

{d:1,q:"A streaming job writes each micro-batch to two Delta tables inside foreachBatch. After a cluster failure and restart, the last micro-batch is replayed and rows are duplicated in both tables. Which change makes the writes idempotent?",
es:"Un job de streaming escribe cada micro-batch en dos tablas Delta dentro de foreachBatch. Tras un fallo y reinicio, el último micro-batch se reprocesa y aparecen filas duplicadas en ambas tablas. ¿Qué cambio hace idempotentes las escrituras?",
code:`def write_batch(batch_df, batch_id):
    batch_df.write.mode("append").saveAsTable("silver.orders")
    batch_df.filter("amount > 1000").write.mode("append").saveAsTable("silver.big_orders")

(stream_df.writeStream
   .foreachBatch(write_batch)
   .option("checkpointLocation", "/Volumes/main/chk/orders")
   .start())`,
o:[["Set txnAppId (a stable id per target table) and txnVersion = batch_id on each Delta write in the function.","Correcta. Delta registra (txnAppId, txnVersion) y omite una escritura repetida con la misma versión, haciendo idempotente el reintento de un batch."],
["Nothing: the checkpoint already guarantees exactly-once for every sink written from foreachBatch, including two tables.","foreachBatch solo garantiza at-least-once; si falla tras escribir y antes de confirmar el batch, se reejecuta."],
["Generate a new uuid4() as txnAppId on every call so each write is unique and cannot be replayed.","Un txnAppId distinto en cada llamada impide que Delta detecte el reintento; debe ser estable."],
["Switch the query to outputMode(\"complete\") so the tables are overwritten completely on each batch.","Complete aplica a agregaciones y reescribiría todo el resultado; no es una solución de idempotencia para inserciones."]],
k:"foreachBatch idempotente con txnAppId/txnVersion y garantías exactly-once."},

{d:1,q:"A production streaming aggregation groups by (store_id). A new requirement adds region to the grouping keys. After deploying the change against the same checkpointLocation, the query fails at startup with a state schema incompatibility error. What is the correct remediation?",
es:"Una agregación streaming en producción agrupa por (store_id). Un nuevo requisito añade region a las claves de agrupación. Al desplegar el cambio con el mismo checkpointLocation, la consulta falla al arrancar con un error de incompatibilidad del esquema de estado. ¿Cuál es la corrección adecuada?",
o:[["Start with a new checkpoint location and reprocess the history; grouping keys of stateful operators cannot change on an existing checkpoint.","Correcta. Cambiar claves de agrupación de un operador stateful es incompatible con el estado guardado; se requiere un checkpoint nuevo (y reprocesar/backfill)."],
["Delete only the offsets folder inside the checkpoint and restart, keeping the state store so the existing aggregates continue with the new key.","Borrar offsets corrompe la consistencia entre offsets, commits y estado; el estado sigue siendo incompatible."],
["Set spark.sql.shuffle.partitions to a higher value so the state store is repartitioned on restart for the new keys.","El número de particiones de estado queda fijado en el checkpoint y no resuelve un cambio de esquema."],
["Add withWatermark to the query so old state is dropped automatically.","El watermark limita el crecimiento del estado, pero no hace compatible un esquema de claves diferente."]],
k:"Checkpoints: qué cambios de consulta son compatibles con un checkpoint existente."},

{d:1,q:"A data scientist scores 300 million rows with a scikit-learn model using a Python UDF decorated with @udf(\"double\"). The job takes 6 hours and the Spark UI shows most time in Python serialization. Native SQL functions cannot express the model. What should the engineer do?",
es:"Una científica de datos puntúa 300 millones de filas con un modelo scikit-learn usando una Python UDF decorada con @udf(\"double\"). El job tarda 6 horas y la Spark UI muestra la mayor parte del tiempo en serialización Python. Las funciones SQL nativas no pueden expresar el modelo. ¿Qué debe hacer el ingeniero?",
o:[["Rewrite it as a Pandas UDF (Series to Series) so rows move in Arrow batches and the model predicts on vectors.","Correcta. Las Pandas UDF vectorizadas usan Apache Arrow y procesan lotes completos, evitando la serialización fila a fila de las Python UDF."],
["Call collect() and score all the rows on the driver with the model loaded once in memory.","300M filas en el driver provocan OOM y eliminan el paralelismo."],
["Increase spark.sql.shuffle.partitions to 10,000 so the scoring is spread over more tasks.","No hay shuffle que optimizar: el cuello de botella es la serialización por fila."],
["Register the same Python UDF with spark.udf.register so that it executes inside the JVM instead of a Python worker.","Registrarla para SQL no cambia dónde se ejecuta: sigue siendo una Python UDF fila a fila."]],
k:"UDFs: Python escalar vs. Pandas UDF (Arrow) vs. funciones nativas."},

{d:1,q:"A normalization rule for phone numbers is currently a Python function in a shared notebook. SQL analysts on SQL warehouses, Lakeflow Pipelines and notebooks must all call the same governed logic, with permissions managed centrally. What is the best implementation?",
es:"Una regla de normalización de teléfonos es hoy una función Python en un notebook compartido. Analistas SQL en SQL warehouses, Lakeflow Pipelines y notebooks deben invocar la misma lógica gobernada, con permisos gestionados centralmente. ¿Cuál es la mejor implementación?",
o:[["Create a Unity Catalog SQL function main.util.normalize_phone and grant EXECUTE to the consumer groups.","Correcta. Las funciones de Unity Catalog son objetos gobernados, reutilizables desde cualquier cómputo y con permiso EXECUTE controlable."],
["Register it with spark.udf.register in a shared setup notebook that every job, pipeline and warehouse runs first.","Es una función temporal de sesión: no está gobernada ni disponible en SQL warehouses."],
["Copy the function into every repository and notebook that needs it, keeping them in sync by hand.","Duplica la lógica y elimina el gobierno centralizado."],
["Package it as a Pandas UDF inside a wheel installed on every cluster.","No es accesible desde SQL warehouses ni se gobierna con permisos de Unity Catalog."]],
k:"UDFs gobernadas en Unity Catalog (SQL/Python) frente a UDFs de sesión."},

{d:1,q:"In a Lakeflow Job, task validate counts the new rows and must route execution: if rows were loaded, run publish; otherwise run notify_empty. The notebook in validate executes dbutils.jobs.taskValues.set(key=\"row_count\", value=n). How should the If/else condition task be configured?",
es:"En un Lakeflow Job, la tarea validate cuenta las filas nuevas y debe enrutar la ejecución: si se cargaron filas, ejecutar publish; si no, notify_empty. El notebook de validate ejecuta dbutils.jobs.taskValues.set(key=\"row_count\", value=n). ¿Cómo debe configurarse la tarea If/else?",
o:[["Operand {{tasks.validate.values.row_count}} > 0; publish depends on the true outcome and notify_empty on the false one.","Correcta. Los task values se referencian con {{tasks.<task_key>.values.<key>}} y las tareas dependientes se asocian a la salida true/false de la condición."],
["Left operand {{job.parameters.row_count}}, because the value set by the validate notebook is stored as a job parameter.","Los job parameters son entradas del job, no valores producidos por una tarea en tiempo de ejecución."],
["Left operand {{tasks.validate.output.row_count}}.","Esa referencia no existe; la sintaxis correcta usa .values."],
["Use dbutils.widgets.get(\"row_count\") inside the condition task.","La tarea If/else no ejecuta código; compara operandos con referencias dinámicas."]],
k:"Lakeflow Jobs: tarea If/else y dbutils.jobs.taskValues."},

{d:1,q:"A job must run the same ingestion notebook for 48 regions. The list of regions is produced at run time by an upstream task, and at most 8 regions may be processed concurrently. Which design should the engineer use?",
es:"Un job debe ejecutar el mismo notebook de ingesta para 48 regiones. La lista se genera en tiempo de ejecución en una tarea previa y como máximo se pueden procesar 8 regiones en paralelo. ¿Qué diseño debe usar el ingeniero?",
o:[["A For each task over {{tasks.get_regions.values.regions}} with concurrency 8 and a nested notebook task that reads {{input}}.","Correcta. For each itera sobre una lista dinámica, controla la concurrencia y pasa cada elemento a la tarea anidada con {{input}}."],
["Define 48 static tasks in the job, one per region, and set max_concurrent_runs to 8 on the job.","Lista estática: no se adapta a la lista generada en tiempo de ejecución y es difícil de mantener."],
["Use Python threads inside one notebook to launch 48 dbutils.notebook.run calls, limited by a pool of 8 workers.","Orquestación manual sin visibilidad por iteración ni reparación granular; no es la funcionalidad nativa."],
["Trigger the job 48 times from an external scheduler with different parameters, throttled by that scheduler to 8 at a time.","Pierde la relación padre-hijo, el límite de concurrencia y la monitorización unificada."]],
k:"Lakeflow Jobs: For each con inputs dinámicos, concurrencia y {{input}}."},

{d:1,q:"A serverless job task calls an external payments API that is not idempotent. After a transient failure the platform retried the task automatically and customers were charged twice. What should the engineer configure?",
es:"Una tarea de un job serverless llama a una API externa de pagos que no es idempotente. Tras un fallo transitorio, la plataforma reintentó la tarea automáticamente y se cobró dos veces a los clientes. ¿Qué debe configurar el ingeniero?",
o:[["Disable retries for that task (max_retries = 0, serverless auto-optimization off) and handle recovery explicitly.","Correcta. En tareas no idempotentes hay que desactivar reintentos automáticos (incluidos los de la auto-optimización serverless)."],
["Increase the retry interval to 30 minutes so the second attempt starts after the API settles.","Sigue reintentando: solo retrasa el cobro duplicado."],
["Switch the task to a high-memory classic cluster so the transient failure no longer happens.","El problema no es de memoria sino de reintentos de una operación no idempotente."],
["Enable performance-optimized mode for serverless so the task finishes before the failure occurs and no retry is needed.","El modo performance afecta a la latencia de arranque y ejecución, no a la política de reintentos."]],
k:"Configuración de cómputo serverless: auto-optimización, desactivar reintentos (retries = 0)."},

{d:1,q:"A transformation is defined as def add_tax(df: DataFrame, rate: float) -> DataFrame and is used in production as orders.transform(add_tax, 0.21). Which unit test is the most appropriate?",
es:"Una transformación se define como def add_tax(df: DataFrame, rate: float) -> DataFrame y se usa en producción como orders.transform(add_tax, 0.21). ¿Qué prueba unitaria es la más adecuada?",
code:`from pyspark.testing import assertDataFrameEqual, assertSchemaEqual`,
o:[["Run input_df.transform(add_tax, 0.21) on a small DataFrame and check it with assertDataFrameEqual(actual, expected).","Correcta. DataFrame.transform admite argumentos extra y assertDataFrameEqual compara esquema y datos (checkRowOrder=False por defecto, tolerancia en floats)."],
["Run the function on the production table and assert that count() > 0, since a non-empty result proves the transformation is correct.","No valida la lógica, depende de datos de producción y no es una prueba unitaria."],
["Call assertSchemaEqual(actual, expected) passing the two DataFrames.","assertSchemaEqual recibe esquemas (StructType), no DataFrames, y solo valida el esquema, no el cálculo del impuesto."],
["Compare actual.collect() == expected.collect() with plain Python equality.","Es sensible al orden de filas y a la precisión de los floats; assertDataFrameEqual es la herramienta prevista."]],
k:"Testing: DataFrame.transform, assertDataFrameEqual y assertSchemaEqual."},

/* ---------- S2 · Ingestion (7) ---------- */
{d:2,q:"Auto Loader ingests from a bucket that already contains 40 million files and receives about 200,000 new files per hour. Each micro-batch now spends most of its time listing the input directory. What change best addresses this?",
es:"Auto Loader ingiere desde un bucket que ya contiene 40 millones de ficheros y recibe ~200.000 nuevos por hora. Cada micro-batch pasa la mayor parte del tiempo listando el directorio. ¿Qué cambio lo resuelve mejor?",
o:[["Use file notification mode (cloudFiles.useNotifications = true or file events) instead of directory listing.","Correcta. El modo de notificación evita listar el directorio completo y escala a grandes volúmenes de ficheros."],
["Set cloudFiles.maxFilesPerTrigger to 1 so each micro-batch lists fewer files from the directory.","Reduce el trabajo por lote pero no el coste del listado, y aumentaría la latencia."],
["Replace Auto Loader with spark.read.json over the whole path every hour, then overwrite the bronze table each time.","Relee todo y pierde el seguimiento incremental de ficheros procesados."],
["Delete the checkpoint so Auto Loader rebuilds its file index and lists only the newest files.","Reprocesaría los 40M de ficheros y no cambia el modo de descubrimiento."]],
k:"Auto Loader: directoryListing vs. fileNotification."},

{d:2,q:"A producer adds new JSON fields without notice. The bronze stream must never stop because of new columns, the table schema must stay fixed, and no data may be lost. Which Auto Loader configuration meets the requirement?",
es:"Un productor añade campos JSON nuevos sin avisar. El stream bronze nunca debe detenerse por columnas nuevas, el esquema de la tabla debe permanecer fijo y no se puede perder información. ¿Qué configuración de Auto Loader cumple el requisito?",
o:[["cloudFiles.schemaEvolutionMode = \"rescue\", so new fields land in _rescued_data without failing the stream.","Correcta. En modo rescue el esquema no cambia y los campos nuevos o con tipo inesperado se guardan en _rescued_data."],
["The default addNewColumns mode, which adds the new fields to the table schema automatically after a restart.","addNewColumns detiene el stream (UnknownFieldException) y evoluciona el esquema; ambas cosas violan el requisito."],
["cloudFiles.schemaEvolutionMode = \"none\" without a rescued data column, so unexpected fields are silently ignored.","Ignora los campos nuevos: se pierden datos."],
["cloudFiles.schemaEvolutionMode = \"failOnNewColumns\".","Falla el stream ante columnas nuevas hasta que alguien actualice el esquema."]],
k:"Auto Loader: schemaEvolutionMode y columna _rescued_data."},

{d:2,q:"A streaming query reads a Kafka topic with option(\"startingOffsets\", \"latest\"). To backfill, an engineer changes the option to \"earliest\" and restarts the query, but no historical messages are processed. Why?",
es:"Una consulta streaming lee un topic de Kafka con option(\"startingOffsets\", \"latest\"). Para hacer un backfill, un ingeniero cambia la opción a \"earliest\" y reinicia, pero no se procesa ningún mensaje histórico. ¿Por qué?",
o:[["startingOffsets only applies to a query without a checkpoint; on restart the checkpoint offsets take precedence.","Correcta. Una consulta con checkpoint existente continúa desde sus offsets guardados; para backfill hace falta un checkpoint nuevo (o una lectura batch)."],
["Kafka deletes messages as soon as they are read by any consumer group, so there is nothing earlier left to replay.","La retención en Kafka depende de la configuración del topic, no del consumo."],
["The value column must be cast to STRING before the earliest setting takes effect on the restarted stream.","El CAST de value afecta al parseo, no a qué offsets se leen."],
["earliest is only valid for Kinesis sources.","earliest es un valor válido de startingOffsets en Kafka."]],
k:"Ingesta desde Kafka con Structured Streaming y prioridad del checkpoint."},

{d:2,q:"A company must continuously replicate inserts, updates and deletes from 120 tables in an on-premises SQL Server into Unity Catalog with minimal custom code. What is the recommended configuration?",
es:"Una empresa debe replicar continuamente inserciones, actualizaciones y borrados de 120 tablas de un SQL Server on-premises a Unity Catalog con el mínimo código propio. ¿Cuál es la configuración recomendada?",
o:[["Enable change tracking or CDC on the source and create a Lakeflow Connect SQL Server connector (gateway plus pipeline).","Correcta. Lakeflow Connect usa change tracking/CDC del origen y un gateway + pipeline gestionado para capturar inserts, updates y deletes sin código."],
["Run a nightly JDBC full read of every table with spark.read.jdbc and overwrite the Delta targets.","No es continuo, es costoso y no propaga borrados de forma incremental."],
["Configure Lakehouse Federation on the SQL Server and query the tables in place from Unity Catalog.","Federation consulta sin replicar; no construye una copia CDC en el lakehouse."],
["Export the tables as CSV files to cloud storage every hour with a scheduled job and ingest them with Auto Loader.","Pierde la semántica de update/delete y requiere procesos de exportación propios."]],
k:"Lakeflow Connect: CDC gestionado desde SQL Server, MySQL y PostgreSQL."},

{d:2,q:"A retailer must share a live, read-only Unity Catalog table with a logistics partner that does not use Databricks; the partner reads it from Python with pandas and from Power BI. Data must not be copied. What should the provider configure?",
es:"Un retailer debe compartir una tabla de Unity Catalog en vivo y de solo lectura con un socio logístico que no usa Databricks; el socio la lee desde Python con pandas y desde Power BI. No se deben copiar los datos. ¿Qué debe configurar el proveedor?",
o:[["An OpenSharing share with a Databricks-to-Open recipient, who gets a credential (activation link or OIDC federation).","Correcta. Databricks-to-Open permite a clientes externos sin Databricks leer los datos compartidos sin duplicarlos."],
["A Databricks-to-Databricks (D2D) recipient created with the partner's sharing identifier, so the partner mounts the share.","D2D requiere que el destinatario tenga un metastore de Unity Catalog, cosa que el socio no tiene."],
["A Clean Room with the partner as collaborator, so the partner reads the live table from Python.","Clean Rooms sirve para cómputo colaborativo con privacidad, no para dar acceso de lectura directo a una tabla."],
["A nightly export to CSV in a shared bucket.","Copia los datos y no es en vivo."]],
k:"OpenSharing: Databricks-to-Open vs. Databricks-to-Databricks."},

{d:2,q:"A bank and an insurer want to measure how many customers they have in common and compute aggregate overlap statistics. Neither party may see the other's raw rows, and only approved code may run. Which feature fits?",
es:"Un banco y una aseguradora quieren medir cuántos clientes tienen en común y calcular estadísticas agregadas de solapamiento. Ninguna parte puede ver las filas en bruto de la otra y solo puede ejecutarse código aprobado. ¿Qué funcionalidad encaja?",
o:[["Databricks Clean Rooms: both add tables, run approved notebooks and receive only the permitted outputs.","Correcta. Clean Rooms ofrece colaboración con preservación de privacidad: ningún colaborador accede a los datos en bruto del otro."],
["OpenSharing each party's customer table with the other, then join the two tables in each party's own workspace.","Daría acceso de lectura completo a los datos en bruto."],
["Lakehouse Federation from each workspace to the other's database.","Expone los datos del otro y no restringe el código ejecutado."],
["A shared catalog in a single metastore with SELECT granted to both.","Ambos verían todas las filas; no hay aislamiento ni aprobación de código."]],
k:"Clean Rooms para colaboración con preservación de privacidad."},

{d:2,q:"Analysts must query a production PostgreSQL database in place, joined with lakehouse tables, without copying data. Access must be governed by Unity Catalog and the database credentials must never be exposed to analysts. What should the engineer set up?",
es:"Los analistas deben consultar una base PostgreSQL de producción sin mover datos, uniéndola con tablas del lakehouse. El acceso debe gobernarse con Unity Catalog y las credenciales nunca deben exponerse a los analistas. ¿Qué debe configurar el ingeniero?",
o:[["CREATE CONNECTION (credentials from secrets), CREATE FOREIGN CATALOG on it, then GRANT USE CATALOG, USE SCHEMA and SELECT to analysts.","Correcta. Lakehouse Federation guarda la credencial a nivel de conexión y gobierna el acceso al foreign catalog con permisos de UC."],
["Give each analyst the JDBC URL and password to use with spark.read.jdbc, and join the results with lakehouse tables in their own notebooks.","Expone credenciales y elude el gobierno de Unity Catalog."],
["Configure a Lakeflow Connect pipeline to replicate the database.","Replica los datos, justo lo que se quiere evitar."],
["Create an OpenSharing share on the PostgreSQL database.","OpenSharing comparte datos desde Unity Catalog, no desde una base PostgreSQL externa."]],
k:"Lakehouse Federation: CREATE CONNECTION, CREATE FOREIGN CATALOG y permisos UC."},

/* ---------- S3 · Data Manipulation (7) ---------- */
{d:3,q:"A table stores device payloads in a VARIANT column named payload. Each payload contains an items array of objects with a sku field. Which expression returns the sku of the first item as a STRING?",
es:"Una tabla guarda payloads de dispositivos en una columna VARIANT llamada payload. Cada payload contiene un array items de objetos con un campo sku. ¿Qué expresión devuelve el sku del primer elemento como STRING?",
o:[["payload:items[0].sku::string","Correcta. El acceso por ruta con dos puntos admite índices de array y :: castea el resultado; equivale a variant_get(payload, '$.items[0].sku', 'string')."],
["payload.items[0].sku","La notación con punto es para STRUCT; en VARIANT se usa el operador dos puntos."],
["get_json_object(payload, '$.items[1].sku')","get_json_object trabaja sobre STRING JSON y los índices empiezan en 0, por lo que [1] es el segundo elemento."],
["variant_get(payload, 'items.0.sku')","La ruta debe ser JSONPath ('$.items[0].sku') y para obtener STRING hay que indicar el tipo."]],
k:"VARIANT: acceso col:ruta, índices de array, cast :: y variant_get."},

{d:3,q:"A silver query uses variant_get(payload, '$.amount', 'decimal(10,2)'). It fails on a few records where amount contains values such as \"12.5abc\". The business wants those amounts as NULL and the rest of the rows processed. What should the engineer use?",
es:"Una consulta silver usa variant_get(payload, '$.amount', 'decimal(10,2)'). Falla en algunos registros donde amount contiene valores como \"12.5abc\". Negocio quiere esos importes como NULL y que el resto de filas se procesen. ¿Qué debe usar el ingeniero?",
o:[["try_variant_get(payload, '$.amount', 'decimal(10,2)')","Correcta. try_variant_get devuelve NULL cuando el cast no es posible, en lugar de lanzar un error."],
["CAST(payload AS STRING) followed by regexp_extract for every field.","Pierde las ventajas de VARIANT y añade lógica frágil."],
["parse_json(payload):amount","payload ya es VARIANT; parse_json espera un STRING y no resuelve el cast fallido."],
["Convert the column to a STRUCT with a fixed schema before reading it.","Impone un esquema rígido y el cast inválido seguiría fallando."]],
k:"VARIANT: variant_get vs. try_variant_get, y parse_json vs. try_parse_json."},

{d:3,q:"A pipeline classifies 5 million support tickets with ai_query() against a model serving endpoint. A few malformed tickets cause the whole query to fail. The team wants the batch to complete and to inspect the failed rows later. What should they do?",
es:"Un pipeline clasifica 5 millones de tickets de soporte con ai_query() contra un endpoint de model serving. Unos pocos tickets malformados hacen fallar toda la consulta. El equipo quiere que el lote termine e inspeccionar luego las filas fallidas. ¿Qué deben hacer?",
o:[["Call ai_query(..., failOnError => false), which returns response and errorMessage, and route rows with an errorMessage to review.","Correcta. Con failOnError => false la función no aborta la consulta y devuelve el error por fila para tratarlo aparte."],
["Rewrite the classification as a Python loop that calls the REST endpoint row by row, catching exceptions for failures.","Pierde la paralelización de la inferencia batch integrada en SQL y es mucho más lento."],
["Wrap the query in a Lakeflow Job with 10 retries.","Los registros malformados fallarían de forma determinista en cada reintento."],
["Lower the batch size of the SQL warehouse.","El tamaño de lote no evita los errores de los registros malformados."]],
k:"Funciones de IA: ai_query en pipelines, failOnError y manejo de errores."},

{d:3,q:"A silver streaming table in a Lakeflow Pipeline needs three rules: rows without email are kept but reported, rows with a NULL payment_id are removed, and any negative amount must stop the update. Which definition is correct?",
es:"Una streaming table silver en un Lakeflow Pipeline necesita tres reglas: las filas sin email se conservan pero se reportan, las filas con payment_id NULL se eliminan y cualquier importe negativo debe detener la actualización. ¿Qué definición es correcta?",
o:[["CONSTRAINT has_email EXPECT (email IS NOT NULL), CONSTRAINT valid_id EXPECT (payment_id IS NOT NULL) ON VIOLATION DROP ROW, CONSTRAINT non_negative EXPECT (amount >= 0) ON VIOLATION FAIL UPDATE","Correcta. EXPECT sin acción solo registra métricas (warn), DROP ROW descarta y FAIL UPDATE detiene la actualización."],
["All three constraints with ON VIOLATION DROP ROW.","Descartaría filas sin email (deben conservarse) y no detendría el pipeline con importes negativos."],
["CONSTRAINT has_email EXPECT (email IS NOT NULL) ON VIOLATION FAIL UPDATE for the email rule, and a plain EXPECT for the other two rules, since FAIL UPDATE reports every violating row.","Invierte la semántica: pararía por emails nulos y dejaría pasar IDs nulos e importes negativos."],
["A CHECK constraint on the target table for each rule.","Los CHECK de Delta rechazan toda la escritura; no ofrecen las acciones warn/drop/fail ni métricas de calidad."]],
k:"Expectativas en Lakeflow Pipelines: warn, DROP ROW y FAIL UPDATE."},

{d:3,q:"Invalid records must not reach the silver table, but they must be kept in a separate table so the data team can review and replay them. Expectations should still report quality metrics. What is the recommended pattern in Lakeflow Pipelines?",
es:"Los registros inválidos no deben llegar a silver, pero deben conservarse en una tabla aparte para que el equipo los revise y reprocese. Las expectativas deben seguir reportando métricas de calidad. ¿Cuál es el patrón recomendado en Lakeflow Pipelines?",
o:[["Quarantine pattern: compute an is_quarantined flag in an intermediate dataset, then filter silver on false and a quarantine table on true.","Correcta. Es el patrón de cuarentena documentado: un dataset con flag y dos destinos filtrados, conservando las métricas de expectativas."],
["Use expect_or_drop on every rule; the rows it drops are written automatically to a quarantine table that the pipeline creates for review.","expect_or_drop descarta las filas sin guardarlas en ningún sitio."],
["Use expect_or_fail and fix the records manually when the pipeline stops.","Detendría el pipeline con cada registro inválido; no es cuarentena."],
["Read the dropped rows later from the pipeline event log.","El event log guarda métricas agregadas de calidad, no las filas descartadas."]],
k:"Expectativas de calidad: patrón de cuarentena."},

{d:3,q:"A deduplication query keeps the latest version of each order with RANK() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1. Some orders still appear twice in the output. What is the cause and fix?",
es:"Una consulta de deduplicación conserva la versión más reciente de cada pedido con RANK() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1. Algunos pedidos siguen apareciendo dos veces. ¿Cuál es la causa y la solución?",
o:[["Ties on updated_at share rank 1; use ROW_NUMBER() with a tiebreaker such as ORDER BY updated_at DESC, ingest_seq DESC.","Correcta. RANK asigna el mismo valor a empates; ROW_NUMBER garantiza una única fila y el desempate la hace determinista."],
["Replace RANK with DENSE_RANK, which gives each distinct updated_at value its own rank and so removes the duplicates.","DENSE_RANK también asigna el mismo valor a empates."],
["Add DISTINCT to the outer SELECT so that each order_id is deduplicated in the final output.","Solo elimina filas idénticas en todas las columnas; las versiones empatadas difieren en otros campos."],
["Partition by updated_at instead of order_id.","Agruparía por instante y no por pedido, rompiendo la deduplicación."]],
k:"Funciones de ventana para deduplicación: ROW_NUMBER vs. RANK/DENSE_RANK."},

{d:3,q:"For each customer, the business wants every subscription change where the plan differs from the customer's previous plan, ordered by change_ts. Which approach is the most efficient in Spark SQL?",
es:"Para cada cliente, negocio quiere cada cambio de suscripción en el que el plan difiera del plan anterior del cliente, ordenado por change_ts. ¿Qué enfoque es el más eficiente en Spark SQL?",
o:[["LAG(plan) OVER (PARTITION BY customer_id ORDER BY change_ts); keep rows where plan differs from the lag or the lag is NULL.","Correcta. LAG accede a la fila anterior dentro de la partición en una sola pasada, sin self-join."],
["Self-join the table on customer_id, filter to the maximum earlier change_ts for each row and then compare the two plans with a CASE expression.","Funciona, pero el self-join con filtro de máximo es mucho más costoso a escala."],
["Use LEAD(plan) and keep rows where the plan equals the next plan.","LEAD mira la fila siguiente y la condición está invertida."],
["GROUP BY customer_id, plan and keep groups with COUNT(*) > 1.","Pierde el orden temporal y no detecta transiciones entre planes."]],
k:"Window functions analíticas: LAG/LEAD para detección de cambios."},

/* ---------- S4 · Monitoring (6) ---------- */
{d:4,q:"Finance needs the list-price cost per job over the last 30 days. An engineer wrote the query below, but costs come out several times higher than expected. What is wrong?",
es:"Finanzas necesita el coste a precio de lista por job en los últimos 30 días. Un ingeniero escribió la siguiente consulta, pero los costes salen varias veces más altos de lo esperado. ¿Qué está mal?",
code:`SELECT u.usage_metadata.job_id,
       SUM(u.usage_quantity * p.pricing.default) AS cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
WHERE u.usage_date >= current_date() - INTERVAL 30 DAYS
  AND u.usage_metadata.job_id IS NOT NULL
GROUP BY 1`,
o:[["list_prices has price history; also join on the validity window (usage_start_time >= price_start_time and < price_end_time or NULL end).","Correcta. Sin acotar por price_start_time/price_end_time el join duplica filas por cada precio histórico del SKU."],
["usage_quantity is in seconds and must be divided by 3600.","usage_quantity ya está en la unidad del SKU (normalmente DBU)."],
["Job cost is stored only in system.lakeflow.job_run_timeline, so system.billing.usage cannot be joined to job runs without double counting.","job_run_timeline guarda ejecuciones y tiempos, no costes."],
["system.billing.usage only contains SQL warehouse usage.","Incluye jobs, pipelines, serverless, warehouses, etc."]],
k:"System tables: system.billing.usage + system.billing.list_prices para atribución de costes."},

{d:4,q:"The table main.finance.ledger was dropped yesterday. Security must identify who dropped it, from which IP address and when, using governed data in Unity Catalog. What should they query?",
es:"La tabla main.finance.ledger se borró ayer. Seguridad debe identificar quién la borró, desde qué IP y cuándo, usando datos gobernados en Unity Catalog. ¿Qué deben consultar?",
o:[["system.access.audit, filtering action_name = 'deleteTable' and request_params, reading user_identity, source_ip_address, event_time.","Correcta. La tabla de auditoría registra las acciones sobre Unity Catalog con identidad, IP y momento."],
["system.query.history filtered on statement_text LIKE '%DROP TABLE%', reading executed_by, start_time and the client application.","Solo cubre sentencias ejecutadas en SQL warehouses/serverless compatibles y no registra la IP de origen; el borrado pudo hacerse por API, UI o un clúster."],
["system.lakeflow.job_run_timeline.","Registra ejecuciones de jobs, no acciones sobre objetos."],
["DESCRIBE HISTORY main.finance.ledger.","Una tabla borrada ya no se puede describir y su historial no registra la IP de origen."]],
k:"System tables: system.access.audit para auditoría y seguridad."},

{d:4,q:"An engineer computes run durations from system.lakeflow.job_run_timeline with period_end_time - period_start_time per row. Long-running jobs appear to have many short runs with the same run_id. How should the duration be calculated?",
es:"Un ingeniero calcula la duración de las ejecuciones desde system.lakeflow.job_run_timeline con period_end_time - period_start_time por fila. Los jobs largos parecen tener muchas ejecuciones cortas con el mismo run_id. ¿Cómo debe calcularse la duración?",
o:[["Long runs are split into hourly slices; aggregate per job_id and run_id with MIN(period_start_time) and MAX(period_end_time).","Correcta. job_run_timeline trocea las ejecuciones largas en intervalos; hay que agregar por run_id."],
["Filter only rows where result_state IS NULL.","result_state se informa en la fila final; filtrar así descarta precisamente esa fila."],
["Use system.billing.usage.usage_quantity as the duration.","usage_quantity mide consumo (DBU), no tiempo de ejecución."],
["The duplicate rows per run are a platform bug; deduplicate with DISTINCT run_id and keep the row with the latest period_end_time.","No es un bug: es el diseño de la tabla, y DISTINCT perdería las fechas de inicio y fin."]],
k:"System tables: system.lakeflow.job_run_timeline y su granularidad por intervalos."},

{d:4,q:"The team needs the number of records that failed each expectation per update in a Lakeflow Pipeline over the last 7 days, to build a quality trend. Where is this information available?",
es:"El equipo necesita el número de registros que fallaron cada expectativa por actualización de un Lakeflow Pipeline en los últimos 7 días, para una tendencia de calidad. ¿Dónde está disponible esta información?",
o:[["In the pipeline event log: event_type = 'flow_progress', field details:flow_progress.data_quality.expectations.","Correcta. El event log registra por flujo las métricas de cada expectativa (passed/failed records)."],
["In DESCRIBE HISTORY of the silver table.","El historial Delta registra operaciones y métricas de escritura, no resultados de expectativas."],
["In system.billing.usage for the pipeline.","Solo contiene consumo y coste."],
["In the Spark UI SQL tab of the pipeline cluster, in the metrics of the stage that applies the expectations to each update.","Es efímero y no guarda métricas de expectativas por actualización."]],
k:"Pipeline event logs: flow_progress y métricas de data quality."},

{d:4,q:"The on-call team must be notified automatically when the daily DBU spend of any workspace exceeds the 30-day average by more than 40%, without building a custom service. What should the engineer configure?",
es:"La guardia debe ser notificada automáticamente cuando el gasto diario en DBU de cualquier workspace supere en más de un 40% la media de 30 días, sin construir un servicio propio. ¿Qué debe configurar el ingeniero?",
o:[["A Databricks SQL alert on a query over system.billing.usage computing the ratio, triggered at > 1.4 and notifying the on-call team.","Correcta. Las alertas de Databricks evalúan una consulta programada y notifican a destinos (email, Slack, PagerDuty, webhook) al cumplirse la condición."],
["A notebook with a while True loop that polls system.billing.usage and sends an email via SMTP, running on an all-purpose cluster.","Es un servicio propio, frágil y consume cómputo permanentemente."],
["A Spark listener installed on every cluster.","No ve el gasto agregado por workspace ni la facturación serverless."],
["A monthly export of the account console billing PDF.","No es automático ni diario."]],
k:"Lakehouse Alerts sobre system tables: coste, anomalías y notificaciones."},

{d:4,q:"A CI pipeline must trigger an existing Lakeflow Job after deployment, wait for it to finish, and fail the build if the run did not succeed. Which approach is the most appropriate?",
es:"Un pipeline de CI debe lanzar un Lakeflow Job existente tras el despliegue, esperar a que termine y hacer fallar la build si la ejecución no tuvo éxito. ¿Qué enfoque es el más adecuado?",
code:`from databricks.sdk import WorkspaceClient
w = WorkspaceClient()`,
o:[["Call w.jobs.run_now_and_wait(job_id=JOB_ID) and exit with an error unless run.state.result_state is SUCCESS.","Correcta. El SDK de Python lanza y espera la ejecución; la build decide según result_state."],
["Call w.jobs.run_now(job_id=JOB_ID) and exit immediately, because the run id is all the build needs to report success.","No espera ni valida el resultado."],
["Poll the job's Spark UI URL with curl.","La Spark UI no es una API de estado de jobs."],
["Read system.lakeflow.job_run_timeline every second until a row appears.","Las system tables tienen latencia de ingesta y no son adecuadas para control síncrono en CI."]],
k:"Monitorización programática: REST API, CLI y SDK de Python para Lakeflow Jobs."},

/* ---------- S5 · Cost & Performance (9) ---------- */
{d:5,q:"An 800 GB Delta table is partitioned by customer_id (about 2 million distinct values). Queries filter by customer_id and event_date. The table has millions of small files and queries are slow. What is the recommended layout?",
es:"Una tabla Delta de 800 GB está particionada por customer_id (~2 millones de valores). Las consultas filtran por customer_id y event_date. La tabla tiene millones de ficheros pequeños y las consultas son lentas. ¿Cuál es el diseño recomendado?",
o:[["Recreate it without partitions using Liquid Clustering: CLUSTER BY (customer_id, event_date).","Correcta. Particionar por una columna de alta cardinalidad en una tabla < varios TB genera small files; Liquid Clustering agrupa datos por varias claves sin ese problema."],
["Keep the partitioning and add OPTIMIZE ... ZORDER BY (event_date) daily to compact the small files.","ZORDER trabaja dentro de cada partición; no arregla la explosión de particiones diminutas."],
["Partition by both customer_id and event_date.","Multiplica aún más el número de particiones y de ficheros pequeños."],
["Disable data skipping statistics to speed up writes, accepting slower reads on filtered queries.","Empeora las lecturas: el data skipping depende de esas estadísticas."]],
k:"Liquid Clustering vs. Partitioning/ZORDER según tamaño de tabla y cardinalidad."},

{d:5,q:"A Unity Catalog managed table serves many teams whose query filters change frequently. The team does not want to choose or maintain clustering keys manually. Predictive Optimization is enabled. What should they do?",
es:"Una tabla gestionada de Unity Catalog sirve a muchos equipos cuyos filtros cambian con frecuencia. El equipo no quiere elegir ni mantener claves de clustering manualmente. Predictive Optimization está habilitado. ¿Qué deben hacer?",
o:[["ALTER TABLE ... CLUSTER BY AUTO, so Databricks picks and evolves the keys from the query workload.","Correcta. CLUSTER BY AUTO (en tablas gestionadas con Predictive Optimization) elige y adapta las claves según el historial de consultas."],
["Partition the table by every column that appears in WHERE clauses, so each filter prunes files.","Genera sobre-particionado y small files."],
["Schedule OPTIMIZE ZORDER BY on all columns weekly, so every filter benefits from data skipping.","ZORDER sobre muchas columnas pierde eficacia y requiere mantenimiento manual."],
["Convert the table to an external table so that clustering is managed automatically by the cloud storage.","Es al revés: la selección automática requiere tablas gestionadas de Unity Catalog."]],
k:"CLUSTER BY AUTO y Predictive Optimization."},

{d:5,q:"Deletion vectors were enabled on a table that receives frequent small MERGE operations. Write latency improved, but after several weeks reads are slower because many files carry deletion vectors. What resolves this while keeping the benefit?",
es:"Se habilitaron deletion vectors en una tabla con MERGE pequeños y frecuentes. La latencia de escritura mejoró, pero tras varias semanas las lecturas son más lentas porque muchos ficheros llevan deletion vectors. ¿Qué lo resuelve manteniendo el beneficio?",
o:[["Run OPTIMIZE (or let Predictive Optimization run it) to rewrite files and apply deletion vectors; REORG ... APPLY (PURGE) forces it.","Correcta. La compactación aplica los deletion vectors acumulados; REORG ... APPLY (PURGE) fuerza la reescritura de ficheros afectados."],
["Disable deletion vectors on the table and leave the existing files as they are, because the deleted rows are already removed from them.","Vuelve la amplificación de escritura y los deletion vectors existentes siguen ahí."],
["Run VACUUM with RETAIN 0 HOURS to remove the soft-deleted rows from the data files immediately.","VACUUM elimina ficheros ya no referenciados; no materializa deletion vectors y RETAIN 0 es peligroso."],
["Increase spark.sql.shuffle.partitions for the reads.","El coste extra viene de leer y aplicar los vectores, no del shuffle."]],
k:"Deletion Vectors en MERGE/UPDATE/DELETE y su mantenimiento."},

{d:5,q:"A team maintains 400 external Delta tables and runs their own OPTIMIZE, VACUUM and ANALYZE jobs. They want Databricks to schedule this maintenance automatically based on usage. What must change?",
es:"Un equipo mantiene 400 tablas Delta externas y ejecuta sus propios jobs de OPTIMIZE, VACUUM y ANALYZE. Quieren que Databricks programe este mantenimiento automáticamente según el uso. ¿Qué debe cambiar?",
o:[["Migrate them to Unity Catalog managed tables, where Predictive Optimization automates OPTIMIZE, VACUUM and ANALYZE.","Correcta. Predictive Optimization actúa sobre tablas gestionadas de Unity Catalog, reduciendo la carga operativa."],
["Enable Predictive Optimization on the external location that stores the tables, so the external tables are maintained.","No se aplica a tablas externas."],
["Enable delta.autoOptimize.optimizeWrite on each external table.","Optimized writes mejora el tamaño en escritura, pero no programa VACUUM ni ANALYZE."],
["Convert the tables to Parquet so maintenance is no longer needed.","Pierde ACID, time travel y las optimizaciones de Delta."]],
k:"Unity Catalog managed tables y Predictive Optimization."},

{d:5,q:"Dashboards on a classic cluster with SSD-backed workers read the same Delta tables hundreds of times per hour. The tables are updated every 15 minutes. Which mechanism accelerates these repeated reads while always reflecting the latest data?",
es:"Dashboards sobre un clúster clásico con workers con SSD leen las mismas tablas Delta cientos de veces por hora. Las tablas se actualizan cada 15 minutos. ¿Qué mecanismo acelera estas lecturas repetidas reflejando siempre los datos más recientes?",
o:[["The Delta (disk) cache, which keeps copies of remote Parquet files on workers' local SSDs and detects changes.","Correcta. La disk cache acelera lecturas repetidas y es consistente: los ficheros nuevos o modificados se leen de nuevo."],
["df.cache() on each table at cluster start, so the data stays in executor memory for the dashboard queries all day.","La caché de Spark en memoria es por sesión, no se invalida sola y daría datos obsoletos."],
["CACHE TABLE executed once a day.","Mismo problema: instantánea no actualizada y ocupación de memoria."],
["Increasing the driver memory.","Las lecturas se ejecutan en los executors; la memoria del driver no ayuda."]],
k:"Delta cache (disk cache) vs. caché de Spark."},

{d:5,q:"Change Data Feed is enabled on silver.customers. A downstream job reads table_changes('silver.customers', last_version + 1) and upserts into gold. Which rows should feed the MERGE so the target reflects the final state?",
es:"Change Data Feed está activo en silver.customers. Un job posterior lee table_changes('silver.customers', last_version + 1) y hace upsert en gold. ¿Qué filas deben alimentar el MERGE para que el destino refleje el estado final?",
o:[["Insert, update_postimage and delete rows, keeping the latest _commit_version per key and applying deletes in the MERGE.","Correcta. update_preimage es el valor anterior; para aplicar el estado final se usan insert, update_postimage y delete, y la última versión por clave."],
["All rows, including update_preimage, so that both the old and new values of each key are upserted into gold.","Las preimágenes reescribirían valores antiguos sobre el destino."],
["Only rows with _change_type = 'insert', because updates and deletes are re-emitted as new insert rows downstream.","Perdería actualizaciones y borrados."],
["Only update_preimage rows, because they contain the full row.","Contienen el valor previo al cambio, no el nuevo."]],
k:"Change Data Feed: _change_type, _commit_version y propagación incremental."},

{d:5,q:"A query on a 20 TB table clustered by event_ts scans every file. The query profile shows \"files pruned: 0\". The filter is shown below. What is the most likely cause and fix?",
es:"Una consulta sobre una tabla de 20 TB con clustering por event_ts escanea todos los ficheros. El Query Profile muestra \"files pruned: 0\". El filtro es el siguiente. ¿Cuál es la causa más probable y la solución?",
code:`WHERE date_format(event_ts, 'yyyy-MM') = '2026-10'`,
o:[["A function on the column defeats min/max data skipping; use a range predicate: event_ts >= '2026-10-01' AND event_ts < '2026-11-01'.","Correcta. Las estadísticas min/max solo se aprovechan con predicados sobre la columna; la función impide el pruning."],
["The table needs to be partitioned by event_ts, because clustering keys do not enable file pruning on timestamp columns.","Particionar por un timestamp de alta cardinalidad generaría small files; el problema es el predicado."],
["Enable the disk cache.","Acelera la lectura de ficheros, pero seguiría leyendo todos."],
["Increase the SQL warehouse size.","Más cómputo para leer lo mismo: no corrige la falta de pruning."]],
k:"Query Profile: ineficiencias de data skipping."},

{d:5,q:"A join stage runs for 45 minutes. In the Spark UI, 199 of 200 tasks finish in under a minute, while one task reads 180 GB of shuffle data and spills to disk. The join key is customer_id, and a few internal test accounts have hundreds of millions of rows. What should the engineer do?",
es:"Una etapa de join dura 45 minutos. En la Spark UI, 199 de 200 tareas terminan en menos de un minuto, mientras una lee 180 GB de shuffle y hace spill a disco. La clave es customer_id y unas pocas cuentas internas de prueba tienen cientos de millones de filas. ¿Qué debe hacer el ingeniero?",
o:[["Treat it as data skew: use AQE skew-join handling, isolate the hot keys, or salt the key.","Correcta. Una única tarea gigante en el shuffle indica skew; AQE puede dividir particiones sesgadas y el salting/filtrado de claves calientes lo corrige."],
["Increase driver memory so that the 180 GB of shuffle data can be held by the driver.","El trabajo sesgado ocurre en un executor, no en el driver."],
["Use coalesce(1) before the join so that a single task handles the data without shuffle skew.","Concentraría todo en una tarea, empeorándolo."],
["Broadcast both sides of the join.","El lado grande no cabe en memoria para broadcast."]],
k:"Diagnóstico de data skew y spill con Spark UI / Query Profile."},

{d:5,q:"A query joins a 6 TB fact table with a 40 MB dimension table. The query profile shows a SortMergeJoin with a large shuffle of the fact table. What is the most effective optimization?",
es:"Una consulta une una tabla de hechos de 6 TB con una dimensión de 40 MB. El Query Profile muestra un SortMergeJoin con un gran shuffle de la tabla de hechos. ¿Cuál es la optimización más eficaz?",
o:[["Broadcast the 40 MB dimension (BROADCAST hint or higher autoBroadcastJoinThreshold) so the fact table is not shuffled.","Correcta. Difundir la tabla pequeña a cada executor elimina el shuffle de la tabla grande."],
["Broadcast the fact table so the dimension is read only once on each executor.","6 TB no caben en la memoria de los executors."],
["Repartition both tables to 10,000 partitions so each sort-merge task handles less data and the shuffle becomes cheaper.","Aumenta el coste del shuffle en lugar de eliminarlo."],
["Convert the dimension table to CSV.","Empeora la lectura y no cambia la estrategia de join."]],
k:"Query Profile: broadcast hash join vs. sort-merge join."},

/* ---------- S6 · Security & Compliance (5) ---------- */
{d:6,q:"An organization has 600 tables, and new ones are created weekly. Any column tagged with the governed tag pii = email must be masked for everyone except the privacy_officers group, without editing each table. What should the engineer implement?",
es:"Una organización tiene 600 tablas y se crean nuevas cada semana. Cualquier columna con la governed tag pii = email debe enmascararse para todos excepto el grupo privacy_officers, sin editar cada tabla. ¿Qué debe implementar el ingeniero?",
o:[["A catalog-level ABAC policy applying a mask UDF to columns tagged pii = email, with privacy_officers excepted.","Correcta. Las políticas ABAC se evalúan sobre tags gobernadas y se aplican automáticamente a tablas actuales y futuras del ámbito."],
["ALTER TABLE ... ALTER COLUMN ... SET MASK on each of the 600 tables, scripted again whenever a new table is created.","No escala y no cubre tablas futuras."],
["A dynamic view per table with CASE expressions.","Duplica objetos y no protege la tabla base."],
["A free-form (non-governed) tag on each column.","Las tags no gobernadas no pueden usarse para políticas ABAC ni impiden que cualquiera las cambie."]],
k:"ABAC con governed tags para column masks a escala."},

{d:6,q:"The following mask is applied to hr.employees.ssn. Members of the account-level group hr_admins still see masked values. What should be changed?",
es:"La siguiente máscara está aplicada a hr.employees.ssn. Los miembros del grupo de cuenta hr_admins siguen viendo valores enmascarados. ¿Qué hay que cambiar?",
code:`CREATE OR REPLACE FUNCTION sec.mask_ssn(ssn STRING)
RETURN CASE WHEN is_member('hr_admins') THEN ssn
            ELSE concat('***-**-', right(ssn, 4)) END;

ALTER TABLE hr.employees ALTER COLUMN ssn SET MASK sec.mask_ssn;`,
o:[["Use is_account_group_member('hr_admins') instead of is_member, which checks workspace-local groups.","Correcta. is_member comprueba grupos locales del workspace; para grupos de cuenta (los de Unity Catalog) se usa is_account_group_member."],
["Grant SELECT on hr.employees to hr_admins again, since the mask is not applied to users that hold SELECT directly.","El permiso SELECT no altera el resultado de la función de máscara."],
["Replace the mask with a row filter.","Un row filter oculta filas, no enmascara columnas."],
["Use current_user() = 'hr_admins'.","current_user devuelve el usuario, no un grupo."]],
k:"Column masks y is_account_group_member()."},

{d:6,q:"Analysts must join customer activity across three tables by email, but must never see the email itself. Re-identification by analysts must not be possible, and joins must remain consistent across tables and over time. Which technique fits best?",
es:"Los analistas deben unir actividad de clientes entre tres tablas por email, pero nunca deben ver el email. No debe ser posible que los analistas reidentifiquen, y los joins deben ser consistentes entre tablas y en el tiempo. ¿Qué técnica encaja mejor?",
o:[["Pseudonymize with a keyed deterministic hash, e.g. sha2(concat(email, secret('privacy', 'salt')), 256), in every table.","Correcta. Un hash determinista con salt secreto produce el mismo token para el mismo email (joins consistentes) sin exponerlo; sigue siendo dato personal pseudonimizado según GDPR."],
["Replace each email with a random uuid() per row.","Rompe los joins: el mismo email tendría tokens distintos."],
["Generalize email to its domain only.","Pierde la capacidad de identificar al cliente para el join."],
["sha2(email, 256) without a salt, since a SHA-256 digest is irreversible and therefore analysts cannot re-identify anyone.","Vulnerable a ataques de diccionario: los analistas podrían reidentificar emails conocidos."]],
k:"Anonimización y pseudonimización: hashing con salt, tokenización, generalización."},

{d:6,q:"Raw events with PII are ingested continuously by a streaming pipeline. Data engineers need the raw values; analysts must only ever see masked values in batch and streaming reads. What is the recommended design with Unity Catalog?",
es:"Eventos en bruto con PII se ingieren continuamente con un pipeline streaming. Los ingenieros necesitan los valores en bruto; los analistas solo deben ver valores enmascarados, tanto en lecturas batch como streaming. ¿Cuál es el diseño recomendado con Unity Catalog?",
o:[["Restrict bronze, tag silver PII columns with governed tags, and enforce ABAC or column masks in Unity Catalog on every read path.","Correcta. Las máscaras de UC se aplican en tiempo de lectura independientemente del motor o modo, y el acceso a bronze se restringe con permisos."],
["Mask the data in the BI tool layer only.","Cualquier acceso por notebook, SQL o API vería los datos en bruto."],
["Write two physical copies of every table, one masked and one raw, with the same permissions on both, and sync them nightly.","Duplica almacenamiento y lógica, y con los mismos permisos no protege nada."],
["Rely on analysts not selecting PII columns.","No es un control técnico."]],
k:"Pipelines PII en batch y streaming con controles de Unity Catalog."},

{d:6,q:"A GDPR erasure request requires that a customer's rows be physically removed from a Delta table that has deletion vectors enabled. Which sequence achieves physical removal?",
es:"Una solicitud de borrado GDPR exige eliminar físicamente las filas de un cliente de una tabla Delta con deletion vectors habilitados. ¿Qué secuencia consigue el borrado físico?",
o:[["DELETE the rows, run REORG TABLE ... APPLY (PURGE) to rewrite the affected files, then VACUUM after the retention period passes.","Correcta. Con deletion vectors, DELETE solo marca filas; REORG ... APPLY (PURGE) reescribe los ficheros y VACUUM elimina los antiguos tras la retención."],
["DELETE the rows; with deletion vectors the data is physically removed from storage as soon as the commit succeeds.","Los datos siguen en ficheros antiguos (time travel) y, con DV, incluso en los ficheros actuales."],
["DELETE, then immediately VACUUM ... RETAIN 0 HOURS after setting spark.databricks.delta.retentionDurationCheck.enabled = false, with deletion vectors still pending.","Sin REORG los ficheros con DV siguen referenciados y VACUUM no los borra; además RETAIN 0 puede romper lectores y streams concurrentes."],
["DROP the table and recreate it from a backup.","Desproporcionado y la copia de seguridad también contendría al cliente."]],
k:"Borrado GDPR: DELETE + REORG PURGE + VACUUM y retentionDurationCheck."},

/* ---------- S7 · Governance (3) ---------- */
{d:7,q:"The analysts group was granted SELECT on the catalog sales. A new schema sales.emea with new tables is created later. Analysts get a permission error when querying sales.emea.orders. Assuming no other grants, what is missing?",
es:"Al grupo analysts se le concedió SELECT sobre el catálogo sales. Más tarde se crea el esquema sales.emea con tablas nuevas. Los analistas reciben un error de permisos al consultar sales.emea.orders. Sin otros permisos, ¿qué falta?",
o:[["USE SCHEMA on sales.emea (or on the catalog) plus USE CATALOG; SELECT is already inherited.","Correcta. SELECT se hereda hacia esquemas y tablas, incluidos los futuros, pero para acceder hacen falta USE CATALOG y USE SCHEMA."],
["SELECT must be granted again on every new table, because grants are not inherited by new objects.","Los privilegios concedidos en un nivel superior se heredan a objetos futuros."],
["Analysts must become owners of the new schema.","La propiedad no es necesaria para leer."],
["The grant only applies to tables that existed at grant time.","La herencia de Unity Catalog incluye objetos creados después."]],
k:"Modelo de herencia de permisos en Unity Catalog y privilegios USE."},

{d:7,q:"SELECT was granted on schema finance.reporting to the analysts group. One table in that schema, salaries, must not be readable by analysts. An engineer runs REVOKE SELECT ON TABLE finance.reporting.salaries FROM analysts, but analysts can still read it. Why, and what is the right fix?",
es:"Se concedió SELECT sobre el esquema finance.reporting al grupo analysts. Una tabla del esquema, salaries, no debe ser legible por los analistas. Un ingeniero ejecuta REVOKE SELECT ON TABLE ... FROM analysts, pero siguen pudiendo leerla. ¿Por qué y cuál es la solución?",
o:[["Unity Catalog has no DENY for SELECT and cannot revoke an inherited grant on a child; move salaries or grant per table.","Correcta. REVOKE en el hijo no anula un permiso heredado del padre; hay que reestructurar los permisos o mover la tabla."],
["The REVOKE takes effect only after the next metastore sync, so the analysts keep access until the sync completes.","Los cambios de permisos son inmediatos; no hay sincronización pendiente."],
["Use DENY SELECT ON TABLE finance.reporting.salaries for the analysts group, which overrides the inherited schema grant.","Unity Catalog no admite DENY SELECT: las políticas DENY de ABAC (Beta) solo niegan MANAGE ACCESS CONTROL."],
["Transfer ownership of salaries to the analysts group.","Daría a los analistas control total sobre la tabla."]],
k:"Herencia de privilegios en Unity Catalog: modelo aditivo, sin DENY."},

{d:7,q:"The governance team tags columns with the governed tag pii and adds comments to every table. They now need a SQL query that lists every column tagged pii across all catalogs for an audit report. Which source should they use?",
es:"El equipo de gobierno etiqueta columnas con la governed tag pii y añade comentarios a todas las tablas. Ahora necesitan una consulta SQL que liste todas las columnas con tag pii en todos los catálogos para un informe de auditoría. ¿Qué fuente deben usar?",
o:[["system.information_schema.column_tags, filtered on tag_name = 'pii'.","Correcta. Las tags de Unity Catalog se exponen en information_schema (catalog_tags, schema_tags, table_tags, column_tags), consultables por SQL."],
["DESCRIBE HISTORY on each table, reading the tag operations in the operationParameters.","Muestra operaciones Delta, no tags de columna."],
["system.access.audit only, filtering the tag-assignment events of the last 90 days.","Registra acciones de asignación de tags, no el estado actual de forma directa."],
["SHOW TBLPROPERTIES on each table in a loop, searching for the governed tag pii.","Las tags de UC no son propiedades de tabla Delta."]],
k:"Tags y comentarios para descubribilidad y su consulta vía information_schema."},

/* ---------- S8 · Debugging & Deploying (6) ---------- */
{d:8,q:"A job task fails after 40 minutes. The driver log shows java.lang.OutOfMemoryError: Java heap space right after the line result = spark.table(\"gold.sales\").toPandas(). Executors show no errors. What is the right remediation?",
es:"Una tarea de un job falla tras 40 minutos. El log del driver muestra java.lang.OutOfMemoryError: Java heap space justo después de result = spark.table(\"gold.sales\").toPandas(). Los executors no muestran errores. ¿Cuál es la solución adecuada?",
o:[["Do not collect the full table on the driver: keep processing distributed, or aggregate or limit before toPandas().","Correcta. toPandas()/collect() traen todos los datos al driver; la solución es no centralizar datos grandes."],
["Add more worker nodes to the cluster so the executors share the table and the driver heap holds less of it.","El fallo está en el driver; más workers no amplían su memoria."],
["Increase spark.sql.shuffle.partitions.","No hay un problema de shuffle."],
["Enable the Delta cache.","La caché de disco de los workers no reduce lo que recibe el driver."]],
k:"Diagnóstico con driver logs: OOM en el driver por collect/toPandas."},

{d:8,q:"A nightly job has 6 tasks. Tasks 1 to 3 succeeded (2 hours of work); task 4 failed because the job parameter run_date was set to the wrong date, and tasks 5 and 6 were skipped. What is the most efficient way to recover?",
es:"Un job nocturno tiene 6 tareas. Las tareas 1 a 3 terminaron bien (2 horas de trabajo); la 4 falló porque el parámetro run_date tenía una fecha incorrecta y la 5 y 6 se omitieron. ¿Cuál es la forma más eficiente de recuperarse?",
o:[["Repair the run with the corrected run_date parameter, so only task 4 and its dependents run again.","Correcta. Job Repair reejecuta solo las tareas fallidas y sus dependientes, y permite sobrescribir parámetros."],
["Trigger a new full run with the corrected parameter, which also repeats the 2 hours of work from tasks 1 to 3.","Repite 2 horas de trabajo ya realizado."],
["Edit the job definition to remove tasks 1 to 3 and run it again.","Altera la definición de producción y es propenso a errores."],
["Run the notebook of task 4 manually and mark the job as succeeded.","Pierde trazabilidad y no ejecuta las tareas dependientes dentro del job."]],
k:"Job Repairs con parameter overrides."},

{d:8,q:"After merging to main, CI must deploy a bundle to the production workspace in a reproducible and auditable way. Which pipeline is the most appropriate?",
es:"Tras hacer merge a main, CI debe desplegar un bundle en el workspace de producción de forma reproducible y auditable. ¿Qué pipeline es el más adecuado?",
o:[["As a service principal (OAuth): databricks bundle validate -t prod, then databricks bundle deploy -t prod, then optional smoke tests.","Correcta. validate detecta errores de configuración, deploy aplica los recursos del target y una identidad de servicio evita depender de usuarios."],
["Use a developer's personal access token and run databricks bundle deploy -t dev, then promote the workspace by hand.","Identidad personal y target equivocado."],
["Run databricks bundle run -t prod before deploying, to check the job works.","run ejecuta lo ya desplegado; hay que desplegar antes."],
["Export the notebooks with the workspace CLI after each merge and import them into production, folder by folder, from a laptop.","No despliega jobs, pipelines ni configuración declarativa."]],
k:"Despliegue con Declarative Automation Bundles: validate / deploy / run y CI/CD."},

{d:8,q:"Several developers deploy the same bundle to the shared dev workspace. Their jobs overwrite each other and scheduled triggers start running in dev. Which target setting addresses both problems?",
es:"Varios desarrolladores despliegan el mismo bundle en el workspace de dev compartido. Sus jobs se sobrescriben entre sí y los triggers programados se ejecutan en dev. ¿Qué configuración de target resuelve ambos problemas?",
o:[["mode: development on the dev target, which prefixes resource names per user and pauses schedules.","Correcta. El modo development aísla los recursos por usuario (prefijo [dev usuario]) y pausa schedules/triggers."],
["mode: production on the dev target, which gives each developer an isolated copy of every resource.","Production valida configuraciones de producción; no aísla por usuario."],
["A separate databricks.yml per developer.","Duplica la configuración y rompe la fuente única."],
["Deploying with --force-lock.","Solo fuerza el bloqueo de despliegue; no evita colisiones ni pausa schedules."]],
k:"Modos de target de bundles: development vs. production."},

{d:8,q:"A team without bundles keeps notebooks in Git. Production jobs must always run the reviewed code on main, and nobody should edit code directly in production. Which Git-based CI/CD workflow fits?",
es:"Un equipo sin bundles guarda sus notebooks en Git. Los jobs de producción deben ejecutar siempre el código revisado de main y nadie debe editar código directamente en producción. ¿Qué flujo de CI/CD basado en Git encaja?",
o:[["On each merge, CI (as a service principal) updates a production Git folder to the latest main, and jobs run notebooks from it.","Correcta. Una Git folder de producción propiedad de un service principal, actualizada por CI tras el merge, garantiza que solo se ejecuta código revisado."],
["Developers commit directly from the production Git folder.","Permite editar en producción y salta la revisión."],
["Copy the notebooks manually from a developer's Git folder into the production workspace after each review meeting.","Manual, sin trazabilidad e inconsistente con main."],
["Point production jobs to each developer's personal Git folder.","Ejecutaría código no revisado y dependiente de usuarios."]],
k:"CI/CD con Databricks Git folders."},

{d:8,q:"A job stage that used to take 5 minutes now takes 50. Which Spark UI information helps the most to determine whether the slowdown is caused by data skew?",
es:"Una etapa de un job que tardaba 5 minutos ahora tarda 50. ¿Qué información de la Spark UI ayuda más a determinar si la ralentización se debe a data skew?",
o:[["The stage's task summary metrics: max vs. median task duration and shuffle read size, plus spill.","Correcta. Una gran diferencia entre máximo y mediana en duración y shuffle read es la firma del skew."],
["The Environment tab with Spark configuration values, to see whether the skew join setting is enabled.","Muestra configuración, no distribución de trabajo entre tareas."],
["The total number of jobs in the Jobs tab.","No revela desequilibrio entre tareas."],
["The list of executors' JVM versions.","Irrelevante para el skew."]],
k:"Spark UI: métricas por tarea para diagnosticar skew y spill."},

/* ---------- S9 · Data Modeling (3) ---------- */
{d:9,q:"A streaming job writes to a Delta table every 30 seconds and produces thousands of 2 MB files per day. Downstream queries are slow due to the small files. Which approach maintains balanced file sizes with the least operational effort?",
es:"Un job streaming escribe en una tabla Delta cada 30 segundos y produce miles de ficheros de 2 MB al día. Las consultas posteriores son lentas por los ficheros pequeños. ¿Qué enfoque mantiene tamaños de fichero equilibrados con el menor esfuerzo operativo?",
o:[["Use a Unity Catalog managed table with Predictive Optimization (or optimized writes plus auto compaction).","Correcta. La compactación automática (predictive optimization, optimizeWrite/autoCompact) mantiene ficheros equilibrados sin jobs manuales."],
["Increase the trigger interval to 24 hours, which writes fewer, larger files but delays the data by up to a day.","Reduce ficheros a costa de destruir la latencia del streaming."],
["Partition the table by ingestion second.","Empeora drásticamente el problema de small files."],
["Run repartition(1000) before each write.","Genera aún más ficheros pequeños por micro-batch."]],
k:"Diseño físico Delta: compactación y tamaño equilibrado de ficheros."},

{d:9,q:"A star schema has a 300 TB fact_sales table. Most queries filter on date_key and join to dim_store on store_key. Partitioning by store_key was previously tried and produced small files. Which physical design aligns best with these access patterns?",
es:"Un esquema en estrella tiene una tabla fact_sales de 300 TB. La mayoría de consultas filtran por date_key y unen con dim_store por store_key. Ya se probó particionar por store_key y generó ficheros pequeños. ¿Qué diseño físico se alinea mejor con estos patrones de acceso?",
o:[["Liquid Clustering on fact_sales by (date_key, store_key), the main filter and join keys.","Correcta. Alinear las claves de clustering con los filtros y joins más frecuentes maximiza el data skipping sin crear small files."],
["Partition by date_key and store_key together.","Multiplica las particiones y los ficheros pequeños."],
["Cluster by a surrogate sale_id column.","Nadie filtra por sale_id; no mejora el data skipping."],
["Denormalize every dimension into a single wide table, with no clustering, so that no joins are needed.","Aumenta el tamaño y no resuelve el escaneo completo."]],
k:"Modelado físico: alinear clustering con patrones de filtro y join."},

{d:9,q:"Gross margin is defined differently across 12 dashboards, and each dashboard recomputes heavy joins at query time. The team defines a Unity Catalog metric view over a materialized view of daily pre-aggregated sales. How do dashboards query the governed KPI, and what does this design provide?",
es:"El margen bruto se define de forma distinta en 12 dashboards y cada uno recalcula joins pesados en tiempo de consulta. El equipo define una metric view de Unity Catalog sobre una materialized view de ventas pre-agregadas diarias. ¿Cómo consultan los dashboards el KPI gobernado y qué aporta este diseño?",
o:[["SELECT region, MEASURE(gross_margin) FROM sales_metrics GROUP BY region, with the heavy aggregation precomputed by the materialized view.","Correcta. La metric view da una definición única y gobernada (consultada con MEASURE) y la MV aporta rendimiento con pre-cálculo incremental."],
["SELECT region, SUM(gross_margin) FROM sales_metrics GROUP BY region, because a metric view behaves like a normal table.","Las medidas de una metric view se consultan con MEASURE(); no se re-agregan como columnas normales."],
["Each dashboard keeps its own SQL but adds a COMMENT pointing to the metric view.","Mantiene definiciones divergentes."],
["Replace the materialized view with a streaming table, because a metric view cannot read from a materialized view and needs an incremental source.","Una metric view puede definirse sobre tablas, vistas o MVs; y una streaming table no es adecuada para agregados que cambian."]],
k:"Materialized Views + Unity Catalog Metric Views para KPIs gobernados."}
];

export const STUDY: Record<number, Topic[]> = {
1:[
{t:"Declarative Automation Bundles (databricks.yml)",s:"Declarative Automation Bundles databricks.yml targets",
b:["Infraestructura como código: un `databricks.yml` declara `bundle`, `include`, `variables`, `artifacts`, `resources` (jobs, pipelines…) y `targets`.",
"Estructura típica de proyecto: `src/` (código y paquete Python), `resources/` (YAML de jobs y pipelines), `tests/` (pytest) y `databricks.yml` en la raíz.",
"Ciclo de vida por CLI: `databricks bundle init` → `validate` → `deploy -t <target>` → `run -t <target> <recurso>` → `destroy`.",
"Variables: se declaran con `default`, se sobrescriben por target (`targets.prod.variables`) o con `--var=\"clave=valor\"`, y se referencian como `${var.nombre}`.",
"Si una variable recibe valor de varios sitios, gana el de más prioridad: 1) `--var` en la CLI, 2) la variable de entorno `BUNDLE_VAR_<nombre>`, 3) el fichero `.databricks/bundle/<target>/variable-overrides.json`, 4) `targets.<target>.variables` y 5) el `default`. Ejemplo: con default `dev_sales`, prod con `prod_sales` y `deploy -t prod --var=\"catalog=qa_sales\"`, se usa `qa_sales`.",
"`mode: development`: añade el prefijo `[dev usuario]` a los recursos y pausa schedules y triggers. `mode: production`: valida la configuración de producción y se usa con un service principal."],
c:`bundle:
  name: sales_etl
variables:
  catalog:
    default: dev_sales
targets:
  dev:
    mode: development
    default: true
  prod:
    mode: production
    variables:
      catalog: prod_sales
resources:
  jobs:
    nightly:
      name: nightly-\${var.catalog}`,
x:["DABs / Databricks Asset Bundles es el nombre ANTIGUO. En el examen aparece como Declarative Automation Bundles.","`bundle run` ejecuta lo ya desplegado: primero hay que hacer deploy."],
l:[["Documentación de bundles","dev-tools/bundles/"],["Variables y sustituciones","dev-tools/bundles/variables"],["Modos de despliegue","dev-tools/bundles/deployment-modes"]]},
{t:"Dependencias: PyPI, wheels y serverless",s:"serverless environment dependencies wheel",
b:["En cómputo serverless las dependencias van en un entorno (`environments` → `spec.dependencies`) y la tarea lo usa con `environment_key`. Ahí no hay init scripts ni librerías de clúster.",
"En cómputo clásico se usa `libraries` en la tarea o librerías de clúster.",
"Un wheel local se construye con `artifacts` (type: whl) y se referencia como `./dist/*.whl`.",
"Para resolver conflictos: fija versiones (`paquete==x.y`), no sobrescribas paquetes del runtime sin motivo y revisa la versión del entorno serverless."],
c:`environments:
  - environment_key: default
    spec:
      environment_version: "3"
      dependencies:
        - ./dist/*.whl
        - requests==2.32.3
tasks:
  - task_key: run_etl
    environment_key: default
    python_wheel_task:
      package_name: sales_etl
      entry_point: main`,
x:["`libraries:` en una tarea serverless con wheel → ModuleNotFoundError. La solución es usar environments."],
l:[["Dependencias en serverless","compute/serverless/dependencies"],["Librerías","libraries/"]]},
{t:"UDFs: nativas, Python, Pandas y Unity Catalog",s:"pandas UDF python UDF unity catalog functions",
b:["Orden de preferencia por rendimiento: 1) funciones nativas de SQL/Spark, 2) Pandas UDF (vectorizada con Apache Arrow), 3) Python UDF escalar (serializa fila a fila: la más lenta).",
"Pandas UDF: `@pandas_udf(\"double\")` sobre `pd.Series → pd.Series`, ideal para modelos ML y cálculos numéricos por lotes.",
"Funciones de Unity Catalog (`CREATE FUNCTION cat.sch.f(...) RETURNS ... RETURN ...`, o `LANGUAGE PYTHON`): gobernadas, reutilizables desde SQL warehouses, notebooks y pipelines; se controlan con el privilegio `EXECUTE`.",
"`spark.udf.register` crea una función temporal de sesión: no está gobernada."],
c:`import pandas as pd
from pyspark.sql.functions import pandas_udf

@pandas_udf("double")
def score(x: pd.Series) -> pd.Series:
    return pd.Series(model.predict(x.to_frame()))`,
l:[["UDFs en Databricks","udf/"],["Pandas UDFs","udf/pandas"],["UDFs en Unity Catalog","udf/unity-catalog"]]},
{t:"Lakeflow Pipelines: Streaming Tables vs. Materialized Views",s:"Lakeflow Declarative Pipelines streaming table materialized view",
b:["Streaming Table: cada registro de entrada se procesa una sola vez. Ideal para ingesta append-only, de baja latencia y bajo coste (bronze/silver).",
"Materialized View: resultado precalculado que refleja actualizaciones y borrados de la fuente. Se refresca de forma incremental cuando es posible. Ideal para agregados, joins y gold.",
"Python (API vigente): `from pyspark import pipelines as dp`, `@dp.table`, `@dp.materialized_view`, `dp.create_streaming_table`.",
"SQL: `CREATE OR REFRESH STREAMING TABLE ... AS SELECT * FROM STREAM(...)` y `CREATE OR REFRESH MATERIALIZED VIEW ...`."],
x:["Si el agregado debe reflejar actualizaciones tardías de días anteriores, la respuesta es una MV, no una streaming table.","DLT (Delta Live Tables) es el nombre antiguo. Ahora se llama Lakeflow Pipelines / Spark Declarative Pipelines."],
l:[["Lakeflow Declarative Pipelines","ldp/"],["Streaming tables","ldp/concepts/streaming-tables"],["Materialized views","ldp/concepts/materialized-views"]]},
{t:"AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",s:"AUTO CDC create_auto_cdc_flow stored_as_scd_type",
b:["Sustituye a APPLY CHANGES INTO / `apply_changes()`.",
"Parámetros clave: `keys` (clave primaria), `sequence_by` (orden real de los cambios; resuelve eventos desordenados), `apply_as_deletes`, `stored_as_scd_type` (1 o 2), `track_history_column_list` / `track_history_except_column_list`, `except_column_list`, `ignore_null_updates`.",
"SCD1: guarda solo el estado actual. SCD2: guarda historial con las columnas `__START_AT` y `__END_AT` (la versión vigente tiene `__END_AT` NULL).",
"El destino debe crearse antes con `dp.create_streaming_table(...)`."],
c:`from pyspark import pipelines as dp
from pyspark.sql.functions import col, expr

dp.create_streaming_table("dim_customer")
dp.create_auto_cdc_flow(
    target="dim_customer",
    source="customers_cdc",
    keys=["customer_id"],
    sequence_by=col("op_ts"),
    apply_as_deletes=expr("op = 'D'"),
    except_column_list=["op", "op_ts"],
    stored_as_scd_type=2,
    track_history_column_list=["address", "segment"])`,
l:[["AUTO CDC","ldp/cdc"]]},
{t:"Structured Streaming stateful",s:"structured streaming watermark output mode checkpoint foreachBatch",
b:["`withWatermark(col, \"10 minutes\")` limita el estado en agregaciones y joins. Los eventos que llegan más tarde del umbral se descartan.",
"Modos de salida: `append` (emite cada ventana una vez, cuando el watermark supera su final), `update` (emite las filas cambiadas) y `complete` (reescribe todo el resultado; solo para agregaciones).",
"`checkpointLocation`: uno por consulta. Guarda offsets, commits y estado. Cambiar claves de agrupación u operadores stateful exige un checkpoint nuevo.",
"`foreachBatch` es at-least-once. Para que sea idempotente con Delta, usa `txnAppId` (estable) y `txnVersion` (= batch_id).",
"Structured Streaming imperativo cuando necesitas control fino (foreachBatch, estado arbitrario). Declarative Pipelines para ETL estándar con linaje y recuperación gestionada."],
c:`def upsert(batch_df, batch_id):
    (batch_df.write.format("delta")
        .option("txnAppId", "orders_sink_v1")
        .option("txnVersion", batch_id)
        .mode("append").saveAsTable("silver.orders"))

(events.withWatermark("event_time", "15 minutes")
   .groupBy(window("event_time", "10 minutes"), "store_id").count()
   .writeStream.outputMode("append")
   .option("checkpointLocation", "/Volumes/main/chk/agg")
   .toTable("gold.store_counts"))`,
x:["`startingOffsets` solo se aplica a una consulta sin checkpoint previo.","Nunca compartas un checkpoint entre dos consultas."],
l:[["Watermarks","structured-streaming/watermarks"],["foreachBatch","structured-streaming/foreach"],["Checkpoints","structured-streaming/checkpoints"],["Escrituras idempotentes","structured-streaming/delta-lake"]]},
{t:"Lakeflow Jobs: If/else, For each, task values y cómputo",s:"Lakeflow Jobs if else for each task values",
b:["Task values: `dbutils.jobs.taskValues.set(key, value)` y referencia dinámica `{{tasks.<task>.values.<key>}}`.",
"If/else condition: compara operandos (==, !=, >, >=, <, <=) y las tareas dependientes cuelgan de la rama true o false.",
"For each: itera sobre una lista (estática o de un task value), con `concurrency` configurable. La tarea anidada recibe el elemento con `{{input}}`.",
"Run if: `ALL_SUCCESS`, `AT_LEAST_ONE_SUCCESS`, `ALL_DONE`, `ALL_FAILED`…",
"Cómputo: serverless (modo estándar o performance-optimized), notebooks con nodos de alta memoria, y reintentos desactivados (`max_retries: 0`) en tareas no idempotentes."],
l:[["Lakeflow Jobs","jobs/"],["If/else","jobs/tasks/if-else"],["For each","jobs/tasks/for-each"],["Task values","jobs/task-values"]]},
{t:"Testing: transform, assertDataFrameEqual, assertSchemaEqual",s:"assertDataFrameEqual pyspark testing",
b:["Escribe las transformaciones como funciones puras `DataFrame → DataFrame` y encadénalas con `df.transform(f, *args)`.",
"`assertDataFrameEqual(actual, expected)`: compara esquema y datos, ignora el orden de filas por defecto (`checkRowOrder=False`) y tiene tolerancias `rtol`/`atol` para floats.",
"`assertSchemaEqual(actual.schema, expected.schema)`: recibe StructTypes, no DataFrames.",
"En los bundles, los tests van en `tests/` y se ejecutan con pytest en CI antes del deploy."],
c:`from pyspark.testing import assertDataFrameEqual

def test_add_tax(spark):
    df = spark.createDataFrame([(1, 100.0)], "id INT, amount DOUBLE")
    actual = df.transform(add_tax, 0.21)
    expected = spark.createDataFrame([(1, 100.0, 121.0)], "id INT, amount DOUBLE, total DOUBLE")
    assertDataFrameEqual(actual, expected)`,
l:[["pyspark.testing (Apache Spark)","https://spark.apache.org/docs/latest/api/python/reference/pyspark.testing.html"],["Pruebas unitarias en Databricks","notebooks/testing"]]}],
2:[
{t:"Auto Loader",s:"Auto Loader cloudFiles schemaEvolutionMode rescued data",
b:["`spark.readStream.format(\"cloudFiles\")` con `cloudFiles.format` y `cloudFiles.schemaLocation` (guarda el esquema inferido y su evolución).",
"Detección de ficheros: directory listing (por defecto) o file notification / file events (para volúmenes muy grandes de ficheros).",
"`cloudFiles.schemaEvolutionMode`: `addNewColumns` (por defecto: falla y evoluciona el esquema; al reiniciar continúa), `rescue` (no evoluciona ni falla; lo nuevo va a `_rescued_data`), `failOnNewColumns` y `none`.",
"`_rescued_data` recoge columnas nuevas, tipos no coincidentes y diferencias de mayúsculas, en formato JSON.",
"`cloudFiles.schemaHints` fija tipos concretos sin declarar el esquema completo."],
c:`(spark.readStream.format("cloudFiles")
   .option("cloudFiles.format", "json")
   .option("cloudFiles.schemaLocation", "/Volumes/main/meta/orders_schema")
   .option("cloudFiles.schemaEvolutionMode", "rescue")
   .load("/Volumes/main/raw/orders/")
 .writeStream.option("checkpointLocation", "/Volumes/main/chk/orders")
   .toTable("main.bronze.orders"))`,
l:[["Auto Loader","ingestion/cloud-object-storage/auto-loader/"],["Esquema en Auto Loader","ingestion/cloud-object-storage/auto-loader/schema"],["Modos de detección","ingestion/cloud-object-storage/auto-loader/file-detection-modes"]]},
{t:"Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)",s:"structured streaming kafka",
b:["Kafka: `key` y `value` son binarios. Usa `CAST(value AS STRING)` y luego `from_json` o `parse_json`. Opciones: `kafka.bootstrap.servers`, `subscribe`, `startingOffsets`.",
"Formatos de lectura batch y streaming: Delta, Parquet, JSON, CSV, Iceberg, Avro y binaryFile.",
"CDC incremental hacia tablas Delta o Iceberg con Lakeflow Pipelines (AUTO CDC). Unity Catalog admite tablas Iceberg gestionadas y lectura interoperable."],
l:[["Kafka","connect/streaming/kafka"],["Iceberg en Unity Catalog","iceberg/"]]},
{t:"Lakeflow Connect (CDC gestionado)",s:"Lakeflow Connect SQL Server MySQL PostgreSQL",
b:["Conectores gestionados para SQL Server, MySQL y PostgreSQL (además de SaaS como Salesforce o Workday).",
"Arquitectura para bases de datos: un ingestion gateway extrae los cambios y un pipeline de ingesta gestionado escribe en streaming tables de Unity Catalog.",
"Requisitos en el origen: SQL Server con change tracking o CDC habilitado; MySQL con binlog; PostgreSQL con replicación lógica.",
"Captura inserciones, actualizaciones y borrados sin código propio, y admite SCD1 o SCD2 en el destino."],
l:[["Lakeflow Connect","ingestion/lakeflow-connect/"]]},
{t:"OpenSharing, Clean Rooms y Lakehouse Federation",s:"Delta Sharing open sharing recipient clean rooms query federation",
b:["OpenSharing (antes Delta Sharing): `SHARE` → `ADD TABLE` → `RECIPIENT` → `GRANT SELECT ON SHARE`. No duplica datos.",
"D2D: el destinatario tiene Unity Catalog y se identifica con su sharing identifier. Databricks-to-Open: destinatario sin Databricks, con token o federación OIDC mediante un enlace de activación.",
"Clean Rooms: colaboración con preservación de privacidad. Cada parte aporta tablas, solo se ejecutan notebooks aprobados y solo salen tablas de salida.",
"Lakehouse Federation: consulta sin mover datos. `CREATE CONNECTION` guarda la credencial, `CREATE FOREIGN CATALOG` expone la base y se aplican GRANTs de Unity Catalog."],
c:`CREATE SHARE partner_share;
ALTER SHARE partner_share ADD TABLE main.sales.orders;
CREATE RECIPIENT logistics_partner;           -- sin USING ID: Databricks-to-Open
GRANT SELECT ON SHARE partner_share TO RECIPIENT logistics_partner;

CREATE CONNECTION pg_conn TYPE postgresql
  OPTIONS (host 'pg.prod.internal', port '5432',
           user secret('fed','user'), password secret('fed','pwd'));
CREATE FOREIGN CATALOG pg_sales USING CONNECTION pg_conn OPTIONS (database 'sales');
GRANT USE CATALOG ON CATALOG pg_sales TO analysts;`,
l:[["OpenSharing / Delta Sharing","opensharing"],["Clean Rooms","clean-rooms/"],["Lakehouse Federation","query-federation/"]]}],
3:[
{t:"Funciones de ventana, joins y agregaciones",s:"window functions row_number lag",
b:["Deduplicación: `ROW_NUMBER() OVER (PARTITION BY clave ORDER BY ts DESC, desempate DESC) = 1`. RANK y DENSE_RANK dejan pasar empates.",
"`QUALIFY` filtra directamente por el resultado de una ventana en Databricks SQL.",
"`LAG` / `LEAD` sirven para detectar cambios, calcular deltas y sesionizar sin self-joins.",
"Joins grandes: broadcast de la tabla pequeña; AQE ajusta particiones y skew en tiempo de ejecución."],
c:`SELECT * FROM silver.orders
QUALIFY ROW_NUMBER() OVER (PARTITION BY order_id
                           ORDER BY updated_at DESC, ingest_seq DESC) = 1;`,
l:[["Window functions","sql/language-manual/sql-ref-window-functions"],["QUALIFY","sql/language-manual/sql-ref-syntax-qry-select-qualify"]]},
{t:"Tipo VARIANT",s:"VARIANT parse_json variant_get",
b:["`parse_json(str)` convierte un STRING en VARIANT (falla con JSON inválido). `try_parse_json` devuelve NULL en su lugar.",
"Acceso por ruta: `col:campo.sub[0]::tipo`. Equivale a `variant_get(col, '$.campo.sub[0]', 'tipo')`; `try_variant_get` devuelve NULL si el cast falla.",
"Ventajas: almacenamiento eficiente y consultas rápidas sobre JSON de forma variable sin esquema rígido.",
"Útiles también: `schema_of_variant`, `variant_explode`, `is_variant_null`."],
c:`SELECT payload:device.os::string        AS os,
       payload:items[0].sku::string      AS first_sku,
       try_variant_get(payload, '$.amount', 'decimal(10,2)') AS amount
FROM bronze.events;`,
l:[["VARIANT","semi-structured/variant"],["Consultar VARIANT","semi-structured/variant-json-diff"]]},
{t:"Funciones de IA (ai_query)",s:"ai_query function",
b:["`ai_query(endpoint, request)` invoca un endpoint de model serving desde SQL o pipelines (inferencia batch o streaming).",
"`failOnError => false` devuelve un STRUCT con `response` y `errorMessage`, de modo que los errores no abortan la consulta.",
"`responseFormat` fuerza una salida estructurada (JSON schema).",
"Hay funciones de tarea específicas: `ai_classify`, `ai_extract`, `ai_summarize`, `ai_mask`…"],
c:`SELECT ticket_id,
       ai_query('databricks-meta-llama-3-3-70b-instruct',
                CONCAT('Classify as billing, bug or other: ', body),
                failOnError => false) AS r
FROM silver.tickets;`,
l:[["ai_query","sql/language-manual/functions/ai_query"],["AI Functions","large-language-models/ai-functions"]]},
{t:"Expectativas de calidad (warn, drop, fail, cuarentena)",s:"pipeline expectations quarantine",
b:["`EXPECT (cond)` sin acción solo registra métricas (warn). `ON VIOLATION DROP ROW` descarta la fila. `ON VIOLATION FAIL UPDATE` detiene la actualización.",
"Python: `@dp.expect`, `@dp.expect_or_drop`, `@dp.expect_or_fail` y las variantes `_all` con un diccionario de reglas.",
"Cuarentena: un dataset intermedio con un flag `is_quarantined = NOT(reglas)` y dos destinos filtrados (válidos y cuarentena). Drop no guarda las filas descartadas.",
"Las métricas de cada expectativa se consultan en el event log del pipeline."],
c:`CREATE OR REFRESH STREAMING TABLE silver_payments (
  CONSTRAINT has_email    EXPECT (email IS NOT NULL),
  CONSTRAINT valid_id     EXPECT (payment_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT non_negative EXPECT (amount >= 0) ON VIOLATION FAIL UPDATE
) AS SELECT * FROM STREAM(bronze_payments);`,
l:[["Expectations","ldp/expectations"]]}],
4:[
{t:"System tables",s:"system tables billing audit lakeflow query history",
b:["`system.billing.usage` (consumo por SKU, `usage_metadata.job_id`, `warehouse_id`…) unida con `system.billing.list_prices` (acotando por `price_start_time`/`price_end_time`).",
"`system.compute.clusters` y `system.compute.warehouses` sirven para atribuir el consumo a recursos de cómputo.",
"`system.access.audit`: quién hizo qué y cuándo (`service_name`, `action_name`, `user_identity`, `source_ip_address`, `request_params`).",
"`system.lakeflow.jobs`, `job_tasks`, `job_run_timeline` y `job_task_run_timeline`. Las ejecuciones largas se trocean en intervalos: agrega por run_id.",
"`system.query.history`: consultas en SQL warehouses y serverless (duración, bytes leídos, estado)."],
c:`SELECT u.usage_metadata.job_id,
       SUM(u.usage_quantity * p.pricing.default) AS list_cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name AND u.cloud = p.cloud
 AND u.usage_start_time >= p.price_start_time
 AND (p.price_end_time IS NULL OR u.usage_start_time < p.price_end_time)
WHERE u.usage_date >= current_date() - INTERVAL 30 DAYS
GROUP BY 1 ORDER BY list_cost DESC;`,
l:[["System tables","admin/system-tables/"],["Billing","admin/system-tables/billing"],["Audit logs","admin/system-tables/audit-logs"],["Jobs system tables","admin/system-tables/jobs"]]},
{t:"Event log de pipelines",s:"pipeline event log query",
b:["Se consulta con `event_log(TABLE(cat.sch.tabla))` o `event_log('<pipeline_id>')`, o se publica en una tabla de Unity Catalog.",
"Tipos de evento clave: `flow_progress` (métricas y data quality), `update_progress`, `user_action` y `planning_information`.",
"La calidad está en `details:flow_progress.data_quality.expectations` (registros que pasan y que fallan por expectativa)."],
c:`SELECT timestamp, details:flow_progress.data_quality.expectations
FROM event_log(TABLE(main.sales.silver_orders))
WHERE event_type = 'flow_progress';`,
l:[["Monitorizar con el event log","ldp/monitor-event-logs"]]},
{t:"Alertas y monitorización programática",s:"Databricks SQL alerts",
b:["Alertas de Databricks: una consulta programada con condición y umbral que notifica a destinos (email, Slack, PagerDuty, webhook).",
"Casos típicos: coste y anomalías (system tables), calidad de datos (event log, data quality monitoring), salud de warehouses, eventos de auditoría, calidad de agentes de IA y ramificación de jobs.",
"Notificaciones nativas de Lakeflow Jobs: on start, success, failure y umbral de duración.",
"Automatización: REST API (`/api/2.2/jobs/runs/list`), CLI (`databricks jobs list-runs`) y SDK de Python (`WorkspaceClient().jobs`)."],
c:`from databricks.sdk import WorkspaceClient
w = WorkspaceClient()
run = w.jobs.run_now_and_wait(job_id=123)
if run.state.result_state.value != "SUCCESS":
    raise SystemExit(1)`,
l:[["Alerts","sql/user/alerts/"],["Databricks SDK para Python","https://databricks-sdk-py.readthedocs.io/en/latest/"],["Jobs API","https://docs.databricks.com/api/jobs/v2/run-now"]]}],
5:[
{t:"Liquid Clustering vs. Partitioning / ZORDER",s:"liquid clustering cluster by auto",
b:["Liquid Clustering: `CLUSTER BY (c1, c2)`. Las claves se pueden cambiar sin reescribir la tabla y es incremental con OPTIMIZE. Recomendado para la mayoría de tablas nuevas.",
"`CLUSTER BY AUTO`: Databricks elige y adapta las claves según la carga de consultas. Requiere tabla gestionada de UC y Predictive Optimization.",
"Particionar solo con columnas de baja cardinalidad y tablas muy grandes (cada partición de al menos ~1 GB). Alta cardinalidad provoca small files.",
"ZORDER trabaja dentro de particiones y no es incremental. Liquid Clustering lo sustituye y no se puede combinar con particionado."],
c:`CREATE TABLE main.sales.events (...) CLUSTER BY (customer_id, event_date);
ALTER TABLE main.sales.events CLUSTER BY AUTO;
OPTIMIZE main.sales.events;`,
l:[["Liquid Clustering","tables/clustering"],["Cuándo particionar","tables/partitions"]]},
{t:"Deletion vectors, Predictive Optimization y tablas gestionadas",s:"deletion vectors predictive optimization",
b:["Deletion vectors: MERGE, UPDATE y DELETE marcan filas como borradas sin reescribir los ficheros Parquet, lo que reduce la amplificación de escritura.",
"La compactación (OPTIMIZE o Predictive Optimization) materializa los vectores. `REORG TABLE t APPLY (PURGE)` fuerza la reescritura.",
"Predictive Optimization ejecuta OPTIMIZE, VACUUM y ANALYZE automáticamente según el uso, solo en tablas gestionadas de Unity Catalog.",
"Las tablas gestionadas de UC tienen ciclo de vida y almacenamiento gestionados por Databricks y menos mantenimiento manual."],
c:`ALTER TABLE t SET TBLPROPERTIES ('delta.enableDeletionVectors' = true);
ALTER CATALOG main ENABLE PREDICTIVE OPTIMIZATION;`,
l:[["Deletion vectors","tables/features/deletion-vectors"],["Predictive Optimization","optimizations/predictive-optimization"],["Tablas gestionadas","tables/managed"]]},
{t:"Delta cache y Change Data Feed",s:"disk cache change data feed",
b:["Disk cache (Delta cache): copias locales en el SSD de los workers de ficheros remotos. Es automática, consistente (detecta cambios) y acelera lecturas repetidas. `spark.databricks.io.cache.enabled`.",
"Es distinta de `df.cache()` / `CACHE TABLE`, que viven en la memoria de Spark, son por sesión y pueden quedar obsoletas.",
"CDF: `delta.enableChangeDataFeed = true`. Se lee con `readChangeFeed` / `table_changes()`. Columnas `_change_type` (insert, update_preimage, update_postimage, delete), `_commit_version` y `_commit_timestamp`.",
"Para propagar el estado final usa insert, update_postimage y delete, y quédate con la última versión por clave."],
c:`SELECT * FROM table_changes('silver.customers', 42)
WHERE _change_type != 'update_preimage';

spark.readStream.option("readChangeFeed", "true").table("silver.customers")`,
l:[["Disk cache","optimizations/disk-cache"],["Change Data Feed","tables/features/change-data-feed"]]},
{t:"Query Profile y diagnóstico de rendimiento",s:"query profile",
b:["Data skipping: mira files pruned / files read. Las funciones sobre la columna del filtro impiden el pruning; reescribe el filtro como rango.",
"Skew: una tarea mucho más larga o con mucho más shuffle read que la mediana. Se corrige con AQE skew join, salting o filtrando las claves calientes.",
"Spill: datos volcados a disco por falta de memoria. Se corrige con más particiones o memoria, o reduciendo datos antes del shuffle.",
"Joins: Broadcast Hash Join cuando un lado es pequeño (hint `BROADCAST`, `autoBroadcastJoinThreshold`); Sort-Merge Join en joins grande-grande con shuffle de ambos lados."],
x:["Síntoma → causa → solución es el formato típico de las preguntas: memoriza esa tabla mental."],
l:[["Query profile","sql/user/queries/query-profile"],["Optimizaciones de rendimiento","optimizations/"]]}],
6:[
{t:"Mínimo privilegio y ACLs",s:"unity catalog privileges least privilege",
b:["Concede a grupos, no a usuarios, y al nivel más bajo que cubra la necesidad.",
"Usa service principals para jobs y CI/CD, no tokens personales.",
"Los recursos del workspace (jobs, clusters, notebooks, warehouses) tienen sus propias ACLs: CAN VIEW, CAN RUN, CAN MANAGE…"],
l:[["Privilegios de Unity Catalog","data-governance/unity-catalog/access-control/privileges-reference"]]},
{t:"ABAC con governed tags, row filters y column masks",s:"ABAC attribute based access control governed tags policy",
b:["Las governed tags son tags con valores controlados y permisos de asignación. Son la base de las políticas ABAC.",
"Una política ABAC se define en catálogo o esquema y aplica una UDF de máscara o de filtro a toda columna o tabla que tenga cierta tag. Cubre tablas actuales y futuras.",
"Column mask por tabla: `ALTER TABLE ... ALTER COLUMN c SET MASK f`. Row filter: `ALTER TABLE ... SET ROW FILTER f ON (col)`.",
"Dentro de la UDF usa `is_account_group_member('grupo')` (grupos de cuenta). `is_member` solo mira grupos locales del workspace."],
c:`CREATE FUNCTION sec.mask_email(e STRING) RETURN
  CASE WHEN is_account_group_member('privacy_officers') THEN e
       ELSE regexp_replace(e, '^[^@]+', '***') END;

-- Política ABAC (sintaxis orientativa, verifícala en la documentación)
CREATE POLICY mask_pii_email ON CATALOG main
  COLUMN MASK sec.mask_email
  TO \`account users\` EXCEPT \`privacy_officers\`
  FOR TABLES
  MATCH COLUMNS has_tag_value('pii', 'email') AS c ON COLUMN c;`,
l:[["ABAC","data-governance/unity-catalog/abac/"],["Row filters y column masks","data-governance/unity-catalog/filters-and-masks/"],["Governed tags","admin/governed-tags/"]]},
{t:"Anonimización, pseudonimización y pipelines PII",s:"data privacy anonymization pseudonymization",
b:["Hashing con salt secreto (`sha2(concat(x, secret(...)), 256)`): determinista, permite joins y es pseudonimización (sigue siendo dato personal).",
"Tokenización: un valor sustituto con tabla de correspondencia protegida (reversible para quien tenga acceso).",
"Supresión (eliminar el dato) y generalización (fecha → año, CP → provincia): se acercan a la anonimización.",
"Pipelines PII: bronze restringido, tags en las columnas sensibles y máscaras de UC que se aplican en cualquier lectura, batch o streaming."],
l:[["Curso: Databricks Data Privacy","https://www.databricks.com/training/catalog"]]},
{t:"Borrado GDPR (derecho al olvido)",s:"GDPR delete vacuum delta",
b:["1) `DELETE FROM t WHERE customer_id = ...`",
"2) Si hay deletion vectors: `REORG TABLE t APPLY (PURGE)` para reescribir los ficheros afectados.",
"3) `VACUUM t` cuando pase la retención (`delta.deletedFileRetentionDuration`, 7 días por defecto).",
"Para retenciones menores hace falta `spark.databricks.delta.retentionDurationCheck.enabled = false`, con riesgo para lectores y streams concurrentes y para el time travel.",
"Si hay CDF, borra también las versiones del change feed (gobernadas por la retención de logs)."],
l:[["GDPR con Delta y pipelines","ldp/gdpr"],["VACUUM","tables/operations/vacuum"]]}],
7:[
{t:"Herencia de permisos en Unity Catalog",s:"unity catalog privilege inheritance",
b:["Jerarquía: metastore → catálogo → esquema → tabla, vista, volumen, función o modelo.",
"Un privilegio concedido en un nivel se hereda a todos los objetos hijos, actuales y futuros.",
"Para leer hace falta `USE CATALOG` + `USE SCHEMA` + `SELECT`.",
"El modelo es aditivo: no existe DENY y un REVOKE en un hijo no anula lo heredado del padre. Para excluir una tabla, muévela o concede a nivel de tabla.",
"El propietario (`OWNER`) tiene todos los privilegios. `MANAGE` permite gestionar permisos sin ser propietario."],
c:`GRANT USE CATALOG ON CATALOG sales TO analysts;
GRANT USE SCHEMA  ON CATALOG sales TO analysts;
GRANT SELECT      ON CATALOG sales TO analysts;  -- incluye esquemas y tablas futuras`,
l:[["Gestionar privilegios","data-governance/unity-catalog/manage-privileges/"]]},
{t:"Tags y comentarios para la descubribilidad",s:"unity catalog tags comments information_schema",
b:["Comentarios: `COMMENT ON TABLE ... IS '...'` y comentarios de columna. Aparecen en Catalog Explorer y en la búsqueda.",
"Tags: `ALTER TABLE ... SET TAGS ('domain' = 'finance')` y `ALTER TABLE ... ALTER COLUMN c SET TAGS ('pii' = 'email')`.",
"Consulta con SQL: `system.information_schema.catalog_tags`, `schema_tags`, `table_tags` y `column_tags`."],
l:[["Tags","database-objects/tags"],["Comentarios","comments/"]]}],
8:[
{t:"Diagnóstico: Spark UI, logs, system tables y Query Profile",s:"spark ui debugging driver logs",
b:["Spark UI: pestañas Jobs, Stages (métricas de tareas: max vs. mediana, shuffle, spill), Storage, Environment, Executors y SQL (plan físico).",
"Driver logs (stdout, stderr, log4j): excepciones de Python, OOM del driver por `collect()` / `toPandas()`.",
"Executor lost / exit code 137: el contenedor se quedó sin memoria. Usa nodos con más memoria o particiones más pequeñas.",
"Usa system tables (job_run_timeline, query.history) para ver tendencias y correlacionar fallos entre ejecuciones."],
l:[["Depuración con Spark UI","compute/troubleshooting/debugging-spark-ui"]]},
{t:"Job Repair y parameter overrides",s:"repair job run",
b:["Repair run vuelve a ejecutar solo las tareas fallidas u omitidas y sus dependientes, reutilizando las que tuvieron éxito.",
"Permite sobrescribir parámetros del job en la reparación (por ejemplo una fecha mal informada).",
"Disponible en la UI, la API (`/jobs/runs/repair`), la CLI y el SDK."],
l:[["Reparar jobs","jobs/repair-job-failures"]]},
{t:"CI/CD con bundles y Databricks Git folders",s:"CI/CD bundles git folders",
b:["CI típico: tests → `databricks bundle validate -t prod` → `deploy -t prod` → `run` (smoke test), autenticando como service principal con OAuth.",
"Git folders (antes Repos): clonan un repositorio en el workspace. En producción, una Git folder propiedad de un service principal se actualiza vía API o CLI tras cada merge a main.",
"Los jobs también pueden usar una fuente Git (`git_source`) apuntando a una rama o tag."],
l:[["CI/CD en Databricks","dev-tools/ci-cd/"],["Git folders","repos/"]]}],
9:[
{t:"Diseño físico Delta / Iceberg y compactación",s:"delta file size optimize auto compaction",
b:["Ajusta el particionado al grano de los datos: solo columnas de baja cardinalidad que den particiones grandes. Si no, Liquid Clustering.",
"Elige las claves de clustering según los filtros y joins más frecuentes (por ejemplo date_key y store_key de la tabla de hechos).",
"Mantén ficheros equilibrados con optimized writes (`delta.autoOptimize.optimizeWrite`), auto compaction (`delta.autoOptimize.autoCompact`), OPTIMIZE o Predictive Optimization.",
"Iceberg: Unity Catalog permite tablas Iceberg gestionadas y lectura Iceberg de tablas Delta (UniForm), con los mismos principios de diseño."],
l:[["Tamaño de fichero","tables/tune-file-size"],["Iceberg","iceberg/"]]},
{t:"Materialized Views + Unity Catalog Metric Views",s:"unity catalog metric views",
b:["Materialized View: precalcula de forma incremental agregaciones y joins pesados.",
"Metric View: definición única y gobernada en Unity Catalog de dimensiones y medidas (YAML), reutilizable en dashboards, Genie y SQL.",
"Las medidas se consultan con `MEASURE(nombre)` y se agregan correctamente para cualquier dimensión.",
"Patrón de examen: KPI inconsistente entre dashboards + lentitud → metric view (consistencia) sobre una MV (rendimiento)."],
c:`CREATE VIEW main.sales.sales_metrics
WITH METRICS LANGUAGE YAML AS $$
source: main.sales.daily_sales_mv
dimensions:
  - name: region
    expr: region
measures:
  - name: gross_margin
    expr: (SUM(revenue) - SUM(cost)) / SUM(revenue)
$$;

SELECT region, MEASURE(gross_margin) FROM main.sales.sales_metrics GROUP BY region;`,
l:[["Metric views","uc-semantics/metric-views"],["Materialized views","sql/mv-st/materialized"]]}]};

export const RENAMES: [string, string][] = [["Databricks Asset Bundles (DABs)","Declarative Automation Bundles"],["Delta Live Tables (DLT)","Lakeflow Pipelines / Spark Declarative Pipelines"],["APPLY CHANGES INTO / apply_changes()","AUTO CDC APIs (AUTO CDC INTO / create_auto_cdc_flow)"],["Databricks Workflows","Lakeflow Jobs"],["Databricks Repos","Databricks Git folders"],["Delta Sharing","OpenSharing (D2D y Databricks-to-Open)"],["Community Edition","Databricks Free Edition"]];

/** The calendar to the exam (around 2027-01-09): [days, what to do, domain to open; -1 = the simulator]. */
export const PLAN: [string, string, number][] = [["10–13 dic","S0 fundamentos: las 8 lecciones (2 al día) y su jefe. Es la base que el Professional da por sabida.",0],
["14–17 dic","S1 completo (23% del examen): pipelines, AUTO CDC, streaming stateful, bundles, dependencias, UDFs, testing y Jobs. Jefe de S1.",1],
["18–19 dic","S5 (15%): Liquid Clustering, deletion vectors, Predictive Optimization, CDF, cachés y Query Profile. Jefe de S5.",5],
["20–21 dic","S2 y S3 (12% cada uno): Auto Loader, Kafka, Lakeflow Connect, Sharing; ventanas, MERGE, VARIANT y expectativas.",2],
["22–23 dic","S4 y S8 (10% cada uno): system tables, event log, alertas; Spark UI, Job Repair, CI/CD con bundles.",4],
["24–26 dic","S6, S7 y S9, más ligero por las fiestas: mínimo privilegio, ABAC, GDPR, herencia UC, modelado.",6],
["27 dic","Simulacro 1: 60 preguntas en 120 minutos. Repasa cada fallo con su explicación.",-1],
["28–30 dic","Refuerza los dominios por debajo del 70% del simulacro: lecciones, modo apuntes con narración y sus jefes.",-1],
["31 dic–2 ene","Simulacros 2 y 3. El 2 de enero, revisa con Claude la guía oficial por si ha cambiado algo.",-1],
["3–6 ene","Simulacros 4 y 5, y los jefes de cada dominio hasta 3 estrellas. Objetivo: más del 80% estable.",-1],
["7–8 ene","Repaso ligero: trampas de cada tema en modo apuntes. Comprobación técnica del examen online. Descansa.",-1]];

export const LABS: string[] = ["Pipeline declarativo con AUTO CDC SCD2 (verifica __START_AT / __END_AT) y una MV agregada aguas abajo.",
"Structured Streaming con withWatermark, ventana de 10 minutos y foreachBatch idempotente (txnAppId / txnVersion).",
"Bundle con databricks bundle init, test con assertDataFrameEqual, entorno serverless con .whl y deploy -t dev.",
"Tabla gestionada con CLUSTER BY AUTO y deletion vectors; ejecuta un MERGE y revisa el Query Profile.",
"Auto Loader sobre JSON con esquema cambiante en modo rescue; consulta _rescued_data.",
"JSON → VARIANT con parse_json, extracción con variant_get / col:path y clasificación con ai_query.",
"Coste en DBUs por job_id de los últimos 30 días con system.billing.usage + list_prices.",
"Governed tag pii, política ABAC de máscara con is_account_group_member, DELETE de un usuario y purga con VACUUM."];

export const OFFICIAL: [string, string, string][] = [
["Guía oficial y página de la certificación","Temario vigente, preguntas de ejemplo y registro. Revísala dos semanas antes del examen.","https://www.databricks.com/learn/certification/data-engineer-professional"],
["Registro del examen (Webassessor)","Reserva fecha y comprueba tu equipo para el examen online.","https://www.webassessor.com/databricks"],
["Databricks Academy (cursos gratuitos)","Los 4 cursos recomendados: Advanced Techniques with Spark Declarative Pipelines · Automated Deployment with Declarative Automation Bundles · Databricks Performance Optimization · Databricks Data Privacy. Búscalos por título en el catálogo.","https://www.databricks.com/training/catalog"],
["Databricks Free Edition","Entorno gratuito con Unity Catalog y serverless para hacer los 8 laboratorios.","https://www.databricks.com/learn/free-edition"],
["Documentación oficial","La fuente de verdad sobre sintaxis y comportamiento. Ante cualquier duda (incluido este simulador), manda la documentación.","https://docs.databricks.com/aws/en/"],
["Referencia SQL de Databricks","Sintaxis de funciones (variant_get, ai_query, table_changes, QUALIFY…).","https://docs.databricks.com/aws/en/sql/language-manual/"],
["Referencia de la REST API","Jobs, pipelines y repos para automatización y monitorización.","https://docs.databricks.com/api/workspace/"],
["Novedades de la plataforma (release notes)","Los cambios recientes y los renombrados aparecen aquí primero.","https://docs.databricks.com/aws/en/release-notes/"]];
