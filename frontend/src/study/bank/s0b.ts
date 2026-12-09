import type { BankFile } from "./types";

const T5 = "Fundamentos 5: Structured Streaming básico (checkpoint, triggers, output modes)";
const T6 = "Fundamentos 6: Arquitectura medallion y Lakeflow Declarative Pipelines (ST, MV, expectations)";
const T7 = "Fundamentos 7: Unity Catalog básico (catalog.schema.table, managed vs external, GRANT)";
const T8 = "Fundamentos 8: Lakeflow Jobs básico (tareas, dependencias, reintentos, programación)";

export const BANK_S0B: BankFile = {
  questions: [
    // ───────────── Fundamentos 5: Structured Streaming ─────────────
    { d: 0, t: T5,
      q: "A streaming query writes to a Delta table with a checkpointLocation. A cleanup script accidentally deletes the checkpoint folder, and the engineer restarts the same code against the same source and target. What happens?",
      es: "Una consulta de streaming escribe en una tabla Delta con un checkpointLocation. Un script de limpieza borra por error la carpeta del checkpoint y el ingeniero reinicia el mismo código contra la misma fuente y el mismo destino. ¿Qué ocurre?",
      o: [
        ["The query starts as a new stream, reads the source from the beginning and may duplicate rows already in the target.", "Correcta. El checkpoint es lo único que recuerda lo ya procesado; sin él la consulta empieza de cero y, con un sink append, vuelve a escribir datos ya presentes."],
        ["The query resumes from the last committed batch, because the Delta transaction log of the target stores the offsets.", "El log de la tabla destino no guarda los offsets de la fuente; el progreso vive en el checkpoint."],
        ["The query fails with an error until the missing checkpoint folder is restored from a backup.", "Una carpeta de checkpoint nueva o vacía es válida: Spark la crea y arranca un stream nuevo, no falla."],
        ["The query skips everything already in the source and processes only records that arrive after the restart.", "Eso ocurriría solo con una opción explícita de offset inicial; por defecto se lee desde el principio de la fuente."]],
      k: "Streaming: borrar el checkpoint reprocesa todo" },
    { d: 0, t: T5,
      q: "A Lakeflow job on serverless compute must pick up new files from a volume once an hour and then stop, so that no compute is billed between runs. Which trigger setting fits?",
      es: "Un job de Lakeflow en computación serverless debe recoger una vez por hora los ficheros nuevos de un volumen y después terminar, para no pagar computación entre ejecuciones. ¿Qué trigger encaja?",
      o: [
        [".trigger(availableNow=True)", "Correcta. Procesa todo lo disponible y detiene la consulta; el job programado cada hora da la cadencia y serverless solo admite AvailableNow y Once."],
        [".trigger(processingTime=\"1 hour\")", "La consulta se queda viva esperando el siguiente intervalo (se factura la computación) y serverless no admite processingTime."],
        [".trigger(continuous=\"1 hour\")", "Continuous es un modo experimental de baja latencia que no recomienda Databricks; mantiene la consulta siempre activa."],
        ["No trigger, and call awaitTermination() in the notebook.", "En serverless un stream sin trigger explícito falla (el trigger por defecto no está soportado); en otros clústeres los micro-lotes se encadenan sin parar y la consulta no termina."]],
      k: "Streaming: availableNow para carga incremental programada" },
    { d: 0, t: T5,
      q: "What does this code do when it runs?",
      es: "¿Qué hace este código al ejecutarse?",
      code: `(spark.readStream.table("sales")
   .groupBy("store").count()
   .writeStream
   .outputMode("append")
   .option("checkpointLocation", "/Volumes/main/chk/sales_counts")
   .toTable("sales_counts"))`,
      o: [
        ["It fails with an analysis error: append with a streaming aggregation needs a watermark.", "Correcta. Sin watermark un resultado agregado nunca es definitivo, así que append no es válido; con una agregación simple se usa complete o update."],
        ["It runs and appends one row per store each micro-batch, never changing rows already written.", "Eso exigiría que las filas fueran finales; el conteo por tienda cambia con cada lote, por eso Spark lo rechaza."],
        ["It runs and silently switches to update mode, so the counts in sales_counts stay current.", "Spark no cambia el modo por su cuenta: valida el modo pedido y lanza un error."],
        ["It fails because toTable cannot be used together with groupBy on a streaming DataFrame.", "toTable admite agregaciones; el problema es el output mode, no el método de escritura."]],
      k: "Streaming: append con agregación exige watermark" },
    { d: 0, t: T5,
      q: "A stream reads a Delta table silver.orders. A nightly MERGE updates existing orders in that table, and the next stream run fails. The engineer wants the stream to keep running and process only the appended rows. What should they do?",
      es: "Un stream lee una tabla Delta silver.orders. Un MERGE nocturno actualiza pedidos existentes en esa tabla y la siguiente ejecución del stream falla. El ingeniero quiere que siga funcionando y procese solo las filas añadidas. ¿Qué debe hacer?",
      o: [
        ["Add .option(\"skipChangeCommits\", \"true\") to the readStream.", "Correcta. Ignora los commits que modifican o borran filas y procesa solo los appends; Databricks lo recomienda para cargas nuevas."],
        ["Add .option(\"readChangeFeed\", \"true\") to the readStream.", "El change data feed entrega también los cambios (updates y deletes); no sirve para quedarse solo con los appends."],
        ["Switch the writer to .outputMode(\"update\").", "El output mode actúa en la escritura; el fallo viene de que la fuente tiene commits que modifican datos."],
        ["Delete the checkpoint so the stream forgets the modified commit.", "Reprocesaría toda la fuente y duplicaría datos; el commit con cambios seguiría rompiendo el stream."]],
      k: "Streaming: skipChangeCommits ante updates en la fuente" },
    { d: 0, t: T5,
      q: "A streaming query joins an events stream with a Delta table products that a batch job refreshes every night (a stream-static join). How is the products side handled?",
      es: "Una consulta de streaming une un stream de eventos con una tabla Delta products que un job por lotes refresca cada noche (stream-static join). ¿Cómo se trata el lado products?",
      o: [
        ["Each micro-batch joins against the latest version of the table, and no state is kept for it.", "Correcta. El lado estático es una tabla Delta que se vuelve a leer en cada micro-lote; la unión es sin estado y no necesita watermark."],
        ["The table is read once when the query starts, so nightly changes are invisible until the checkpoint is deleted.", "Para una tabla Delta estática se usa la versión más reciente en cada micro-lote, sin borrar el checkpoint."],
        ["The table must also be read with readStream, and both sides need a watermark.", "Eso describe un stream-stream join; en stream-static el lado estático es una lectura normal."],
        ["Every change to products re-emits the old events so that they are enriched again.", "Los eventos ya procesados no se reemiten; solo las filas nuevas del stream disparan la unión."]],
      k: "Streaming: stream-static join con tabla Delta" },
    { d: 0, t: T5,
      q: "A streaming job into a Delta table is killed in the middle of a micro-batch and restarted with the same checkpoint. Why does the target not end up with duplicated rows?",
      es: "Un job de streaming hacia una tabla Delta se mata en mitad de un micro-lote y se reinicia con el mismo checkpoint. ¿Por qué el destino no acaba con filas duplicadas?",
      o: [
        ["The checkpoint tracks batch progress and the Delta commit is atomic, so the batch is rerun.", "Correcta. Fuente reproducible, checkpoint y sink Delta transaccional dan exactly-once: un lote sin commit no deja datos visibles y se repite."],
        ["Delta compares each incoming row with the existing rows and removes the ones that are identical.", "Delta no deduplica filas por sí solo; las duplicaciones se evitan por el commit atómico y el checkpoint."],
        ["Spark keeps the unfinished batch in driver memory and writes it after the restart.", "La memoria del driver se pierde al matar el job; el estado de progreso es el checkpoint."],
        ["availableNow deduplicates the records by primary key before writing to the target.", "Un trigger solo decide cuándo se ejecutan los lotes; no deduplica nada."]],
      k: "Streaming: exactly-once con checkpoint y Delta" },
    // ───────────── Fundamentos 6: medallion y pipelines ─────────────
    { d: 0, t: T6,
      q: "A team ingests raw JSON events. They want a faithful copy to reprocess if business rules change, then cleaned data with duplicates removed, then daily aggregates for dashboards. Where should deduplication and type casting happen?",
      es: "Un equipo ingiere eventos JSON crudos. Quiere una copia fiel para reprocesar si cambian las reglas de negocio, luego datos limpios sin duplicados y luego agregados diarios para paneles. ¿Dónde deben hacerse la deduplicación y el casteo de tipos?",
      o: [
        ["In the silver layer, keeping bronze as a raw copy of the source.", "Correcta. Bronze guarda el dato tal como llega; silver limpia, valida, deduplica y conforma; gold agrega para negocio."],
        ["In the bronze layer, before the first write, so that bad data never lands.", "Si bronze ya se transforma pierdes la copia fiel y no puedes reprocesar cuando cambian las reglas."],
        ["In the gold layer, because aggregates need exact values to be correct.", "Gold contiene agregados para consumo; limpiar tarde lo haría en cada tabla gold en vez de una vez."],
        ["In the dashboard queries, so every report applies its own cleaning rules.", "Cada informe repetiría reglas y podría darse resultados distintos; la limpieza se centraliza en silver."]],
      k: "Medallion: la limpieza va en silver" },
    { d: 0, t: T6,
      q: "In a pipeline, a gold dataset must hold revenue per day computed from silver_orders, and it must reflect corrections that are later applied to rows in silver_orders. Which dataset type fits best?",
      es: "En un pipeline, un dataset gold debe guardar los ingresos por día calculados desde silver_orders y debe reflejar las correcciones que luego se apliquen a filas de silver_orders. ¿Qué tipo de dataset encaja mejor?",
      o: [
        ["A materialized view over silver_orders.", "Correcta. La materialized view se refresca para reflejar el estado actual de la fuente (de forma incremental cuando puede); ideal para agregaciones."],
        ["A streaming table reading silver_orders with a stream.", "La streaming table espera fuente append-only y procesa cada fila una vez; las correcciones en silver romperían o no se verían."],
        ["A temporary view in the pipeline.", "Una vista temporal no guarda datos y solo existe dentro del pipeline; no sirve como tabla gold consultable."],
        ["A streaming table with the skipChangeCommits option.", "Ignoraría las correcciones en lugar de reflejarlas, justo lo contrario de lo pedido."]],
      k: "Pipelines: materialized view para gold" },
    { d: 0, t: T6,
      q: "A pipeline defines the streaming table below. The stream receives two rows: (order_id NULL, amount 10) and (order_id 5, amount -3). What does silver_orders contain after the update?",
      es: "Un pipeline define la streaming table de abajo. El stream recibe dos filas: (order_id NULL, amount 10) y (order_id 5, amount -3). ¿Qué contiene silver_orders tras la actualización?",
      code: `CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT valid_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT positive_amount EXPECT (amount > 0)
) AS SELECT * FROM STREAM(bronze_orders);`,
      o: [
        ["Only the row with order_id 5, and positive_amount is counted as violated.", "Correcta. La fila con id nulo se descarta (DROP ROW); la de amount negativo solo avisa (warn por defecto): se escribe y se cuenta como fallo."],
        ["Both rows, with both violations recorded in the event log.", "valid_id tiene ON VIOLATION DROP ROW, así que la fila con order_id nulo no llega a la tabla."],
        ["Neither row, because any violated constraint drops the row.", "Solo se descarta con ON VIOLATION DROP ROW; positive_amount es warn y la fila se escribe."],
        ["Only the row with amount -3, because DROP ROW removes the rows that satisfy the constraint.", "DROP ROW descarta las filas que NO cumplen la condición, y la de order_id nulo es la que no la cumple."]],
      k: "Expectations: warn frente a drop" },
    { d: 0, t: T6,
      q: "A pipeline must stop its update and publish nothing new if any record has a NULL customer_id, because downstream reports would be wrong. Which clause implements this?",
      es: "Un pipeline debe detener su actualización y no publicar nada nuevo si algún registro tiene customer_id NULL, porque los informes posteriores serían incorrectos. ¿Qué cláusula lo implementa?",
      o: [
        ["CONSTRAINT valid_customer EXPECT (customer_id IS NOT NULL) ON VIOLATION FAIL UPDATE", "Correcta. FAIL UPDATE hace que un registro inválido impida que la actualización termine y se revierte la transacción de la tabla."],
        ["CONSTRAINT valid_customer EXPECT (customer_id IS NOT NULL) ON VIOLATION DROP ROW", "DROP ROW sigue adelante y solo descarta las filas inválidas; la actualización no se detiene."],
        ["CONSTRAINT valid_customer EXPECT (customer_id IS NOT NULL)", "Sin cláusula es warn: las filas inválidas se escriben y solo se cuentan en las métricas."],
        ["CONSTRAINT valid_customer EXPECT (customer_id IS NOT NULL) ON VIOLATION FAIL PIPELINE", "Esa sintaxis no existe; la acción de fallo se escribe FAIL UPDATE."]],
      k: "Expectations: FAIL UPDATE detiene la actualización" },
    { d: 0, t: T6,
      q: "A bronze streaming table ingests from a Kafka topic that keeps only 7 days of data. The team runs a full refresh of the pipeline to fix a bug. What is the main risk?",
      es: "Una streaming table bronze ingiere de un topic de Kafka que conserva solo 7 días de datos. El equipo ejecuta un full refresh del pipeline para corregir un fallo. ¿Cuál es el riesgo principal?",
      o: [
        ["Data past Kafka retention is gone from the source, so it vanishes from the table too.", "Correcta. Full refresh borra los datos de la streaming table y sus checkpoints y reprocesa desde la fuente; lo que ya expiró en Kafka no se recupera."],
        ["The table keeps old rows but the checkpoint is reset, so duplicates appear for the last 7 days.", "El full refresh vacía la tabla además de reiniciar el checkpoint, así que no hay duplicados, sino pérdida."],
        ["The full refresh only processes new records after the last update, so nothing changes.", "Eso es el refresh normal; el full refresh reprocesa todo lo que la fuente aún tenga."],
        ["The pipeline switches to continuous mode, which leaves the compute running and raises costs.", "El full refresh es un tipo de actualización; no cambia el modo triggered o continuous."]],
      k: "Pipelines: full refresh y retención de la fuente" },
    { d: 0, t: T6,
      q: "A pipeline applies the flow below to a source of customer changes. What does STORED AS SCD TYPE 2 do in the target table?",
      es: "Un pipeline aplica el flujo de abajo a una fuente de cambios de clientes. ¿Qué hace STORED AS SCD TYPE 2 en la tabla destino?",
      code: `CREATE OR REFRESH STREAMING TABLE customers_hist;

CREATE FLOW cdc_flow AS AUTO CDC INTO customers_hist
FROM STREAM(customers_changes)
KEYS (customer_id)
SEQUENCE BY change_ts
STORED AS SCD TYPE 2;`,
      o: [
        ["It keeps each key's history as versioned rows, with __START_AT and __END_AT columns.", "Correcta. SCD tipo 2 conserva las versiones anteriores de cada clave y marca su periodo de validez; el tipo 1 solo guarda la última."],
        ["It overwrites the existing row of each key with the latest change and keeps no history.", "Eso es SCD tipo 1, que actualiza en el sitio."],
        ["It appends every change event as a new row and ignores the KEYS and SEQUENCE BY clauses.", "KEYS y SEQUENCE BY son obligatorias: identifican la fila y ordenan eventos fuera de orden."],
        ["It deletes the keys that no longer appear in the source and keeps only current customers.", "AUTO CDC no borra por ausencia; los borrados llegan con una condición explícita como APPLY AS DELETE WHEN."]],
      k: "AUTO CDC: SCD tipo 2 conserva el histórico" },
    // ───────────── Fundamentos 7: Unity Catalog ─────────────
    { d: 0, t: T7,
      q: "A group named analysts must be able to run SELECT on main.sales.orders and nothing else, following least privilege. Which set of grants achieves this?",
      es: "Un grupo llamado analysts debe poder ejecutar SELECT sobre main.sales.orders y nada más, siguiendo el mínimo privilegio. ¿Qué conjunto de permisos lo consigue?",
      o: [
        ["USE CATALOG on main, USE SCHEMA on main.sales and SELECT on main.sales.orders.", "Correcta. Para leer una tabla hace falta SELECT en ella más los permisos de uso en el esquema y el catálogo que la contienen."],
        ["SELECT on main.sales.orders, with no other privilege on the schema or the catalog.", "Sin USE CATALOG y USE SCHEMA el grupo no puede llegar a la tabla, aunque tenga SELECT."],
        ["ALL PRIVILEGES on the catalog main, so the group can read every table inside it.", "Concede mucho más de lo necesario (crear, modificar, etc. en todo el catálogo): rompe el mínimo privilegio."],
        ["USE CATALOG on main and MODIFY on main.sales.orders, without any other privilege.", "MODIFY permite insertar, actualizar y borrar; no sustituye a SELECT y faltaría USE SCHEMA."]],
      k: "Unity Catalog: permisos mínimos para leer una tabla" },
    { d: 0, t: T7,
      q: "A team runs DROP TABLE on an external table whose files live in a cloud storage path registered as an external location. What happens?",
      es: "Un equipo ejecuta DROP TABLE sobre una tabla externa cuyos ficheros están en una ruta de almacenamiento registrada como external location. ¿Qué ocurre?",
      o: [
        ["The table is removed from Unity Catalog, and the data files stay in cloud storage.", "Correcta. En una tabla externa Unity Catalog gobierna solo los metadatos: el DROP no borra los ficheros, que hay que borrar a mano."],
        ["The metadata and the data files are deleted immediately.", "Eso no ocurre con las externas; la eliminación de ficheros la gestiona UC solo en las tablas gestionadas."],
        ["The data files are deleted by an asynchronous purge after the 7-day recovery period.", "Ese purgado afecta a los ficheros de las tablas gestionadas; en las externas los ficheros quedan hasta que los borres."],
        ["The table is moved to hive_metastore with its files, as a legacy table.", "El DROP no migra nada a hive_metastore."]],
      k: "Unity Catalog: DROP de tabla externa deja los ficheros" },
    { d: 0, t: T7,
      q: "An admin runs the statement below. Later a new table main.sales.returns is created in that schema. Members of analysts already have USE CATALOG and USE SCHEMA. Can they query returns?",
      es: "Un administrador ejecuta la sentencia de abajo. Más tarde se crea una tabla nueva main.sales.returns en ese esquema. Los miembros de analysts ya tienen USE CATALOG y USE SCHEMA. ¿Pueden consultar returns?",
      code: `GRANT SELECT ON SCHEMA main.sales TO analysts;`,
      o: [
        ["Yes, because a schema-level grant is inherited by current and future tables.", "Correcta. Un permiso concedido en un contenedor se hereda por todos sus objetos hijos, también los creados después."],
        ["No, the grant has to be repeated on each new table in the schema.", "La herencia evita repetir el GRANT en cada tabla nueva."],
        ["No, SELECT on a schema applies only to the tables that existed when the grant ran.", "No es una foto de las tablas existentes: cubre también las futuras."],
        ["Yes, but only if the engineer who created the table is also a member of analysts.", "Quién crea la tabla no condiciona el acceso heredado del esquema."]],
      k: "Unity Catalog: herencia de privilegios del esquema" },
    { d: 0, t: T7,
      q: "A team wants Unity Catalog to govern existing files in a cloud storage path and to create external tables on top of them. Which securable objects are needed?",
      es: "Un equipo quiere que Unity Catalog gobierne ficheros ya existentes en una ruta de almacenamiento cloud y crear tablas externas sobre ellos. ¿Qué securables hacen falta?",
      o: [
        ["A storage credential for access, plus an external location pointing to the path.", "Correcta. La credencial da acceso al almacenamiento y la external location vincula una ruta con esa credencial; los permisos sobre ella gobiernan las tablas externas."],
        ["A managed volume in the schema, which UC fills with the existing files.", "Un managed volume usa el almacenamiento gestionado de UC; no registra una ruta existente."],
        ["A catalog with a managed location, plus a mount created with dbutils.fs.mount on the cluster.", "Los montajes con dbutils.fs.mount son el enfoque antiguo y no los gobierna Unity Catalog."],
        ["A new schema in hive_metastore, with a table whose LOCATION is the path.", "hive_metastore es el metastore heredado, sin el gobierno de Unity Catalog."]],
      k: "Unity Catalog: storage credential y external location" },
    { d: 0, t: T7,
      q: "An admin wants a set of users across several workspaces to share the same access to a catalog and to manage membership in one place. Where should the group be created?",
      es: "Un administrador quiere que un conjunto de usuarios de varios workspaces comparta el mismo acceso a un catálogo y gestionar la pertenencia en un solo sitio. ¿Dónde debe crear el grupo?",
      o: [
        ["At the account level, then grant the catalog privileges to that group.", "Correcta. Unity Catalog es de nivel de cuenta: los grupos de cuenta se pueden usar en todos los workspaces asignados al metastore."],
        ["As a workspace-local group in each workspace, with the grants repeated in each one.", "Los grupos locales de workspace son heredados, no se pueden usar para conceder privilegios de UC."],
        ["As a table ACL group in hive_metastore, then mapped to the catalog by an admin.", "Las ACL de tablas son del metastore heredado y no gobiernan catálogos de Unity Catalog."],
        ["No group: grant the catalog privileges to each user individually, one by one.", "Funcionaría pero obliga a repetir cada alta o baja en todos los permisos; los grupos centralizan la pertenencia."]],
      k: "Unity Catalog: grupos a nivel de cuenta" },
    // ───────────── Fundamentos 8: Lakeflow Jobs ─────────────
    { d: 0, t: T8,
      q: "A task in a job occasionally fails because of a transient network error. The engineer wants the task to be re-run automatically up to 2 times, waiting 5 minutes between attempts. Where is this configured?",
      es: "Una tarea de un job falla de vez en cuando por un error de red transitorio. El ingeniero quiere que se reejecute automáticamente hasta 2 veces, esperando 5 minutos entre intentos. ¿Dónde se configura?",
      o: [
        ["In the task's retry policy: maximum retries plus a minimum interval between them.", "Correcta. Los reintentos son una opción de cada tarea (máximo de reintentos e intervalo mínimo); por defecto no se reintenta."],
        ["In the job's maximum concurrent runs setting, raised to 3 so that retries can overlap.", "Las ejecuciones concurrentes permiten solapar runs del job; no reintentan una tarea."],
        ["In the task's timeout, set to 5 minutes, so that a hung attempt is retried.", "El timeout marca la tarea como Timed Out si tarda demasiado; no la reejecuta por sí solo."],
        ["In a schedule that triggers the whole job again every 5 minutes after a failure.", "Una programación crea runs nuevos del job entero, no reintenta solo la tarea fallida."]],
      k: "Jobs: reintentos por tarea" },
    { d: 0, t: T8,
      q: "In a job, a cleanup task depends on an ingest task. The cleanup must always run, whether ingest succeeds or fails. Which Run if setting should the cleanup task use?",
      es: "En un job, una tarea de limpieza depende de una tarea de ingesta. La limpieza debe ejecutarse siempre, tenga éxito o falle la ingesta. ¿Qué ajuste Run if debe usar?",
      o: [
        ["All done", "Correcta. La tarea se ejecuta cuando todas sus dependencias terminan, sea cual sea el resultado."],
        ["All succeeded", "Es el valor por defecto: si la ingesta falla, la limpieza se marca como Upstream failed y no se ejecuta."],
        ["At least one failed", "Solo se ejecuta si alguna dependencia falla; con una ingesta correcta, la limpieza quedaría excluida."],
        ["None failed", "Exige que no haya fallado ninguna dependencia, así que tampoco se ejecuta si la ingesta falla."]],
      k: "Jobs: Run if All done" },
    { d: 0, t: T8,
      q: "A job has six tasks. Tasks 1 to 3 succeeded, task 4 failed because of a bug, and tasks 5 and 6 depend on task 4. The engineer fixes the bug. What is the cheapest way to finish the run?",
      es: "Un job tiene seis tareas. Las tareas 1 a 3 terminaron bien, la 4 falló por un error de código y las 5 y 6 dependen de la 4. El ingeniero corrige el error. ¿Cuál es la forma más barata de terminar la ejecución?",
      o: [
        ["Use Repair run to re-run task 4 and its dependents, keeping the successful tasks.", "Correcta. Repair run reejecuta solo las tareas fallidas y las que dependen de ellas, con la configuración actual del job."],
        ["Use Run now, so that the whole job is executed again starting from task 1.", "Run now repite también las tareas 1 a 3 que ya habían ido bien, con más coste y tiempo."],
        ["Clone the job and delete tasks 1 to 3 from the copy before running the copy.", "Funcionaría pero cambia la definición y crea un job nuevo; Repair run está pensado para esto."],
        ["Re-run task 4 on its own as a notebook run, and leave tasks 5 and 6 as they are.", "Las tareas 5 y 6 quedarían sin ejecutar y el run seguiría sin completarse."]],
      k: "Jobs: Repair run" },
    { d: 0, t: T8,
      q: "Data files land in a Unity Catalog volume at irregular times. A job must start soon after files arrive, without polling on a cron schedule and without a run that is always on. Which trigger fits?",
      es: "Unos ficheros llegan a un volumen de Unity Catalog a horas irregulares. Un job debe arrancar poco después de llegar los ficheros, sin sondeo con cron y sin una ejecución siempre activa. ¿Qué trigger encaja?",
      o: [
        ["A file arrival trigger on the volume path.", "Correcta. El trigger de llegada de ficheros lanza el job cuando aparecen ficheros nuevos en una ubicación de Unity Catalog (volumen o external location)."],
        ["A continuous trigger.", "Continuous arranca otra ejecución en cuanto termina la anterior: el job está siempre en marcha."],
        ["A scheduled trigger with a cron expression that runs every minute.", "Es un sondeo: lanza runs aunque no haya ficheros y lo que se pidió era evitarlo."],
        ["A table update trigger on a Delta table that the files feed.", "Reacciona a cambios de una tabla, no a la llegada de ficheros a un volumen."]],
      k: "Jobs: trigger de llegada de ficheros" },
    { d: 0, t: T8,
      q: "A notebook task named ingest runs dbutils.jobs.taskValues.set(key=\"row_count\", value=42). How can a downstream task receive that value as a parameter?",
      es: "Una tarea notebook llamada ingest ejecuta dbutils.jobs.taskValues.set(key=\"row_count\", value=42). ¿Cómo puede la tarea siguiente recibir ese valor como parámetro?",
      o: [
        ["With the dynamic value reference {{tasks.ingest.values.row_count}}.", "Correcta. Los task values se referencian como {{tasks.<tarea>.values.<clave>}} en los parámetros de las tareas posteriores."],
        ["With {{job.parameters.row_count}} in the parameters of the next task.", "Los job parameters se definen a nivel de job antes del run; no recogen valores publicados por una tarea."],
        ["With {{tasks.ingest.row_count}} in the parameters of the next task.", "Falta el segmento values en la referencia."],
        ["With {{task.values.ingest.row_count}} in the parameters of the next task.", "No es una referencia válida: la forma es tasks (plural), nombre de tarea, values y clave."]],
      k: "Jobs: task values y referencias dinámicas" },
    { d: 0, t: T8,
      q: "A repo contains a databricks.yml that defines a job and a target named dev. Which command deploys the job definition to the dev target?",
      es: "Un repositorio contiene un databricks.yml que define un job y un target llamado dev. ¿Qué comando despliega la definición del job en el target dev?",
      o: [
        ["databricks bundle deploy -t dev", "Correcta. bundle deploy sube el código y crea o actualiza en el workspace los recursos definidos en el bundle para ese target."],
        ["databricks bundle run -t dev my_job", "run ejecuta un recurso ya desplegado; no lo crea ni lo actualiza."],
        ["databricks bundle sync -t dev --watch", "sync solo copia ficheros al workspace; no crea ni actualiza jobs ni demás recursos."],
        ["databricks jobs create -t dev", "jobs create no lee el databricks.yml ni conoce el concepto de target."]],
      k: "Bundles: databricks bundle deploy" },
  ],
  extras: [
    // ───────────────────────── Fundamentos 5 ─────────────────────────
    {
      kind: "new",
      d: 0,
      topic: {
        t: T5,
        s: "Structured Streaming checkpoint trigger availableNow output mode",
        b: [
          "`spark.readStream` crea un DataFrame de streaming y `writeStream` lo escribe. Piensa en una tabla sin fin a la que se añaden filas: cada micro-lote procesa lo que llegó desde el anterior. En el Professional todo lo incremental (Auto Loader, pipelines, CDC) se apoya en esto.",
          "`checkpointLocation` es la carpeta donde la consulta guarda su progreso (offsets leídos y estado). Con una fuente reproducible y un sink transaccional como Delta da exactly-once: si el stream se para y se reinicia, continúa donde quedó, sin repetir ni saltarse datos. Un checkpoint por consulta, nunca compartido.",
          "Borrar el checkpoint no 'reinicia' el stream: lo convierte en uno nuevo que lee la fuente desde el principio y, con un sink append, duplica lo que ya estaba en el destino. Si cambias de destino o de lógica incompatible, usa un checkpoint nuevo a propósito.",
          "Triggers: sin trigger, los micro-lotes se encadenan sin pausa (en serverless da error: hay que fijar uno); `processingTime=\"10 seconds\"` lanza un lote por intervalo y la consulta sigue viva; `availableNow=True` procesa todo lo disponible y se detiene (ideal para carga incremental programada con un job); `continuous` es experimental y Databricks no lo recomienda. En serverless y en Free Edition solo se admite `availableNow` (y `Once`, obsoleto).",
          "Output modes: `append` (por defecto) solo escribe filas nuevas que ya no cambiarán; `complete` reescribe todo el resultado en cada lote y solo tiene sentido con agregaciones; `update` escribe solo las filas que cambiaron. Un `groupBy` en modo `append` exige watermark; sin él, Spark lanza un error de análisis.",
          "Leer de una tabla Delta: `spark.readStream.table(\"catalog.schema.t\")`. La fuente debe ser append-only: si alguien hace `UPDATE`, `DELETE` o `MERGE` sobre ella, el stream falla en cuanto procesa ese commit, porque solo acepta entradas que añaden filas.",
          "`.option(\"skipChangeCommits\", \"true\")` en el `readStream` ignora los commits que modifican o borran filas y procesa solo los appends; los cambios NO se propagan al destino. Es lo que recomienda Databricks para cargas nuevas. `ignoreChanges` (legado, reemite ficheros reescritos y puede duplicar) e `ignoreDeletes` (solo borrados de partición completa) son opciones antiguas. Para propagar cambios, usa el change data feed o una materialized view.",
          "`toTable(\"catalog.schema.t\")` arranca el stream y escribe en una tabla (la crea si no existe); `start(\"ruta\")` escribe en una ruta. Ambos devuelven un `StreamingQuery`; `awaitTermination()` bloquea hasta que termina la consulta (con `availableNow` hace que la celda o la tarea espere a que acabe la carga).",
          "Estado y watermark (solo concepto): agregaciones por ventana, deduplicación y joins stream-stream guardan estado en el checkpoint. `withWatermark(\"event_time\", \"10 minutes\")` indica cuánto retraso toleras y permite descartar estado antiguo; las filas más tardías pueden ignorarse.",
          "Stream-static join: unir un stream con una tabla Delta estática (una dimensión). En cada micro-lote se lee la versión más reciente de la tabla estática, no se guarda estado y no hace falta watermark. Solo las filas nuevas del stream disparan la unión: si la dimensión cambia, los eventos ya procesados no se reemiten.",
        ],
        c: `# Leer de Delta (ignorando commits de update/delete) y escribir con availableNow
(spark.readStream
   .option("skipChangeCommits", "true")
   .table("workspace.default.src")
   .writeStream
   .option("checkpointLocation", "/Volumes/workspace/default/chk/dst")
   .trigger(availableNow=True)
   .toTable("workspace.default.dst"))

# Agregación: complete (o update); append exigiría watermark
# .groupBy("k").count().writeStream.outputMode("complete")...`,
        x: [
          "Borrar el checkpoint no 'sigue donde estaba': empieza de cero y puede duplicar datos en el destino.",
          "`availableNow` no es continuous ni un batch normal: usa checkpoint, procesa solo lo nuevo desde la última vez y luego se detiene.",
          "Una fuente Delta con `UPDATE`, `DELETE` o `MERGE` rompe el stream; `skipChangeCommits` evita el error pero NO propaga esos cambios al destino.",
          "`complete` no es 'más seguro': reescribe todo el resultado cada lote y requiere agregaciones. `append` con `groupBy` sin watermark da error.",
          "En serverless (y Free Edition) `trigger(processingTime=...)` no está soportado: solo `availableNow` y `Once`.",
        ],
        l: [
          ["Streaming con tablas Delta", "structured-streaming/delta-lake"],
          ["Triggers de Structured Streaming", "structured-streaming/triggers"],
          ["Checkpoints", "structured-streaming/checkpoints"],
        ],
      },
      practice: {
        q: ["Streaming: borrar el checkpoint reprocesa todo", "Streaming: skipChangeCommits ante updates en la fuente"],
        g: [
          {
            k: "flow",
            t: "Un micro-lote con checkpoint",
            n: [["Fuente", "tabla Delta, ficheros (Auto Loader), Kafka"], ["Lee lo nuevo", "desde los offsets guardados"], ["Transforma", "filtros, joins, agregaciones"], ["Escribe", "`toTable`: commit atómico en Delta"], ["Checkpoint", "guarda offsets y estado del lote"]],
            note: "Si el job muere antes del commit, el lote se repite; sin checkpoint, la consulta empieza de cero.",
          },
          {
            k: "table",
            t: "Output modes",
            cols: ["Modo", "Qué escribe", "Cuándo"],
            rows: [
              ["append", "Solo filas nuevas ya finales", "Por defecto; con agregación exige watermark"],
              ["complete", "Todo el resultado en cada lote", "Solo agregaciones"],
              ["update", "Solo las filas que cambiaron", "Agregaciones; el upsert en Delta se hace con `foreachBatch` + `MERGE`"],
            ],
            hl: [0],
            note: "En Delta lo habitual es `append`; `complete` reescribe la tabla entera cada lote.",
          },
        ],
        r: [
          {
            q: "Una tabla fuente `src` tiene 3 filas. Ejecutas un stream con `availableNow` hacia `dst`, lo ejecutas otra vez sin tocar nada, insertas 2 filas en `src` y lo ejecutas una tercera vez (mismo checkpoint). ¿Cuántas filas tiene `dst` tras cada ejecución?",
            o: [
              ["3, 3 y 5", "El checkpoint recuerda lo procesado: la segunda ejecución no encuentra nada nuevo y la tercera solo añade las 2 filas nuevas."],
              ["3, 6 y 8", "Sería reprocesar toda la fuente cada vez, que es lo que evita el checkpoint."],
              ["3, 3 y 3", "La tercera ejecución sí ve las filas nuevas: availableNow procesa todo lo disponible desde el último offset."],
              ["3, un error y 5", "Una consulta que ya terminó se puede volver a lanzar con el mismo checkpoint sin ningún error."],
            ],
          },
          {
            q: "El stream anterior lee `src` con el trigger `availableNow`. Alguien ejecuta `DELETE FROM src WHERE id = 1` y vuelves a lanzar el stream sin ninguna opción nueva. ¿Qué pasa?",
            o: [
              ["Falla: la fuente tiene un commit que modifica datos y el stream solo acepta appends", "Un DELETE reescribe ficheros de la fuente; sin `skipChangeCommits` el stream lanza una excepción."],
              ["Funciona y borra también la fila 1 de `dst`, porque el stream propaga el borrado al destino", "El streaming no propaga borrados al destino ni siquiera con opciones: solo lee filas añadidas."],
              ["Funciona y vuelve a escribir en `dst` todas las filas restantes de `src`, duplicando las anteriores", "Eso lo haría `ignoreChanges` (legado), no el comportamiento por defecto."],
              ["Funciona y simplemente no hay datos nuevos que procesar, porque el borrado no añade filas", "El commit de borrado se detecta al leer el log de la fuente y provoca el error."],
            ],
          },
          {
            q: "Repites el caso anterior pero con `.option(\"skipChangeCommits\", \"true\")` en el `readStream`, y además insertas la fila 4 en `src`. ¿Qué contiene `dst` al terminar?",
            o: [
              ["Las filas que ya tenía, incluida la 1, más la fila 4", "El commit del DELETE se ignora, así que la fila 1 sigue en `dst`; solo se procesan los appends."],
              ["Las filas que ya tenía, pero sin la fila 1, y además la fila 4", "El destino no recibe el borrado: `skipChangeCommits` lo ignora, no lo propaga."],
              ["Solo la fila 4, porque el stream vacía `dst` antes de escribir", "El destino conserva lo ya escrito; el stream no vacía `dst`."],
              ["Un error, porque el commit del borrado sigue estando en la fuente", "Justo ese error es el que evita la opción."],
            ],
          },
          {
            q: "Un stream hace `.groupBy(\"k\").count()` y lo escribe con `.outputMode(\"append\")` sin watermark. ¿Qué ocurre al arrancar?",
            o: [
              ["Error de análisis: append con agregación exige una watermark", "El conteo por clave cambia con cada lote, así que no hay filas finales que añadir sin una watermark."],
              ["Funciona y añade una fila por clave en cada lote, sin cambiar las ya escritas", "Spark rechaza la combinación antes de procesar datos."],
              ["Funciona, pero solo si el trigger es `availableNow` en lugar del de defecto", "El trigger no cambia la regla del output mode."],
              ["Spark cambia solo el modo a `complete` y la consulta sigue funcionando", "Spark no cambia el modo pedido: lo valida y falla."],
            ],
          },
        ],
        e: {
          code: `# Free Edition (serverless). Reinicia el experimento cada vez que ejecutas esta celda.
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.chk")
dbutils.fs.rm("/Volumes/workspace/default/chk/dst_ss", True)
spark.sql("DROP TABLE IF EXISTS workspace.default.dst_ss")
spark.sql("CREATE OR REPLACE TABLE workspace.default.src_ss (id INT)")
spark.sql("INSERT INTO workspace.default.src_ss VALUES (1),(2),(3)")

def correr(**opts):
    lector = spark.readStream
    for k, v in opts.items():
        lector = lector.option(k, v)
    q = (lector.table("workspace.default.src_ss").writeStream
         .option("checkpointLocation", "/Volumes/workspace/default/chk/dst_ss")
         .trigger(availableNow=True)
         .toTable("workspace.default.dst_ss"))
    q.awaitTermination()
    display(spark.table("workspace.default.dst_ss").orderBy("id"))

correr()`,
          steps: [
            "Ejecuta la celda: `dst_ss` tiene las filas 1, 2 y 3. Ejecuta solo `correr()` otra vez: no cambia nada porque el checkpoint recuerda lo procesado.",
            "En otra celda: `spark.sql(\"INSERT INTO workspace.default.src_ss VALUES (4)\")` y `correr()`. Solo llega la fila 4.",
            "Haz `spark.sql(\"DELETE FROM workspace.default.src_ss WHERE id = 1\")` y `correr()`. Debe fallar: lee el mensaje sobre el commit que modifica datos.",
            "Inserta la fila 5 y ejecuta `correr(skipChangeCommits=\"true\")`. Ahora funciona: `dst_ss` conserva la fila 1 (el borrado no se propaga) y recibe la 5.",
            "Borra el checkpoint con `dbutils.fs.rm(\"/Volumes/workspace/default/chk/dst_ss\", True)` y ejecuta `correr()`: el stream empieza de cero y las filas 2, 3, 4 y 5 aparecen duplicadas.",
            "Cambia el trigger a `.trigger(processingTime=\"5 seconds\")` en la función y ejecuta: serverless lo rechaza con el error `INFINITE_STREAMING_TRIGGER_NOT_SUPPORTED` (solo admite `availableNow` y `Once`); dejar la consulta sin trigger tampoco vale.",
          ],
        },
      },
    },
    // ───────────────────────── Fundamentos 6 ─────────────────────────
    {
      kind: "new",
      d: 0,
      topic: {
        t: T6,
        s: "Lakeflow Spark Declarative Pipelines streaming table materialized view expectations medallion",
        b: [
          "Arquitectura medallion: bronze es el dato crudo tal como llega (copia fiel, normalmente append, para poder reprocesar); silver es el dato limpio, validado, deduplicado y conformado; gold son agregados y modelos listos para negocio y BI. Cada capa es una tabla Delta y la calidad sube de capa en capa.",
          "Lakeflow Spark Declarative Pipelines (antes Delta Live Tables) es un framework declarativo: defines datasets en SQL o Python y la plataforma resuelve el orden, el paralelismo, los checkpoints y los reintentos. En Python se importa `from pyspark import pipelines as dp` (antes `import dlt`) y se usan decoradores como `@dp.table` y `@dp.materialized_view`.",
          "Streaming table (ST): lee una fuente append-only de forma incremental y procesa cada registro una sola vez; es lo natural para ingesta (bronze) y para silver. SQL: `CREATE OR REFRESH STREAMING TABLE bronze_orders AS SELECT * FROM STREAM read_files('/Volumes/main/raw/orders', format => 'json')`.",
          "Materialized view (MV): el resultado de una consulta batch que se refresca para reflejar el estado actual de la fuente (de forma incremental cuando puede). Es lo natural para gold: agregaciones y joins, y sigue siendo correcta aunque la fuente tenga updates o deletes. SQL: `CREATE MATERIALIZED VIEW daily_sales AS SELECT ...`.",
          "View: no guarda datos, se evalúa cada vez que se consulta; una `@dp.temporary_view` solo existe dentro del pipeline y sirve para pasos intermedios. En el Professional se pregunta cuándo usar cada tipo: ingesta append-only = ST; resultado derivado que debe reflejar el estado actual = MV; paso intermedio sin persistir = view.",
          "Expectations: reglas de calidad sobre cada fila. Sin acción es warn: la fila inválida se escribe y se cuenta. `ON VIOLATION DROP ROW` descarta la fila inválida. `ON VIOLATION FAIL UPDATE` hace que el update falle y se revierta. SQL: `CONSTRAINT valid_id EXPECT (id IS NOT NULL) ON VIOLATION DROP ROW`. Python: `@dp.expect`, `@dp.expect_or_drop`, `@dp.expect_or_fail` (con versiones `expect_all*` para varios a la vez).",
          "Las métricas de expectations de warn y drop se registran en el event log (eventos `flow_progress`); fail no registra métricas porque el update se detiene. El event log se consulta con `SELECT * FROM event_log(<pipeline_id>)` o desde la UI del pipeline, y también contiene linaje (`flow_definition`) y acciones de usuario (`user_action`).",
          "Modo del pipeline: triggered (por defecto) refresca los datos disponibles y se detiene, ideal con un schedule o un job; continuous mantiene las tablas frescas conforme llegan los datos, con la computación siempre encendida. Se elige continuous solo con una necesidad real de baja latencia.",
          "Desarrollo frente a producción: al lanzar un update a mano desde la UI el pipeline reutiliza el clúster (dos horas por defecto) y desactiva los reintentos para ver los errores enseguida (lo que antes se llamaba modo development); en jobs, API y pipelines continuos hay reintentos automáticos y la computación se apaga al terminar (producción).",
          "Refresh normal: procesa los datos nuevos (las streaming tables solo lo nuevo; las MV de forma incremental si pueden). Full refresh: borra los datos de las streaming tables y sus checkpoints y reprocesa todo desde la fuente; si la fuente ya no tiene esos datos (retención de Kafka, ficheros borrados) se pierden. `pipelines.reset.allowed = false` lo bloquea en una tabla.",
          "AUTO CDC (antes APPLY CHANGES, misma sintaxis) aplica un feed de cambios a una tabla destino, con claves `KEYS`, orden `SEQUENCE BY` y `STORED AS SCD TYPE 1` (última versión) o `TYPE 2` (histórico con `__START_AT` y `__END_AT`). Python: `dp.create_auto_cdc_flow`. Aquí basta con saber qué resuelve: eventos fuera de orden y SCD sin escribir `MERGE` a mano.",
        ],
        c: `-- SQL: bronze (ST), silver (ST con expectations) y gold (MV)
CREATE OR REFRESH STREAMING TABLE bronze_orders AS
SELECT * FROM STREAM read_files('/Volumes/main/raw/orders', format => 'json');

CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT valid_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW,
  CONSTRAINT valid_amount EXPECT (amount > 0) ON VIOLATION FAIL UPDATE
) AS SELECT * FROM STREAM(bronze_orders);

CREATE MATERIALIZED VIEW gold_daily AS
SELECT order_date, SUM(amount) AS revenue FROM silver_orders GROUP BY order_date;

# Python
from pyspark import pipelines as dp
@dp.table
@dp.expect_or_drop("valid_id", "order_id IS NOT NULL")
def silver_orders():
    return spark.readStream.table("bronze_orders")`,
        x: [
          "Una ST espera una fuente append-only y procesa cada fila una vez; para un resultado que debe reflejar correcciones usa una materialized view.",
          "Sin cláusula `ON VIOLATION`, la expectation es warn: la fila inválida SÍ se escribe y solo se cuenta en las métricas.",
          "Full refresh borra datos y checkpoints de las streaming tables: si la fuente ya expiró esos datos, desaparecen del destino.",
          "Triggered no es 'sin streaming': refresca lo disponible y para. Continuous mantiene la computación siempre encendida y cuesta más.",
          "`APPLY CHANGES` y `AUTO CDC` son lo mismo con otro nombre; la acción de fallo se escribe `FAIL UPDATE`, no `FAIL PIPELINE`.",
        ],
        l: [
          ["Lakeflow Spark Declarative Pipelines", "ldp/"],
          ["Expectations", "ldp/expectations"],
          ["Updates de un pipeline", "ldp/updates"],
          ["AUTO CDC", "ldp/cdc"],
        ],
      },
      practice: {
        q: ["Expectations: warn frente a drop", "Pipelines: materialized view para gold"],
        g: [
          {
            k: "flow",
            t: "Medallion en un pipeline",
            n: [["Fuente", "ficheros en un volumen, Kafka, tablas"], ["Bronze (ST)", "dato crudo tal cual, solo añade"], ["Silver (ST)", "limpio, validado con expectations, deduplicado"], ["Gold (MV)", "agregados para BI, refrescados"]],
            note: "El pipeline ordena las tablas por dependencias; no escribes el orden de ejecución.",
          },
          {
            k: "compare",
            t: "Qué hace cada expectation con una fila inválida",
            cols: [
              ["EXPECT (warn)", ["La fila se escribe en la tabla", "Se cuenta como fallo en el event log", "Es la acción por defecto"]],
              ["ON VIOLATION DROP ROW", ["La fila se descarta", "Se registra cuántas se descartaron", "El update continúa"]],
              ["ON VIOLATION FAIL UPDATE", ["El update falla y se revierte", "No se registran métricas", "Para reglas críticas"]],
            ],
            note: "Python: `expect`, `expect_or_drop` y `expect_or_fail`.",
          },
        ],
        r: [
          {
            q: "Un pipeline tiene `CONSTRAINT valid_id EXPECT (id IS NOT NULL)` (sin `ON VIOLATION`) en una streaming table. Llega una fila con `id` nulo. ¿Qué ocurre con ella?",
            o: [
              ["Se escribe y se cuenta como violación en las métricas", "Sin cláusula `ON VIOLATION` la acción es warn: la fila inválida se conserva y solo se registra."],
              ["Se descarta de la tabla y el update continúa con el resto de filas", "Eso requiere `ON VIOLATION DROP ROW`."],
              ["El update falla y se revierte la transacción de la tabla", "Eso requiere `ON VIOLATION FAIL UPDATE`."],
              ["Se mueve a una tabla de cuarentena creada automáticamente", "Las expectations no crean tablas de cuarentena; esa lógica la programas tú."],
            ],
          },
          {
            q: "Tienes una streaming table bronze alimentada con ficheros JSON de un volumen y ya cargaste todos los ficheros con un primer refresh. Ejecutas dos refreshes normales más sin ficheros nuevos y luego un full refresh. ¿En cuál de esos tres refreshes se vuelven a leer los ficheros ya procesados?",
            o: [
              ["Solo en el full refresh, que reprocesa todo desde la fuente", "El refresh normal solo procesa lo nuevo; el full refresh vacía la tabla y su checkpoint y vuelve a leer toda la fuente."],
              ["En los tres, porque la tabla vuelve a leer todos los ficheros", "Una streaming table procesa cada registro una sola vez gracias a su checkpoint."],
              ["En ninguno, porque el full refresh respeta el checkpoint existente", "El full refresh limpia justo los checkpoints de los flujos."],
              ["Solo en el primer refresh normal, que revisa de nuevo los ficheros", "Los refreshes normales solo procesan ficheros nuevos; el checkpoint evita releer los ya procesados."],
            ],
          },
          {
            q: "Un paso intermedio renombra columnas y lo usan dos tablas del mismo pipeline. No quieres guardarlo como tabla en el catálogo. ¿Qué dataset usas?",
            o: [
              ["Una view temporal (`@dp.temporary_view`)", "No persiste datos, solo existe dentro del pipeline y se evalúa donde se usa."],
              ["Una streaming table que guarde el resultado intermedio", "Guarda una tabla en el catálogo, justo lo que no quieres."],
              ["Una materialized view que persista el resultado", "También persiste su resultado como tabla."],
              ["Un full refresh de la tabla bronze de origen", "Es un tipo de update, no un tipo de dataset."],
            ],
          },
        ],
        e: {
          code: `# Celda A (notebook normal): crea la fuente
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.landing")
dbutils.fs.put("/Volumes/workspace/default/landing/p1.json",
  '{"id":1,"amount":10}\\n{"id":2,"amount":-5}\\n{"id":null,"amount":7}', True)

# Archivo del pipeline (Jobs & Pipelines > ETL pipeline, Python, catálogo workspace, esquema default)
from pyspark import pipelines as dp
from pyspark.sql.functions import sum as _sum

@dp.table
def bronze_pedidos():
    return (spark.readStream.format("cloudFiles")
            .option("cloudFiles.format", "json")
            .load("/Volumes/workspace/default/landing/"))

@dp.table
@dp.expect("id_presente", "id IS NOT NULL")
@dp.expect_or_drop("importe_positivo", "amount > 0")
def silver_pedidos():
    return spark.readStream.table("bronze_pedidos")

@dp.materialized_view
def gold_total():
    return spark.read.table("silver_pedidos").agg(_sum("amount").alias("total"))`,
          steps: [
            "Ejecuta la celda A para crear `p1.json`. Crea un pipeline con el archivo de abajo (catálogo `workspace`, esquema `default`) y pulsa Run. Mira el grafo: bronze, silver y gold.",
            "Consulta `silver_pedidos`: debe tener 2 filas (id 1 e id nulo); la fila con `amount` -5 se descartó. En el detalle del dataset verás los fallos de `id_presente` (warn) y los descartes de `importe_positivo`. `gold_total` vale 17.",
            "Cambia `dp.expect` por `dp.expect_or_fail`, añade `p2.json` con `{\"id\":null,\"amount\":3}` al volumen y ejecuta: el update debe fallar. Lee el error en el event log.",
            "Cambia `id_presente` a `dp.expect_or_drop` y vuelve a ejecutar: ahora `p2.json` se procesa y su fila con id nulo se descarta sin fallar. Compara con el comportamiento warn del paso 2. La fila con id nulo de `p1.json` (amount 7) sigue en silver: una streaming table no reprocesa lo que ya leyó.",
            "Borra `p1.json` del volumen y lanza un Full refresh (Run pipeline con opciones): bronze se vacía y se reprocesa solo lo que queda en la fuente, así que las filas de `p1.json` desaparecen del destino. Ese es el riesgo del full refresh.",
          ],
        },
      },
    },
    // ───────────────────────── Fundamentos 7 ─────────────────────────
    {
      kind: "new",
      d: 0,
      topic: {
        t: T7,
        s: "Unity Catalog metastore catalog schema managed external tables GRANT privileges",
        b: [
          "Jerarquía de Unity Catalog: metastore (uno por región, asignado a workspaces de la cuenta) > catalog > schema > objetos (tables, views, volumes, functions, models). Los objetos se nombran con tres niveles: `catalog.schema.table`. Credenciales de almacenamiento, external locations, connections y shares cuelgan directamente del metastore, no del espacio de nombres.",
          "Tabla gestionada (managed): Unity Catalog controla el almacenamiento y el ciclo de vida de los ficheros (normalmente Delta). `DROP TABLE` la quita y sus ficheros se purgan pasado el periodo de recuperación (7 días por defecto, `UNDROP TABLE` dentro de ese plazo). Es la opción recomendada por defecto.",
          "Tabla externa (external): los datos viven en una ruta de almacenamiento que tú gestionas y UC solo gobierna metadatos y acceso. `DROP TABLE` la quita de UC pero los ficheros se quedan en el almacenamiento. Se crea con `LOCATION` sobre una ruta cubierta por una external location.",
          "Storage credential: objeto que guarda cómo acceder al almacenamiento cloud (por ejemplo un rol IAM). External location: vincula una ruta cloud con una storage credential. Los permisos se conceden sobre la external location (`CREATE EXTERNAL TABLE`, `READ FILES`, `WRITE FILES`), no sobre los ficheros.",
          "Volumes: gobiernan ficheros no tabulares (CSV, JSON, imágenes, modelos) con la ruta `/Volumes/<catalog>/<schema>/<volume>/...`. Un managed volume usa el almacenamiento gestionado de UC; un external volume se registra sobre una ruta existente y al borrarlo los ficheros se quedan. Permisos: `READ VOLUME` y `WRITE VOLUME`.",
          "Privilegios básicos: `USE CATALOG` y `USE SCHEMA` permiten llegar a los objetos (sin ellos no entras aunque tengas `SELECT`); `SELECT` lee una tabla o vista; `MODIFY` inserta, actualiza y borra; `CREATE TABLE` crea tablas en un esquema; `ALL PRIVILEGES` es el conjunto de permisos básicos del objeto (no incluye `MANAGE`).",
          "Sintaxis: `GRANT SELECT ON TABLE main.sales.orders TO analysts`, `REVOKE SELECT ON TABLE main.sales.orders FROM analysts`, `SHOW GRANTS ON TABLE main.sales.orders`. Los privilegios se heredan hacia abajo: `GRANT SELECT ON SCHEMA main.sales` cubre todas las tablas y vistas actuales y futuras del esquema.",
          "Propietario (owner): quien crea un objeto es su owner y tiene todos los privilegios sobre él y puede concederlos. Se cambia con `ALTER TABLE ... OWNER TO`. Buena práctica: que el owner sea un grupo, no una persona.",
          "Principales (usuarios, service principals, grupos) y grupos: Unity Catalog es de cuenta, así que se recomienda crear grupos a nivel de cuenta y conceder privilegios a grupos. Los grupos locales de workspace son heredados y no sirven para privilegios de UC.",
          "`information_schema` de cada catálogo (y `system.information_schema` con todo el metastore) expone metadatos por SQL: `tables`, `columns`, `table_privileges`, etc., filtrados por lo que el usuario puede ver. `SHOW GRANTS` y `DESCRIBE TABLE EXTENDED` (muestra el tipo MANAGED o EXTERNAL y la ubicación) complementan.",
          "Conceptos que el Professional da por sabidos: Delta Sharing comparte datos con otras organizaciones sin copiarlos; Lakehouse Federation consulta bases de datos externas (por ejemplo PostgreSQL) mediante una connection y un foreign catalog; `hive_metastore` es el metastore heredado de cada workspace, sin el gobierno de UC, y se migra a Unity Catalog.",
        ],
        c: `-- Permisos mínimos para leer una tabla
GRANT USE CATALOG ON CATALOG main TO analysts;
GRANT USE SCHEMA ON SCHEMA main.sales TO analysts;
GRANT SELECT ON TABLE main.sales.orders TO analysts;

-- O a nivel de esquema (heredado por tablas actuales y futuras)
GRANT SELECT ON SCHEMA main.sales TO analysts;
REVOKE SELECT ON SCHEMA main.sales FROM analysts;
SHOW GRANTS ON TABLE main.sales.orders;

-- Gestionada vs externa
CREATE TABLE main.sales.orders (id INT);                       -- managed
CREATE TABLE main.sales.ext_orders (id INT) LOCATION 's3://bucket/orders';  -- external`,
        x: [
          "`SELECT` sin `USE CATALOG` y `USE SCHEMA` en los contenedores no da acceso a la tabla.",
          "`DROP TABLE` de una tabla externa NO borra los ficheros; en una gestionada se purgan tras el periodo de recuperación (7 días por defecto).",
          "Un `GRANT` en un esquema o catálogo se hereda por los objetos actuales y futuros; no hay que repetirlo en cada tabla nueva.",
          "Los grupos de workspace locales no sirven para privilegios de Unity Catalog; usa grupos de cuenta.",
          "Los volumes son para ficheros no tabulares; las tablas externas necesitan una external location sobre la ruta, y los montajes con `dbutils.fs.mount` son el enfoque antiguo no gobernado por UC.",
        ],
        l: [
          ["Qué es Unity Catalog", "data-governance/unity-catalog/"],
          ["Privilegios y securables", "data-governance/unity-catalog/manage-privileges/privileges"],
          ["Tablas gestionadas", "tables/managed"],
          ["Volumes", "volumes/"],
        ],
      },
      practice: {
        q: ["Unity Catalog: permisos mínimos para leer una tabla", "Unity Catalog: DROP de tabla externa deja los ficheros"],
        g: [
          {
            k: "tree",
            t: "Jerarquía de Unity Catalog",
            n: [[0, "Metastore", "uno por región; contiene credenciales, external locations, shares"], [1, "Catalog", "primer nivel del nombre: `main`"], [2, "Schema", "segundo nivel: `main.sales`"], [3, "Table / View", "`main.sales.orders`"], [3, "Volume", "`/Volumes/main/sales/raw`"], [3, "Function / Model", "otros objetos del esquema"]],
            note: "`USE CATALOG` y `USE SCHEMA` abren el camino; `SELECT` y demás actúan sobre el objeto y se heredan hacia abajo.",
          },
          {
            k: "compare",
            t: "Tabla gestionada frente a externa",
            cols: [
              ["Managed", ["UC gestiona los ficheros", "`DROP`: purgado tras 7 días (`UNDROP` posible)", "Almacenamiento del metastore, catálogo o esquema"]],
              ["External", ["Tú gestionas la ruta; UC gobierna acceso", "`DROP`: los ficheros se quedan", "`LOCATION` + external location + storage credential"]],
            ],
            note: "`DESCRIBE TABLE EXTENDED` muestra el tipo y la ubicación.",
          },
        ],
        r: [
          {
            q: "El grupo `analysts` tiene `SELECT` sobre `main.sales.orders` y `USE SCHEMA` sobre `main.sales`, pero ningún permiso en el catálogo `main`. Un analista ejecuta `SELECT * FROM main.sales.orders`. ¿Qué pasa?",
            o: [
              ["Falla por falta de `USE CATALOG` sobre `main`", "Hacen falta permisos de uso en todos los contenedores: catálogo y esquema, además de `SELECT`."],
              ["Funciona, porque `SELECT` en la tabla es suficiente", "Sin `USE CATALOG` no se puede llegar al esquema ni a la tabla."],
              ["Funciona pero devuelve 0 filas", "El resultado no se filtra en silencio: la consulta se rechaza por permisos."],
              ["Funciona solo si el analista es el owner del esquema", "Ser owner daría acceso, pero no es lo que se pregunta; sin ser owner falla."],
            ],
          },
          {
            q: "Creas una tabla gestionada `workspace.uc_lab.pedidos`, la borras con `DROP TABLE` y, dos días después, ejecutas `UNDROP TABLE workspace.uc_lab.pedidos`. ¿Qué ocurre con los datos?",
            o: [
              ["Se recupera con sus datos, porque sigue dentro del periodo de 7 días", "En UC los ficheros de una tabla gestionada se purgan de forma asíncrona tras el periodo de recuperación (7 días por defecto)."],
              ["No se puede: `DROP TABLE` borra los ficheros al instante y para siempre", "UC conserva los ficheros durante el periodo de recuperación."],
              ["Se recupera solo el esquema de columnas, pero la tabla queda sin filas", "Se recuperan también los datos mientras no se haya purgado."],
              ["Solo funciona con tablas externas, no con tablas gestionadas", "`UNDROP` es para gestionadas (y externas); aquí aplica a la gestionada."],
            ],
          },
          {
            q: "Ejecutas `GRANT SELECT ON SCHEMA main.sales TO analysts` y luego `REVOKE SELECT ON TABLE main.sales.orders FROM analysts`. ¿Pueden los analysts leer `orders`?",
            o: [
              ["Sí: el permiso heredado del esquema sigue vigente; el REVOKE no lo quita", "El REVOKE solo retira un privilegio concedido directamente en la tabla; el heredado del esquema permanece."],
              ["No: el REVOKE sobre la tabla es más específico y siempre gana al del esquema", "UC no tiene permisos de denegación: la herencia se mantiene."],
              ["No: el REVOKE de la tabla elimina también el GRANT concedido en el esquema", "Son concesiones en objetos distintos."],
              ["Depende del owner de la tabla, que debe aprobar el REVOKE antes de aplicarse", "El owner puede conceder, pero no hay aprobaciones pendientes."],
            ],
          },
        ],
        e: {
          code: `# Free Edition (serverless): catálogo workspace. Pega y ejecuta.
spark.sql("CREATE SCHEMA IF NOT EXISTS workspace.uc_lab")
spark.sql("CREATE OR REPLACE TABLE workspace.uc_lab.pedidos (id INT, total DOUBLE)")
spark.sql("INSERT INTO workspace.uc_lab.pedidos VALUES (1, 10.5), (2, 20.0)")
display(spark.sql("DESCRIBE TABLE EXTENDED workspace.uc_lab.pedidos"))
display(spark.sql("SHOW GRANTS ON TABLE workspace.uc_lab.pedidos"))
display(spark.sql("SELECT table_name, table_type FROM workspace.information_schema.tables WHERE table_schema = 'uc_lab'"))`,
          steps: [
            "Ejecuta la celda. En `DESCRIBE TABLE EXTENDED` busca `Type` (MANAGED) y `Location`: es almacenamiento gestionado por UC. En el resultado de `information_schema` busca `pedidos` y su `table_type`.",
            "Ejecuta `SHOW GRANTS ON TABLE workspace.uc_lab.pedidos` y luego `SHOW GRANTS ON SCHEMA workspace.uc_lab`: observa quién es el owner y qué privilegios aparecen.",
            "Prueba a conceder SELECT sobre la tabla al grupo `account users` con `GRANT SELECT ON TABLE workspace.uc_lab.pedidos TO` seguido del nombre entre acentos graves (lleva un espacio) y mira `SHOW GRANTS`; después haz el `REVOKE` equivalente con `FROM`. Si tu workspace no lo permite, anota el mensaje.",
            "Ejecuta `DROP TABLE workspace.uc_lab.pedidos` y luego un `SELECT` sobre ella: falla. Ejecuta `UNDROP TABLE workspace.uc_lab.pedidos` y comprueba que los datos vuelven.",
            "Crea un volume con `CREATE VOLUME workspace.uc_lab.docs`, escribe un fichero con `dbutils.fs.put(\"/Volumes/workspace/uc_lab/docs/a.txt\", \"hola\", True)` y léelo. Compara la ruta de un volume con la de una tabla (`catalog.schema.table`).",
          ],
        },
      },
    },
    // ───────────────────────── Fundamentos 8 ─────────────────────────
    {
      kind: "new",
      d: 0,
      topic: {
        t: T8,
        s: "Lakeflow Jobs tasks dependencies retries schedule trigger repair run",
        b: [
          "Un job de Lakeflow Jobs es la unidad de orquestación: un conjunto de tareas (tasks) con dependencias que forman un DAG (grafo dirigido sin ciclos). Un job puede tener hasta 1000 tareas. Cada ejecución del job es un run.",
          "Tipos de tarea: notebook, Python script, Python wheel, SQL (consulta, alerta, dashboard), pipeline (ejecuta un pipeline declarativo), dbt, JAR, Run Job (llama a otro job). Tareas de control: If/else (rama según una condición sobre un valor) y For each (repite una tarea para cada elemento de una lista, en paralelo hasta una concurrencia).",
          "Dependencias: cada tarea declara de qué otras depende (`depends_on`); las que no dependen entre sí corren en paralelo. La condición `Run if` decide cuándo corre una tarea según sus dependencias: All succeeded (por defecto), At least one succeeded, None failed, All done, At least one failed, All failed. Si no se cumple, la tarea queda como Upstream failed o Excluded.",
          "Computación: serverless (Databricks gestiona los recursos; es lo más simple y se escala solo, y lo que usa Free Edition), job cluster clásico (se crea para el run y se destruye al terminar, más barato que all-purpose) o all-purpose (clúster interactivo compartido, caro y no recomendado para producción).",
          "Triggers: schedule (cron con zona horaria; se escribe en Quartz cron), file arrival (lanza el job cuando llegan ficheros nuevos a un volumen o external location de Unity Catalog; no usa comodines ni se dispara por sobrescrituras), table update (cuando cambian tablas fuente) y continuous (siempre hay un run activo; al terminar o fallar arranca otro). Por defecto, un job permite un solo run activo a la vez.",
          "Reintentos y timeouts por tarea: por defecto no se reintenta. Se configura el máximo de reintentos y el intervalo mínimo entre ellos; el timeout marca la tarea como Timed Out y, si hay reintentos, aplica a cada intento (con la opción de reintentar al agotar el timeout, ese intento se vuelve a lanzar). Los jobs serverless optimizan los reintentos de forma automática.",
          "Notificaciones: aviso por email, Slack o webhooks al empezar, tener éxito, fallar o tardar demasiado. En el Professional se usan para alertar de fallos sin mirar la UI.",
          "Parámetros: los job parameters son pares clave-valor del job que llegan a las tareas (`{{job.parameters.fecha}}`). Los task values permiten pasar datos entre tareas: `dbutils.jobs.taskValues.set(key=\"filas\", value=42)` en una tarea y `{{tasks.ingest.values.filas}}` en los parámetros de las siguientes. Un valor ocupa como máximo 48 KiB en JSON.",
          "Repair run: tras un fallo, vuelve a ejecutar solo las tareas fallidas y las que dependen de ellas, con la configuración actual del job; las tareas que ya fueron bien no se repiten. Solo en jobs de dos o más tareas. Si una tarea no es idempotente, repararla puede duplicar datos.",
          "Run as: la identidad con la que se ejecuta el job (el usuario que lo creó o un service principal, que es lo recomendable en producción). Los permisos que cuentan son los de esa identidad sobre tablas y volúmenes, no los de quien pulsa Run now.",
          "Declarative Automation Bundles (antes Databricks Asset Bundles): defines jobs, pipelines y demás en un `databricks.yml` (más YAMLs de recursos) en tu repo y los despliegas como código con la CLI: `databricks bundle validate`, `databricks bundle deploy -t dev` y `databricks bundle run -t dev <recurso>`. Un target es un entorno (dev, prod) con sus ajustes.",
        ],
        c: `# job.yml dentro de un bundle (databricks.yml lo incluye)
resources:
  jobs:
    etl_diario:
      name: etl_diario
      schedule:
        quartz_cron_expression: "0 0 6 * * ?"
        timezone_id: Europe/Madrid
      tasks:
        - task_key: ingest
          notebook_task: { notebook_path: ../src/ingest.py }
          max_retries: 2
          min_retry_interval_millis: 300000
        - task_key: publish
          depends_on: [{ task_key: ingest }]
          run_if: ALL_SUCCESS
          notebook_task: { notebook_path: ../src/publish.py }

# CLI
databricks bundle validate
databricks bundle deploy -t dev
databricks bundle run -t dev etl_diario`,
        x: [
          "Por defecto una tarea fallida no se reintenta; los reintentos se configuran en cada tarea, no en el job.",
          "`Run if` por defecto es All succeeded: una tarea de limpieza que debe correr siempre necesita All done.",
          "Repair run repite solo lo fallido y sus dependientes; Run now repite todo el job desde el principio.",
          "File arrival y continuous no son lo mismo: file arrival reacciona a ficheros nuevos en UC; continuous mantiene siempre un run activo.",
          "`bundle deploy` crea o actualiza los recursos; `bundle run` ejecuta un recurso ya desplegado; `bundle init` solo genera el proyecto de la plantilla.",
        ],
        l: [
          ["Lakeflow Jobs", "jobs/"],
          ["Triggers de jobs", "jobs/triggers"],
          ["Reparar ejecuciones fallidas", "jobs/repair-job-failures"],
          ["Declarative Automation Bundles", "dev-tools/bundles/"],
        ],
      },
      practice: {
        q: ["Jobs: reintentos por tarea", "Jobs: Run if All done"],
        g: [
          {
            k: "flow",
            t: "Un DAG de job con rama condicional",
            n: [["ingest", "notebook; publica `row_count` como task value"], ["check", "If/else: `{{tasks.ingest.values.row_count}}` > 0"], ["publish (true)", "se ejecuta si hay filas"], ["notify (false)", "avisa de que no hubo datos"]],
            note: "Las tareas sin dependencia entre sí se ejecutan en paralelo.",
          },
          {
            k: "table",
            t: "Run if según el resultado de las dependencias",
            cols: ["Condición", "Se ejecuta cuando", "Si no se cumple"],
            rows: [
              ["All succeeded (por defecto)", "Todas las dependencias fueron bien", "Upstream failed"],
              ["None failed", "Ninguna falló y al menos una se ejecutó", "Upstream failed"],
              ["All done", "Todas terminaron, sea cual sea el resultado", "Siempre corre"],
              ["At least one failed", "Alguna dependencia falló", "Excluded"],
            ],
            hl: [2],
            note: "Para limpiezas o notificaciones que deben correr siempre, usa All done.",
          },
        ],
        r: [
          {
            q: "Un job tiene la tarea `A` y la tarea `B` (que depende de `A` con Run if por defecto). `A` falla. ¿Qué estado tiene `B`?",
            o: [
              ["Upstream failed: no se ejecuta", "Con All succeeded, una dependencia fallida impide que la tarea corra y queda como Upstream failed."],
              ["Se ejecuta igualmente, porque `B` es independiente del resultado", "Eso requeriría Run if All done."],
              ["Failed, igual que `A`", "`B` no llegó a ejecutarse, así que no es un fallo propio."],
              ["Excluded, porque Run if no se cumplió", "Excluded se usa cuando no se cumple una condición de fallo como At least one failed, no con All succeeded."],
            ],
          },
          {
            q: "Una tarea tiene timeout de 30 minutos, 2 reintentos y la opción de reintentar al agotar el timeout activada. Un intento se queda colgado. ¿Qué pasa?",
            o: [
              ["Se marca Timed Out a los 30 minutos y se reintenta, con timeout en cada intento", "Si configuras timeout y reintentos, el timeout se aplica a cada reintento; con reintentar al agotar el timeout activado, el intento Timed Out se vuelve a lanzar."],
              ["El timeout se aplica a todos los intentos sumados: 30 minutos en total para la tarea", "Se aplica a cada intento, no a la suma."],
              ["No se reintenta nunca: el timeout cancela los reintentos pendientes de la tarea", "Con la opción de reintentar al agotar el timeout activada, el timeout sí dispara los reintentos; no los anula."],
              ["El job espera para siempre porque el timeout solo avisa y no detiene la tarea", "El timeout detiene la tarea; lo que solo avisa es el umbral de duración esperada."],
            ],
          },
          {
            q: "Un job de seis tareas falla en la 4. Corriges el código y pulsas Repair run. ¿Qué se ejecuta?",
            o: [
              ["La tarea 4 y las que dependen de ella", "Repair run repite las tareas fallidas y sus dependientes, con la configuración actual del job."],
              ["Las seis tareas desde el principio", "Eso es Run now."],
              ["Solo la tarea 4, y las dependientes quedan sin ejecutar", "Las dependientes también se repiten para completar el run."],
              ["Solo las tareas anteriores a la 4", "Esas ya terminaron bien y no se repiten."],
            ],
          },
        ],
        e: {
          code: `# Notebook de la tarea "A" (Free Edition, serverless). Parámetro de tarea: fallar = no
dbutils.widgets.text("fallar", "no")
if dbutils.widgets.get("fallar") == "si":
    raise Exception("fallo provocado para practicar Repair run")
dbutils.jobs.taskValues.set(key="filas", value=42)
print("A terminó bien")

# Notebook de la tarea "B": imprime el valor recibido en el parámetro "n"
dbutils.widgets.text("n", "")
print("B recibe n =", dbutils.widgets.get("n"))`,
          steps: [
            "Crea dos notebooks con el código de A y de B. En Jobs & Pipelines, crea un job con la tarea `A` (notebook A, parámetro `fallar` = `si`) y la tarea `B` (notebook B, depende de `A`, parámetro `n` = `{{tasks.A.values.filas}}`).",
            "Ejecuta el job con Run now: `A` falla y `B` queda como Upstream failed. En la vista del run mira los estados de las dos tareas.",
            "Pulsa Repair run, cambia el parámetro `fallar` a `no` y confirma: solo se repiten `A` y `B`. Comprueba en la salida de `B` que recibió `n = 42`.",
            "Añade a `A` un reintento: Max retries 1. Vuelve a lanzar con `fallar` = `si` y observa que se hacen dos intentos antes de marcar la tarea como fallida (en serverless los reintentos pueden optimizarse solos: si no ves dos intentos, revisa ese ajuste).",
            "Añade una tarea `limpieza` que dependa de `A` con Run if = All done, lanza con `fallar` = `si` y comprueba que se ejecuta aunque `A` falle. Repite con la condición por defecto y compara.",
          ],
        },
      },
    },
  ],
};
