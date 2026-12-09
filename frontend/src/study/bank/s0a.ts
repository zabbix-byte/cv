import type { BankFile } from "./types";

// Phase 0 (Associate-level foundations), part A: lakehouse and compute, Delta Lake, Spark SQL and DataFrames, incremental ingestion.
const T1 = "Fundamentos 1: Lakehouse, cómputo y workspace (clusters, SQL warehouses, serverless)";
const T2 = "Fundamentos 2: Delta Lake (ACID, transaction log, time travel, MERGE, OPTIMIZE y VACUUM)";
const T3 = "Fundamentos 3: Spark SQL y DataFrames (CTAS, vistas, joins, agregaciones, JSON y arrays)";
const T4 = "Fundamentos 4: Ingesta incremental (COPY INTO, Auto Loader, read_files)";

export const BANK_S0A: BankFile = {
  questions: [
    // ───────────── Fundamentos 1 ─────────────
    { d: 0, t: T1,
      q: "A nightly ETL notebook runs as a scheduled job on a shared all-purpose cluster that analysts also use for ad hoc work during the day. The team wants to cut cost and stop the job from competing with interactive users, without managing infrastructure. What should they do?",
      es: "Un notebook de ETL nocturno se ejecuta como job programado en un cluster all-purpose compartido que los analistas también usan de día para trabajo ad hoc. El equipo quiere reducir coste y que el job no compita con los usuarios interactivos, sin gestionar infraestructura. ¿Qué debe hacer?",
      o: [
        ["Run the job on job compute or serverless jobs compute, so resources exist only while the run lasts.", "Correcta. Job compute y serverless jobs se crean para la ejecución y desaparecen al terminar: cuestan menos por DBU que all-purpose y no comparten recursos con nadie."],
        ["Keep the all-purpose cluster and raise its autoscaling maximum so the nightly run finishes faster.", "Sigue siendo cómputo all-purpose (más caro) y compartido: el job seguiría compitiendo con los analistas durante el día."],
        ["Move the notebook to a SQL warehouse, because warehouses are the cheapest compute for any workload.", "Un SQL warehouse está pensado para SQL y BI; no es la opción general para ejecutar un notebook de ETL y no es 'el más barato para todo'."],
        ["Create a second all-purpose cluster for the job and leave it running overnight so it is always warm.", "Un all-purpose encendido toda la noche sigue facturando y hay que gestionarlo; job compute se crea y se destruye solo."]],
      k: "Job compute vs all-purpose para producción" },
    { d: 0, t: T1,
      q: "Business analysts run SQL queries and refresh dashboards all day against Unity Catalog tables. They do not write Python. Which compute is designed for this workload?",
      es: "Unos analistas de negocio ejecutan consultas SQL y refrescan dashboards todo el día sobre tablas de Unity Catalog. No escriben Python. ¿Qué cómputo está diseñado para esta carga?",
      o: [
        ["A SQL warehouse, ideally serverless so it starts in seconds and scales with concurrent queries.", "Correcta. Los SQL warehouses son el motor para SQL, BI, dashboards y alertas; la versión serverless arranca en segundos y escala con la concurrencia."],
        ["An all-purpose cluster, since only all-purpose clusters can query Unity Catalog tables with SQL.", "Los all-purpose pueden ejecutar SQL, pero no son el motor pensado para BI y cualquier otro cómputo con UC también puede."],
        ["A job compute cluster per analyst, because job compute is optimized for interactive BI queries.", "Job compute es efímero y está pensado para ejecutar jobs programados, no para consultas interactivas continuas."],
        ["A serverless notebook session per analyst, because dashboards need a Python runtime to render.", "Los dashboards SQL no necesitan Python; se ejecutan en un SQL warehouse."]],
      k: "SQL warehouse para BI y dashboards" },
    { d: 0, t: T1,
      q: "A parent notebook calls a helper notebook as shown. The helper notebook defines the function clean_name. What happens when the second cell runs?",
      es: "Un notebook padre llama a un notebook auxiliar como se muestra. El auxiliar define la función clean_name. ¿Qué ocurre al ejecutar la segunda celda?",
      code: "# cell 1\ndbutils.notebook.run(\"./helpers\", 60)\n\n# cell 2\nprint(clean_name(\"  ana \"))",
      o: [
        ["A NameError is raised, because dbutils.notebook.run runs the child separately and shares none of its functions.", "Correcta. dbutils.notebook.run lanza el hijo como una ejecución aparte; solo devuelve un string de salida. Para compartir funciones y variables hay que usar %run."],
        ["It prints Ana, because the child notebook runs inside the same Python session and namespace as the parent notebook.", "Eso es lo que hace %run, no dbutils.notebook.run, que no comparte contexto."],
        ["It prints Ana, but only if the helper ends with dbutils.notebook.exit to publish its functions.", "notebook.exit solo devuelve un valor string al llamador; no exporta funciones."],
        ["Cell 1 fails, because notebooks cannot be called with a relative path from dbutils, only with absolute workspace paths.", "Las rutas relativas son válidas; la celda 1 se ejecuta bien y el fallo llega en la celda 2."]],
      k: "dbutils.notebook.run vs %run" },
    { d: 0, t: T1,
      q: "A security team asks where the Spark executors of a classic compute cluster run and where the web application and job scheduling services run. Which description is correct?",
      es: "Un equipo de seguridad pregunta dónde se ejecutan los executors de Spark de un cluster de cómputo clásico y dónde corren la aplicación web y los servicios de planificación de jobs. ¿Qué descripción es correcta?",
      o: [
        ["Executors run in the customer's cloud account (compute plane); the UI and job scheduling run in Databricks' control plane.", "Correcta. En cómputo clásico el compute plane está en la cuenta cloud del cliente; el control plane (UI, notebooks, jobs, metadatos) lo gestiona Databricks."],
        ["Executors run in the Databricks control plane, and only the data files are kept in the customer's cloud account storage.", "Los executors procesan en el compute plane; el control plane no ejecuta tu código Spark."],
        ["Everything runs in the Databricks account, and the customer's storage is used only as a backup target for tables.", "Los datos viven en el almacenamiento del cliente y es donde se leen y escriben; no es un simple backup."],
        ["The web UI runs in the customer's account, while the executors run in the Databricks account.", "Es al revés: la UI es del control plane y, en clásico, los executors son de la cuenta del cliente."]],
      k: "Control plane vs compute plane" },
    { d: 0, t: T1,
      q: "A developer prefers to write and debug PySpark code in a local IDE with breakpoints, while the code runs against data and compute in the Databricks workspace. Which tool enables this?",
      es: "Un desarrollador prefiere escribir y depurar código PySpark en un IDE local con breakpoints, mientras el código se ejecuta contra datos y cómputo del workspace de Databricks. ¿Qué herramienta lo permite?",
      o: [
        ["Databricks Connect, which runs the IDE's Spark code on remote workspace compute.", "Correcta. Databricks Connect conecta IDEs y aplicaciones locales con el cómputo del workspace para ejecutar y depurar código Spark."],
        ["The %run magic command, which executes files from the local IDE directly on the attached cluster.", "%run ejecuta otro notebook del workspace dentro del actual; no conecta un IDE local."],
        ["A Git folder, which executes the code of a connected repository on workspace compute.", "Una Git folder versiona el código en el workspace pero no ejecuta tu IDE local contra el cómputo remoto."],
        ["dbutils.notebook.run, which launches the local script as a child notebook run.", "Ejecuta notebooks del workspace; no sirve para depurar desde un IDE local."]],
      k: "Databricks Connect" },
    { d: 0, t: T1,
      q: "A company keeps raw Parquet files in a data lake. Concurrent jobs sometimes leave half-written results, and BI users need governed SQL access to the same data. Which lakehouse approach addresses both problems?",
      es: "Una empresa guarda ficheros Parquet en bruto en un data lake. Jobs concurrentes a veces dejan resultados a medio escribir y los usuarios de BI necesitan acceso SQL gobernado a los mismos datos. ¿Qué enfoque lakehouse resuelve ambos problemas?",
      o: [
        ["Store the data as Delta tables in Unity Catalog, so writes are ACID and access is governed.", "Correcta. Delta aporta transacciones ACID sobre el almacenamiento de objetos y Unity Catalog aporta gobierno y acceso SQL: es la esencia del lakehouse."],
        ["Copy the files into a separate data warehouse for BI and keep the lake only for machine learning workloads.", "Duplica datos y pipelines; es justo la arquitectura de dos sistemas que el lakehouse evita."],
        ["Add a retry loop around each Parquet write and give BI users the storage path directly.", "Los reintentos no dan atomicidad ni aislamiento y dar la ruta sin gobierno rompe el control de acceso."],
        ["Convert the Parquet files to CSV, which SQL warehouses can query with stronger consistency.", "CSV no añade consistencia transaccional ni gobierno; es un formato peor."]],
      k: "Lakehouse: Delta + Unity Catalog" },

    // ───────────── Fundamentos 2 ─────────────
    { d: 0, t: T2,
      q: "At 09:00 a data engineer ran a DELETE statement without a WHERE clause on a managed Delta table. It is now 11:00 and the table is empty. The table was last vacuumed a month ago with default settings. What is the simplest way to recover the data?",
      es: "A las 09:00 un ingeniero ejecutó un DELETE sin WHERE sobre una tabla Delta gestionada. Son las 11:00 y la tabla está vacía. La tabla se limpió con VACUUM por última vez hace un mes con la configuración por defecto. ¿Cuál es la forma más sencilla de recuperar los datos?",
      o: [
        ["Check DESCRIBE HISTORY for the version before the DELETE and run RESTORE TABLE to that version.", "Correcta. La tabla conserva sus versiones y los ficheros de datos de hace 2 horas siguen ahí (VACUUM solo borra los de más de 7 días): RESTORE crea una versión nueva con los datos antiguos."],
        ["Recreate the table with CREATE OR REPLACE TABLE and reload all the data from the original source systems.", "Funciona pero es mucho más trabajo; time travel permite volver atrás sin recargar."],
        ["Run VACUUM on the table so the deleted rows are brought back from the transaction log files.", "VACUUM borra ficheros que ya no se usan; nunca recupera datos."],
        ["Run OPTIMIZE on the table so the deleted files are compacted back into the latest table version.", "OPTIMIZE compacta ficheros de la versión actual; no deshace un DELETE."]],
      k: "RESTORE y DESCRIBE HISTORY" },
    { d: 0, t: T2,
      q: "An analyst runs SELECT * FROM sales VERSION AS OF 3 and gets an error saying that some underlying data files no longer exist. The history still lists version 3, which is 20 days old. Which explanation is most likely?",
      es: "Un analista ejecuta SELECT * FROM sales VERSION AS OF 3 y recibe un error que dice que algunos ficheros de datos ya no existen. El historial todavía lista la versión 3, que tiene 20 días. ¿Qué explicación es más probable?",
      o: [
        ["VACUUM removed the data files of that version, because they exceed the default retention of 7 days.", "Correcta. El historial (log, 30 días por defecto) puede seguir mostrando la versión, pero VACUUM borra los ficheros sin referenciar con más de 7 días y sin ellos no hay time travel."],
        ["Time travel only works for versions created in the last 24 hours, whether or not VACUUM has ever run.", "No hay un límite de 24 horas: el límite lo marca la retención de ficheros y de historial."],
        ["OPTIMIZE deleted the files of version 3 when it compacted the table into larger files last week.", "OPTIMIZE deja los ficheros viejos en disco hasta que VACUUM los elimina."],
        ["The _delta_log folder was cleaned by VACUUM, so version 3 no longer exists in the transaction log of the table.", "VACUUM no toca _delta_log; la versión sigue en el historial, lo que falta son los ficheros de datos."]],
      k: "VACUUM y límites del time travel" },
    { d: 0, t: T2,
      q: "A MERGE that upserts customer changes into a Delta table fails with an error saying that multiple source rows matched the same target row. The source contains several updates per customer_id. How should the engineer fix it?",
      es: "Un MERGE que hace upsert de cambios de clientes en una tabla Delta falla con un error que indica que varias filas de origen coinciden con la misma fila de destino. El origen contiene varias actualizaciones por customer_id. ¿Cómo debe arreglarlo?",
      code: "MERGE INTO customers t\nUSING updates s\nON t.customer_id = s.customer_id\nWHEN MATCHED THEN UPDATE SET *\nWHEN NOT MATCHED THEN INSERT *",
      o: [
        ["Deduplicate the source first, keeping one row per customer_id, for example the latest by timestamp.", "Correcta. MERGE exige como mucho una fila de origen por fila de destino al actualizar; se resuelve quedándose con una por clave (por ejemplo con ROW_NUMBER)."],
        ["Add mergeSchema = true so that MERGE can accept more than one source row per key in the updates.", "mergeSchema afecta a la evolución de columnas, no a la cardinalidad de las coincidencias."],
        ["Replace WHEN MATCHED with WHEN NOT MATCHED BY SOURCE so that the conflicting rows are skipped.", "Esa cláusula actúa sobre filas del destino sin pareja en el origen; no resuelve duplicados."],
        ["Run OPTIMIZE on the target table so that each customer_id has a single file before the merge runs.", "El número de ficheros del destino no influye; el problema son las claves repetidas en el origen."]],
      k: "MERGE: deduplicar el origen" },
    { d: 0, t: T2,
      q: "A Delta table has columns id and name. A nightly append writes a DataFrame that has an extra column, discount, and fails with an AnalysisException about a schema mismatch. The team wants new columns added automatically with the smallest code change. What should they do?",
      es: "Una tabla Delta tiene las columnas id y name. Un append nocturno escribe un DataFrame con una columna extra, discount, y falla con una AnalysisException por incompatibilidad de esquema. El equipo quiere que las columnas nuevas se añadan automáticamente con el menor cambio de código. ¿Qué debe hacer?",
      o: [
        ["Add .option(\"mergeSchema\", \"true\") to the write so the new column is added to the table.", "Correcta. Por defecto Delta aplica schema enforcement y rechaza columnas que no existen; mergeSchema activa la evolución y añade discount (NULL en las filas antiguas)."],
        ["Switch the write mode from append to overwrite, which always accepts any schema from the DataFrame.", "Overwrite también aplica enforcement; solo overwriteSchema reemplaza el esquema, y además reescribiría todos los datos."],
        ["Run OPTIMIZE on the table so that its metadata is refreshed and picks up the new column.", "OPTIMIZE no modifica el esquema de la tabla."],
        ["Drop the table and recreate it from the DataFrame at the start of every nightly run to match.", "Perdería historial y es innecesario; la evolución de esquema existe justo para esto."]],
      k: "Schema enforcement y mergeSchema" },
    { d: 0, t: T2,
      q: "After running OPTIMIZE on a large Delta table, the engineer notices that the total storage used is larger, not smaller, and asks why the old small files are still there. What is the explanation?",
      es: "Tras ejecutar OPTIMIZE en una tabla Delta grande, el ingeniero ve que el almacenamiento total es mayor, no menor, y pregunta por qué siguen ahí los ficheros pequeños antiguos. ¿Cuál es la explicación?",
      o: [
        ["OPTIMIZE writes new compacted files and marks the old ones as removed in the log; VACUUM deletes them later.", "Correcta. OPTIMIZE crea una versión nueva; los ficheros viejos se conservan para el time travel hasta que VACUUM los borre tras la retención."],
        ["OPTIMIZE keeps a permanent backup of every small file for auditing purposes, and those files can never be deleted afterwards.", "No son un backup permanente: VACUUM los elimina cuando superan la retención."],
        ["OPTIMIZE failed halfway, so Delta kept both the old and the new files until the next run.", "Los commits son atómicos; si fallase no habría versión nueva. Esto es el comportamiento normal."],
        ["The storage metrics are cached by the cluster, so the old files will disappear from them after a restart.", "El tamaño real en almacenamiento no depende de ninguna caché de cluster."]],
      k: "OPTIMIZE no libera espacio sin VACUUM" },
    { d: 0, t: T2,
      q: "A table has the schema (id INT, name STRING). An engineer runs the statement shown, where the SELECT returns three columns. What is the result?",
      es: "Una tabla tiene el esquema (id INT, name STRING). Un ingeniero ejecuta la sentencia mostrada, donde el SELECT devuelve tres columnas. ¿Cuál es el resultado?",
      code: "INSERT OVERWRITE TABLE customers\nSELECT id, name, loyalty_tier\nFROM staging_customers;",
      o: [
        ["The statement fails, because INSERT OVERWRITE keeps the table schema, which has two columns.", "Correcta. INSERT OVERWRITE no cambia la definición de la tabla; para cambiarla hay que usar CREATE OR REPLACE TABLE o activar evolución de esquema."],
        ["The table is replaced and gets a third column, loyalty_tier, added automatically by the write.", "Eso lo haría CREATE OR REPLACE TABLE AS SELECT, no INSERT OVERWRITE."],
        ["The data is loaded and loyalty_tier is silently dropped, because the table has only two columns.", "Delta no descarta columnas en silencio: con columnas de más falla por schema enforcement."],
        ["The table history is erased, because INSERT OVERWRITE always starts a new table lineage.", "Sigue siendo la misma tabla y su historial se conserva como una versión más."]],
      k: "INSERT OVERWRITE vs CREATE OR REPLACE" },

    // ───────────── Fundamentos 3 ─────────────
    { d: 0, t: T3,
      q: "A team wants a table that holds only the last 30 days of orders, created from the orders table in one statement, without writing the column definitions. Which statement should they use?",
      es: "Un equipo quiere una tabla con solo los pedidos de los últimos 30 días, creada a partir de la tabla orders en una sola sentencia, sin escribir las definiciones de columnas. ¿Qué sentencia deben usar?",
      o: [
        ["CREATE TABLE recent_orders AS SELECT * FROM orders WHERE order_date >= current_date() - INTERVAL 30 DAYS", "Correcta. Un CTAS crea la tabla con el esquema de la consulta y escribe los datos en el mismo paso."],
        ["CREATE VIEW recent_orders AS SELECT * FROM orders WHERE order_date >= current_date() - INTERVAL 30 DAYS", "Una vista guarda la consulta, no una tabla con los datos; se recalcula en cada lectura."],
        ["CREATE TEMP VIEW recent_orders AS SELECT * FROM orders WHERE order_date >= current_date() - INTERVAL 30 DAYS", "Una vista temporal solo existe en la sesión actual y no guarda datos."],
        ["CREATE TABLE recent_orders LIKE orders", "LIKE copia la definición de orders pero no los datos ni el filtro de 30 días."]],
      k: "CTAS vs vista" },
    { d: 0, t: T3,
      q: "A data engineer runs the query shown to list customers that have never placed an order. The customers table has 1,000 rows and 120 of those customers have no rows in orders. What does the query return?",
      es: "Un ingeniero ejecuta la consulta mostrada para listar clientes que nunca han hecho un pedido. La tabla customers tiene 1.000 filas y 120 de esos clientes no tienen filas en orders. ¿Qué devuelve la consulta?",
      code: "SELECT *\nFROM customers c\nLEFT ANTI JOIN orders o\n  ON c.customer_id = o.customer_id",
      o: [
        ["120 rows, with only the columns of customers.", "Correcta. LEFT ANTI JOIN devuelve las filas de la izquierda sin pareja en la derecha y solo con las columnas de la izquierda."],
        ["880 rows, with the columns of customers and orders combined.", "Eso sería más parecido a un INNER JOIN con clientes con pedidos, y un anti join nunca trae columnas de la derecha."],
        ["120 rows, with the columns of customers and NULL in every column from orders.", "Eso describe un LEFT JOIN filtrado por NULL; el anti join no devuelve columnas de orders."],
        ["1,000 rows, because an anti join keeps all rows of the left table.", "El anti join filtra: solo se quedan las filas sin coincidencia."]],
      k: "LEFT ANTI JOIN" },
    { d: 0, t: T3,
      q: "A table events has a STRING column payload that holds JSON such as {\"user\": {\"id\": 42}, \"items\": [{\"sku\": \"A1\"}]}. The engineer needs the user id as an integer with the least code. Which expression is correct?",
      es: "Una tabla events tiene una columna STRING payload con JSON como {\"user\": {\"id\": 42}, \"items\": [{\"sku\": \"A1\"}]}. El ingeniero necesita el id de usuario como entero con el mínimo código. ¿Qué expresión es correcta?",
      o: [
        ["payload:user.id::int", "Correcta. El operador : navega el JSON de una columna STRING con notación de punto y devuelve un string, que se convierte con ::int."],
        ["payload.user.id::int", "El punto accede a campos de un STRUCT, no a JSON dentro de un STRING."],
        ["from_json(payload, 'INT')", "from_json necesita un esquema que describa la estructura completa; con INT no extrae user.id."],
        ["explode(payload).user.id", "explode trabaja con arrays o mapas, no con un STRING de JSON."]],
      k: "JSON con el operador :" },
    { d: 0, t: T3,
      q: "A table orders has a column items of type ARRAY<STRUCT<sku: STRING, qty: INT>>. The engineer wants one output row per item, keeping order_id. Which query does this?",
      es: "Una tabla orders tiene una columna items de tipo ARRAY<STRUCT<sku: STRING, qty: INT>>. El ingeniero quiere una fila de salida por cada item, conservando order_id. ¿Qué consulta lo hace?",
      o: [
        ["SELECT order_id, explode(items) AS item FROM orders", "Correcta. explode genera una fila por cada elemento del array y se puede combinar con otras columnas como order_id."],
        ["SELECT order_id, collect_set(items) AS item FROM orders GROUP BY order_id", "collect_set hace lo contrario: agrega valores en un array sin duplicados."],
        ["SELECT order_id, transform(items, i -> i.sku) AS item FROM orders", "transform devuelve otro array (uno por fila de orders), no una fila por elemento."],
        ["SELECT order_id, exists(items, i -> i.qty > 0) AS item FROM orders", "exists devuelve un booleano por fila de orders; no expande el array."]],
      k: "explode de arrays" },
    { d: 0, t: T3,
      q: "A notebook runs the code shown. How much data does Spark read from the sales table when only this cell is executed?",
      es: "Un notebook ejecuta el código mostrado. ¿Cuántos datos lee Spark de la tabla sales cuando solo se ejecuta esta celda?",
      code: "from pyspark.sql import functions as F\n\ndf = spark.table(\"sales\")\nbig = df.filter(F.col(\"amount\") > 1000)\nsummary = big.groupBy(\"region\").agg(F.sum(\"amount\").alias(\"total\"))",
      o: [
        ["None: filter and groupBy are lazy transformations and no action has been called.", "Correcta. Spark solo construye un plan; la lectura ocurre cuando se llama a una acción como count, show, display o write."],
        ["The whole table, because spark.table reads the data into memory immediately.", "spark.table devuelve un DataFrame perezoso; no carga nada hasta que hay una acción."],
        ["Only the rows with amount > 1000, because filter executes as soon as it is defined.", "filter también es una transformación perezosa."],
        ["Only the region and amount columns, which groupBy materializes right away.", "groupBy tampoco se ejecuta hasta que se llama a una acción sobre summary."]],
      k: "Evaluación perezosa: transformaciones vs acciones" },

    // ───────────── Fundamentos 4 ─────────────
    { d: 0, t: T4,
      q: "A scheduled job runs the COPY INTO statement shown every hour. A new JSON file arrives only once or twice a day. What happens when the statement runs and no new files have arrived since the last run?",
      es: "Un job programado ejecuta cada hora la sentencia COPY INTO mostrada. Un fichero JSON nuevo llega solo una o dos veces al día. ¿Qué ocurre cuando la sentencia se ejecuta y no han llegado ficheros nuevos desde la última vez?",
      code: "COPY INTO main.bronze.orders\nFROM '/Volumes/main/raw/orders/'\nFILEFORMAT = JSON",
      o: [
        ["No rows are loaded and nothing is duplicated, because COPY INTO skips files it already loaded.", "Correcta. COPY INTO es idempotente: registra los ficheros ya cargados y los omite en ejecuciones posteriores."],
        ["Every file in the folder is loaded again, so the table has to be deduplicated by a later step.", "Solo ocurriría con COPY_OPTIONS ('force' = 'true'), que desactiva la idempotencia."],
        ["The statement fails with an error, because there is nothing new to ingest.", "No falla: simplemente carga cero ficheros."],
        ["Only the newest file in the folder is reloaded again, based on its file modification time.", "COPY INTO no usa la fecha de modificación para decidir; usa el registro de ficheros ya cargados."]],
      k: "COPY INTO es idempotente" },
    { d: 0, t: T4,
      q: "A data engineer needs to explore a folder of CSV files that have a header row, directly from SQL, and wants the schema inferred without creating a table first. Which query does this?",
      es: "Un ingeniero necesita explorar desde SQL una carpeta de ficheros CSV con fila de cabecera y quiere que el esquema se infiera sin crear antes una tabla. ¿Qué consulta lo hace?",
      o: [
        ["SELECT * FROM read_files('/Volumes/main/raw/people/', format => 'csv')", "Correcta. read_files lee ficheros directamente, infiere el esquema y, para CSV sin esquema explícito, asume que hay cabecera."],
        ["SELECT * FROM csv('/Volumes/main/raw/people/', header => true) WITH SCHEMA INFERENCE", "No existe esa sintaxis en Databricks SQL."],
        ["SELECT * FROM COPY INTO '/Volumes/main/raw/people/' FILEFORMAT = CSV FORMAT_OPTIONS ('header' = 'true')", "COPY INTO es una sentencia de carga hacia una tabla existente, no se usa dentro de un SELECT."],
        ["SELECT * FROM cloudFiles('/Volumes/main/raw/people/', 'csv')", "cloudFiles es el nombre del origen de streaming de Auto Loader en Python, no una función SQL."]],
      k: "read_files para consultar ficheros" },
    { d: 0, t: T4,
      q: "A pipeline ingests JSON files with Auto Loader and a defined schema location. A source system starts sending a new field, and the engineer wants the stream to keep running without failing while still keeping the new data for later analysis. Which schema evolution mode fits?",
      es: "Un pipeline ingiere ficheros JSON con Auto Loader y una ubicación de esquema definida. Un sistema origen empieza a enviar un campo nuevo y el ingeniero quiere que el stream siga funcionando sin fallar y conservando los datos nuevos para analizarlos más tarde. ¿Qué modo de evolución de esquema encaja?",
      o: [
        ["rescue: the schema stays the same and the new field is saved in _rescued_data.", "Correcta. En modo rescue el esquema no evoluciona, el stream no falla y los datos que no encajan se guardan en _rescued_data."],
        ["addNewColumns: the schema is updated and the stream continues without any interruption.", "addNewColumns añade la columna pero el stream falla una vez con UnknownFieldException y hay que reiniciarlo."],
        ["failOnNewColumns: the stream keeps running and logs a warning for the new field.", "failOnNewColumns hace justo lo contrario: el stream falla hasta que se actualiza el esquema."],
        ["none: the new field is stored in _rescued_data without any further configuration.", "En none los campos nuevos se ignoran; solo se rescatan si se configura explícitamente rescuedDataColumn."]],
      k: "Auto Loader: modo rescue" },
    { d: 0, t: T4,
      q: "A team receives millions of small files per day in cloud storage and the source schema changes often. They need incremental ingestion into a Delta table with minimal maintenance. Which option is the best fit?",
      es: "Un equipo recibe millones de ficheros pequeños al día en almacenamiento cloud y el esquema de origen cambia a menudo. Necesitan ingesta incremental hacia una tabla Delta con el mínimo mantenimiento. ¿Qué opción encaja mejor?",
      o: [
        ["Auto Loader, which scales to millions of files and handles schema inference and evolution.", "Correcta. Auto Loader está pensado para volúmenes muy grandes (millones de ficheros) y para esquemas cambiantes."],
        ["A scheduled COPY INTO job, which is the option recommended for millions of new files per day.", "Auto Loader está pensado para volúmenes mucho mayores y escala a millones de ficheros; COPY INTO encaja con volúmenes más moderados."],
        ["A scheduled batch query with spark.read over the folder, overwriting the whole table each time.", "Releería todo en cada ejecución: no es incremental y es costoso."],
        ["A SELECT over the folder with the json.`path` syntax, saved as a view for the downstream users.", "Es una lectura directa sin seguimiento de ficheros nuevos ni evolución de esquema."]],
      k: "COPY INTO vs Auto Loader" },
    { d: 0, t: T4,
      q: "An engineer reads CSV files with Auto Loader using only the cloudFiles.format and cloudFiles.schemaLocation options. Quantities and prices are numeric in the files, yet every column in the DataFrame is a STRING. What should the engineer do to get real data types?",
      es: "Un ingeniero lee ficheros CSV con Auto Loader usando solo las opciones cloudFiles.format y cloudFiles.schemaLocation. Las cantidades y los precios son numéricos en los ficheros, pero todas las columnas del DataFrame son STRING. ¿Qué debe hacer para obtener tipos reales?",
      o: [
        ["Set cloudFiles.inferColumnTypes to true, or give the types in cloudFiles.schemaHints.", "Correcta. Para JSON, CSV y XML Auto Loader infiere todo como STRING salvo que se active inferColumnTypes o se den tipos con schemaHints."],
        ["Nothing: Auto Loader infers numeric types for CSV by default, so the data must be wrong.", "Por defecto CSV, JSON y XML se infieren como STRING (a diferencia de Parquet o Avro)."],
        ["Delete the checkpoint folder, so that Auto Loader samples the files again from scratch.", "La inferencia seguiría dando STRING y se perdería el estado del stream."],
        ["Set cloudFiles.schemaEvolutionMode to rescue, which forces numeric types on the columns.", "El modo de evolución decide qué pasa con columnas nuevas; no cambia la inferencia de tipos."]],
      k: "Auto Loader: inferColumnTypes" }
  ],
  extras: [
    // ═════════════════ TOPIC 1 ═════════════════
    { kind: "new", d: 0,
      topic: {
        t: T1,
        s: "lakehouse compute types all-purpose job compute SQL warehouse serverless",
        b: [
          "Lakehouse = lo mejor de un data warehouse y un data lake en una sola plataforma. El warehouse da SQL y BI rápidos con datos estructurados pero es caro y pobre para ML y datos no estructurados; el lake es barato y flexible (ficheros en almacenamiento de objetos) pero sin transacciones ni gobierno. El lakehouse pone sobre el almacenamiento de objetos tablas Delta (ACID) y Unity Catalog (gobierno y permisos): un solo sistema para ETL, SQL/BI, streaming y ML. En el Professional esto es la base de la arquitectura medallion (bronze, silver, gold).",
          "Unity Catalog organiza los objetos en tres niveles: `catalog.schema.table` (también vistas, funciones y volúmenes). En Databricks Free Edition el catálogo por defecto es `workspace` y el esquema `default`, así que una tabla se nombra `workspace.default.mi_tabla`. Para ficheros no tabulares se usan volúmenes: `/Volumes/<catalog>/<schema>/<volume>/...`.",
          "Control plane vs compute plane. El control plane lo gestiona Databricks en su cuenta: interfaz web, notebooks, planificador de jobs, metadatos y Unity Catalog. El compute plane es donde se ejecuta Spark y se procesan los datos. En cómputo clásico el compute plane está en TU cuenta cloud (tú ves las VMs); en serverless está en la cuenta de Databricks y lo gestiona Databricks. Los datos viven siempre en el almacenamiento de objetos, no en el cluster: apagar un cluster no borra datos.",
          "All-purpose compute: cluster interactivo que creas y compartes para desarrollo y análisis ad hoc en notebooks. Se puede reiniciar y reutilizar, tiene auto-terminación por inactividad y su precio por DBU es mayor que el de jobs. Es el cómputo para desarrollar, no para producción.",
          "Job compute: cluster efímero que Lakeflow Jobs crea para una ejecución y destruye al terminar. Aislado de otras cargas, más barato por DBU que all-purpose y reproducible. Es lo que se usa para ETL programado en producción. Regla de oro: desarrollas en all-purpose o serverless, produces en job compute o serverless jobs.",
          "SQL warehouse: motor optimizado para SQL, BI, dashboards y alertas (usa Photon). Puede ser serverless (arranca en segundos, Databricks lo gestiona), pro o clásico. Solo ejecuta SQL: un notebook conectado a un SQL warehouse no ejecuta celdas Python. Es el cómputo para analistas y para herramientas BI externas.",
          "Serverless compute: no configuras ni gestionas nada, arranca en segundos y escala solo. Existe serverless para notebooks, para jobs, para pipelines y para SQL warehouses. Databricks Free Edition solo ofrece serverless, así que no hay clusters clásicos y no están disponibles `sparkContext` ni los RDD, y `.cache()` y `CACHE TABLE` tienen soporte limitado. Elige serverless cuando quieras cero administración y arranque rápido; elige cómputo clásico cuando necesites control (tipo de instancia, librerías de cluster, init scripts).",
          "Notebooks y magic commands: cada celda puede cambiar de lenguaje con `%sql`, `%python`, `%scala`, `%r` o `%md` (texto). `%run ./otro` ejecuta otro notebook en el mismo contexto: sus funciones y variables quedan disponibles en el actual (útil para configuración y utilidades). `%pip install paquete` instala librerías solo para ese notebook (notebook-scoped); no reinicia automáticamente el proceso de Python (las variables se conservan), y para usar una librería ya cargada o actualizada hace falta `dbutils.library.restartPython()`, que sí pierde el estado de Python. Por eso las instalaciones se ponen al inicio del notebook. `%sh` ejecuta comandos de shell.",
          "`dbutils` son utilidades de Databricks en notebooks: `dbutils.fs.ls('/Volumes/...')` lista ficheros, `dbutils.widgets` crea parámetros, `dbutils.secrets.get(scope, key)` lee secretos sin mostrarlos, y `dbutils.notebook.run('./hijo', 60)` ejecuta otro notebook como una ejecución independiente y devuelve un string (el que el hijo pasa a `dbutils.notebook.exit`). Diferencia clave con `%run`: `notebook.run` NO comparte variables ni funciones. `display(df)` muestra un DataFrame como tabla o gráfico.",
          "Git folders (antes Repos): clonas un repositorio remoto (GitHub, GitLab, Azure DevOps...) dentro del workspace y desde la interfaz haces pull, commit, push y cambias de rama. Permite versionar notebooks y código y trabajar con ramas y pull requests; es la base de CI/CD (en el Professional se combina con Declarative Automation Bundles). Un push a tu rama no cambia main hasta que se fusiona.",
          "Databricks Connect: librería para escribir y depurar código Spark (Python, Scala) en tu IDE local (VS Code, PyCharm) y ejecutarlo contra cómputo remoto del workspace, con tus breakpoints locales. No es un tipo de cluster: es la forma de conectar el IDE con el cómputo de Databricks."
        ],
        c: `-- Celdas de un notebook (cada una con su magic command)
%sql
SELECT current_catalog(), current_schema();

%python
rows = spark.table("workspace.default.mi_tabla").count()

%pip install faker

%run ./utilidades

# dbutils
dbutils.fs.ls("/Volumes/workspace/default/mi_volumen")
resultado = dbutils.notebook.run("./hijo", 60)   # ejecución aparte, devuelve string`,
        x: [
          "Producir con all-purpose: es más caro por DBU y compartido. Para jobs programados, job compute o serverless jobs.",
          "Confundir `%run` con `dbutils.notebook.run`: solo `%run` comparte funciones y variables con el notebook llamador.",
          "Llamar a `dbutils.library.restartPython()` a mitad de un notebook: se pierde el estado de Python, es decir, las variables y funciones ya definidas. Las instalaciones de librerías van al principio.",
          "Creer que un SQL warehouse ejecuta Python, o que los datos viven en el cluster: el warehouse solo ejecuta SQL y los datos están en el almacenamiento de objetos.",
          "En serverless (y en Free Edition) usar `sparkContext` o RDD: no están disponibles; la caché tiene soporte limitado (`CACHE TABLE` no)."
        ],
        l: [["Tipos de cómputo", "compute/"], ["Serverless compute", "compute/serverless/"], ["Notebooks y magic commands", "notebooks/notebooks-code.html"], ["Git folders", "repos/"]]
      },
      practice: {
        q: ["Job compute vs all-purpose para producción", "dbutils.notebook.run vs %run"],
        g: [
          { k: "compare", t: "Qué cómputo elijo", cols: [
            ["All-purpose", ["Interactivo: desarrollo y ad hoc", "Compartido y reutilizable", "Más caro por DBU"]],
            ["Job compute", ["Efímero: vive lo que dura el job", "ETL programado en producción", "Más barato y aislado"]],
            ["SQL warehouse", ["Solo SQL: BI, dashboards, alertas", "Serverless, pro o clásico", "Para analistas y herramientas BI"]],
            ["Serverless", ["Sin configurar, arranca en segundos", "Notebooks, jobs, pipelines y SQL", "Lo único en Free Edition"]]
          ], note: "Desarrollas en all-purpose o serverless; produces en job compute o serverless jobs." },
          { k: "compare", t: "Control plane y compute plane", cols: [
            ["Control plane (Databricks)", ["Interfaz web y notebooks", "Planificador de jobs", "Metadatos y Unity Catalog"]],
            ["Compute plane clásico (tu cuenta cloud)", ["Drivers y executors de Spark", "Procesa los datos", "Tú ves las VMs"]],
            ["Compute plane serverless (cuenta de Databricks)", ["Mismo trabajo, gestionado por Databricks", "Arranque rápido, sin configuración", "Los datos siguen en tu almacenamiento"]]
          ] }
        ],
        r: [
          { q: "Defines `rows = 100`, ejecutas una celda con `dbutils.library.restartPython()` y a continuación una celda con `print(rows)`. ¿Qué ocurre en la última?",
            code: "# celda 1\nrows = 100\n\n# celda 2\ndbutils.library.restartPython()\n\n# celda 3\nprint(rows)",
            o: [["NameError: `restartPython()` reinicia el proceso de Python y la variable se pierde", "Correcta. Por eso se recomienda hacer las instalaciones y el reinicio al inicio del notebook, antes de definir variables."],
              ["Imprime 100: reiniciar el proceso de Python conserva las variables", "Al reiniciar el proceso de Python se pierde el estado, incluidas las variables."],
              ["Imprime 100, porque las variables se guardan en el almacenamiento del workspace", "El estado de Python vive en la memoria del proceso; al reiniciarlo desaparece."],
              ["Falla la celda 2, porque `restartPython()` solo puede ir en la última celda", "Puede ir en cualquier celda; la recomendación es ponerlo al principio, tras las instalaciones."]] },
          { q: "En una Git folder editas un notebook en la rama `feature-x` y pulsas Commit & Push. ¿Qué cambia en la rama `main` del repositorio remoto?",
            o: [["Nada en `main`: solo cambia `feature-x` hasta que se fusione con un pull request", "Correcta. Los commits y pushes afectan a la rama en la que trabajas."],
              ["Se actualiza `main` automáticamente, porque el workspace sincroniza todas las ramas", "El push solo sube la rama activa."],
              ["Se crea un conflicto que obliga a borrar `main`", "No hay conflicto por trabajar en una rama distinta."],
              ["Se sobrescribe `main` con el contenido del notebook", "Un push a una rama no toca otras ramas."]] },
          { q: "Conectas un notebook a un SQL warehouse y en una celda escribes `%python` seguido de `print(1)`. ¿Qué pasa?",
            o: [["No se ejecuta: un SQL warehouse solo ejecuta SQL", "Correcta. Para Python hay que usar serverless o un cluster."],
              ["Imprime 1, porque el warehouse incluye un intérprete de Python", "Los warehouses no ejecutan Python."],
              ["Imprime 1, pero solo si el warehouse es serverless", "Tampoco el serverless ejecuta Python."],
              ["Se convierte automáticamente en una consulta SQL equivalente", "No hay conversión automática de lenguajes."]] }
        ],
        e: {
          code: `# Free Edition (serverless). Celda de Python: no has creado ningún cluster.
x = 41
print(x + 1)
print(spark.sql("SELECT current_catalog() AS c, current_schema() AS s").collect())
display(spark.sql("SHOW TABLES IN workspace.default"))`,
          steps: [
            "Ejecuta la celda: imprime 42 y `workspace` / `default`. Fíjate en que no has creado ningún cluster: Free Edition es solo serverless.",
            "En una celda nueva ejecuta `spark.sparkContext`. Predice antes qué pasará y comprueba que falla: serverless no ofrece `sparkContext`.",
            "En otra celda ejecuta `print(x)` y comprueba que `x` sigue ahí. Después ejecuta `dbutils.library.restartPython()` y repite `print(x)`: predice y comprueba el NameError, porque reiniciar el proceso de Python pierde el estado.",
            "Crea una celda con `%sql` y `SELECT 1 AS uno`. Cada celda puede cambiar de lenguaje con un magic command.",
            "Ejecuta `%sql` con `CREATE VOLUME IF NOT EXISTS workspace.default.lab_vol`; después, en Python, `dbutils.fs.put(\"/Volumes/workspace/default/lab_vol/hola.txt\", \"hola\", True)` y `display(dbutils.fs.ls(\"/Volumes/workspace/default/lab_vol\"))`. Verás `hola.txt`: un volumen guarda ficheros bajo el gobierno de Unity Catalog.",
            "Abre Compute en la barra lateral: observa que solo hay opciones serverless y busca dónde se ve un SQL warehouse."
          ]
        }
      }
    },

    // ═════════════════ TOPIC 2 ═════════════════
    { kind: "new", d: 0,
      topic: {
        t: T2,
        s: "Delta Lake time travel VACUUM OPTIMIZE MERGE INTO transaction log",
        b: [
          "Delta Lake es el formato de tabla por defecto en Databricks: ficheros de datos Parquet más una carpeta `_delta_log` con el registro de transacciones. Da transacciones ACID sobre almacenamiento de objetos, time travel, MERGE/UPDATE/DELETE, enforcement de esquema y streaming sobre la misma tabla.",
          "`_delta_log`: cada commit es un fichero JSON numerado (`00000000000000000000.json`, `...01.json`) que lista qué ficheros de datos se añaden (`add`) o se quitan (`remove`) y cambios de esquema o propiedades. Cada cierto número de commits Databricks agrupa el estado en un checkpoint Parquet para leer más rápido; no lo gestionas tú y la frecuencia puede cambiar sin aviso. El estado actual de la tabla es el resultado de reproducir el log; una versión = un commit.",
          "ACID: atomicidad (un commit existe entero o no existe, así que un job fallido no deja datos a medias), consistencia (se respetan esquema y constraints), aislamiento (los lectores ven una instantánea consistente; los escritores usan concurrencia optimista y, si dos modifican lo mismo, uno falla y reintenta) y durabilidad (el commit está en almacenamiento de objetos).",
          "`DESCRIBE HISTORY tabla` devuelve una fila por versión: `version`, `timestamp`, `userName`, `operation` (WRITE, MERGE, OPTIMIZE, RESTORE...), parámetros y métricas. `DESCRIBE DETAIL tabla` devuelve una sola fila con el estado actual: `location`, `format`, `numFiles`, `sizeInBytes`, `partitionColumns`, `clusteringColumns`, propiedades. Historia = qué se hizo; detalle = cómo es ahora.",
          "Time travel: `SELECT * FROM t VERSION AS OF 3`, `SELECT * FROM t TIMESTAMP AS OF '2026-01-15'` o `t@v3`; en Python `.option('versionAsOf', 3)`. `RESTORE TABLE t TO VERSION AS OF 3` (o `TO TIMESTAMP AS OF`) devuelve la tabla a ese estado, pero lo hace como un commit nuevo (operación RESTORE): la historia posterior no se borra y se puede deshacer el restore.",
          "`VACUUM t` borra de almacenamiento los ficheros de datos que ya no referencia la versión actual y que superan la retención: por defecto 7 días (168 horas, propiedad `delta.deletedFileRetentionDuration`). Consecuencia: pasado ese tiempo no hay time travel ni RESTORE a versiones cuyos ficheros se borraron, aunque `DESCRIBE HISTORY` siga listándolas (el historial del log se conserva 30 días por defecto, `delta.logRetentionDuration`). VACUUM no toca `_delta_log`. `VACUUM t DRY RUN` solo lista lo que borraría. Reducir la retención por debajo de 7 días exige desactivar una comprobación de seguridad y es arriesgado: puede romper lecturas y escrituras largas.",
          "`OPTIMIZE t` compacta muchos ficheros pequeños en menos y más grandes (mejor rendimiento de lectura). No cambia los datos, crea una versión nueva y deja los ficheros viejos hasta que VACUUM los borre (por eso el almacenamiento no baja con OPTIMIZE). `OPTIMIZE t ZORDER BY (col)` además coloca juntos los datos con valores parecidos de `col` para saltarse más ficheros al filtrar. La alternativa moderna es liquid clustering (`CLUSTER BY (col)` al crear la tabla), que sustituye al particionado y a ZORDER y es flexible: se puede cambiar de columnas sin reescribir toda la tabla. Predictive Optimization ejecuta OPTIMIZE y VACUUM solo en tablas gestionadas de Unity Catalog.",
          "`MERGE INTO` hace upsert: `MERGE INTO destino t USING origen s ON t.id = s.id WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *`. Admite `WHEN MATCHED AND s.op = 'D' THEN DELETE` y `WHEN NOT MATCHED BY SOURCE` (filas del destino que ya no están en el origen). Si al actualizar varias filas del origen coinciden con la misma fila del destino, falla: hay que deduplicar el origen antes (por ejemplo `ROW_NUMBER() OVER (PARTITION BY id ORDER BY ts DESC) = 1`). Es idempotente: repetir el mismo MERGE no duplica filas, a diferencia de un `INSERT INTO`.",
          "`INSERT OVERWRITE t SELECT ...` reemplaza los datos pero mantiene la definición de la tabla (el esquema debe coincidir). `CREATE OR REPLACE TABLE t AS SELECT ...` reemplaza datos y definición (esquema, propiedades) de forma atómica y la tabla conserva su historial. `DROP TABLE` + `CREATE TABLE` crea una tabla nueva y pierde el historial. INSERT OVERWRITE y CREATE OR REPLACE TABLE son transaccionales: los lectores ven la versión antigua o la nueva, nunca algo a medias; DROP + CREATE son dos pasos y entre ambos la tabla no existe.",
          "Schema enforcement: por defecto Delta rechaza escrituras que no encajan con el esquema (columna de más, tipo incompatible) con una AnalysisException. Schema evolution: se activa explícitamente, con `.option('mergeSchema', 'true')` en la escritura (añade las columnas nuevas, con NULL en las filas antiguas), con `MERGE WITH SCHEMA EVOLUTION`, o con `ALTER TABLE ... ADD COLUMNS`. Para sustituir el esquema al sobrescribir se usa `.option('overwriteSchema', 'true')`.",
          "Constraints y columnas generadas: `NOT NULL` y `CHECK (price > 0)` se aplican en cada escritura y, si se violan, el commit completo falla. `ALTER TABLE t ADD CONSTRAINT nombre CHECK (...)` falla si ya hay filas que lo incumplen. Una columna generada se calcula sola al escribir: `event_date DATE GENERATED ALWAYS AS (CAST(event_ts AS DATE))`. Las claves `PRIMARY KEY` y `FOREIGN KEY` son solo informativas, no se validan."
        ],
        c: `DESCRIBE HISTORY workspace.default.t;
SELECT * FROM workspace.default.t VERSION AS OF 1;
RESTORE TABLE workspace.default.t TO VERSION AS OF 1;
OPTIMIZE workspace.default.t;
VACUUM workspace.default.t DRY RUN;  -- retención por defecto: 7 días

MERGE INTO workspace.default.t AS t
USING updates AS s ON t.id = s.id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
        x: [
          "Ejecutar VACUUM y esperar poder hacer time travel o RESTORE más allá de la retención (7 días por defecto): los ficheros ya no existen aunque DESCRIBE HISTORY siga mostrando la versión.",
          "Pensar que OPTIMIZE reduce el almacenamiento: crea ficheros nuevos y los viejos siguen hasta que VACUUM los borre.",
          "MERGE con claves duplicadas en el origen: falla; hay que deduplicar el origen antes.",
          "Creer que `INSERT OVERWRITE` cambia el esquema (no lo cambia) o que `RESTORE` borra las versiones posteriores (crea una versión nueva).",
          "Esperar que `PRIMARY KEY` impida duplicados: solo `NOT NULL` y `CHECK` se aplican."
        ],
        l: [["Delta Lake en Databricks", "delta/"], ["Time travel y RESTORE", "delta/history.html"], ["VACUUM", "delta/vacuum.html"], ["MERGE", "delta/merge.html"]]
      },
      practice: {
        q: ["RESTORE y DESCRIBE HISTORY", "MERGE: deduplicar el origen"],
        g: [
          { k: "table", t: "Qué guarda el log de una tabla", cols: ["versión", "operación", "ficheros de datos"],
            rows: [["0", "CREATE TABLE", "(ninguno)"], ["1", "WRITE (INSERT 2 filas)", "+ f1"], ["2", "UPDATE", "- f1, + f2"], ["3", "DELETE", "- f2, + f3"], ["4", "RESTORE a la versión 1", "- f3, + f1"]], hl: [4],
            note: "Cada versión es un commit en `_delta_log`. RESTORE no borra la historia: añade la versión 4. Los ficheros son ilustrativos (sin deletion vectors). Tras `VACUUM`, y pasada la retención, los ficheros de versiones antiguas (f2, f3) desaparecen del almacenamiento." },
          { k: "compare", t: "Reemplazar una tabla: tres formas", cols: [
            ["INSERT OVERWRITE", ["Reemplaza los datos", "Mantiene el esquema y la definición", "Misma tabla, historial intacto"]],
            ["CREATE OR REPLACE TABLE", ["Reemplaza datos y definición", "Atómico y con historial conservado", "Se puede hacer RESTORE"]],
            ["DROP + CREATE TABLE", ["Tabla nueva desde cero", "Pierdes el historial", "No es atómico: hay un hueco entre ambos pasos"]]
          ] }
        ],
        r: [
          { q: "Una tabla Delta se escribió ayer en tres commits (versiones 0, 1 y 2). Hoy ejecutas `VACUUM t` con la configuración por defecto y después `SELECT * FROM t VERSION AS OF 0`. ¿Qué ocurre?",
            o: [["Funciona: VACUUM solo borra ficheros de más de 7 días y los de ayer siguen", "Correcta. La retención por defecto es 7 días, así que no se borra nada reciente."],
              ["Falla: VACUUM borra todos los ficheros que no usa la versión actual, sin esperar a la retención", "Solo borra los que además superan la retención."],
              ["Falla: VACUUM elimina las versiones antiguas del `_delta_log`", "VACUUM no toca el log."],
              ["Funciona, pero devuelve la versión 2", "VERSION AS OF 0 devuelve la versión 0 mientras sus ficheros existan."]] },
          { q: "Ejecutas el `MERGE` siguiente. El origen `s` tiene dos filas con `id = 7` (dos cambios distintos) y la tabla destino tiene una fila con `id = 7`. ¿Qué ocurre?",
            code: "MERGE INTO t\nUSING s ON t.id = s.id\nWHEN MATCHED THEN UPDATE SET *\nWHEN NOT MATCHED THEN INSERT *",
            o: [["Falla: varias filas de `s` coinciden con la misma fila del destino; hay que deduplicar", "Correcta. MERGE exige como máximo una fila de origen por cada fila de destino a actualizar."],
              ["Se aplican las dos actualizaciones en orden, quedando la segunda sobre la primera", "Delta no aplica coincidencias múltiples en cadena: lanza error."],
              ["Se actualiza la primera fila y se inserta una fila nueva con el segundo `id = 7`", "Las filas que coinciden van a MATCHED, no a NOT MATCHED."],
              ["Se ignora en silencio la fila duplicada y se aplica solo una de las dos", "No hay descarte silencioso: es un error."]] },
          { q: "La tabla `t` tiene las columnas (id, name). Haces un append con un DataFrame que además trae la columna `discount`, primero sin opciones y luego con `.option('mergeSchema', 'true')`. ¿Qué ocurre?",
            o: [["Sin opción falla por enforcement; con `mergeSchema` se añade `discount` (NULL en filas antiguas)", "Correcta. La evolución de esquema hay que activarla explícitamente."],
              ["Funcionan los dos: Delta añade siempre las columnas nuevas, con o sin la opción", "Por defecto Delta rechaza columnas que no están en la tabla."],
              ["Fallan los dos: Delta nunca admite columnas nuevas en una tabla ya creada", "Con mergeSchema sí se admiten."],
              ["Sin opción se ignora `discount` en silencio y con `mergeSchema` se crea otra tabla aparte", "No se descarta en silencio ni se crea otra tabla."]] },
          { q: "La tabla `t` está en la versión 5. Ejecutas `RESTORE TABLE t TO VERSION AS OF 1`. ¿Qué muestra después `DESCRIBE HISTORY t`?",
            o: [["Una versión 6 con operación RESTORE; las versiones 2 a 5 siguen ahí", "Correcta. RESTORE es un commit nuevo y no borra las versiones posteriores."],
              ["Que la tabla vuelve a tener solo las versiones 0 y 1, sin las posteriores", "RESTORE no elimina versiones."],
              ["Que la versión 5 se ha convertido en la versión 1 tras renumerarse", "Las versiones no se renumeran."],
              ["Que no hay ninguna versión nueva: RESTORE no se registra en el historial", "Se registra como una operación RESTORE."]] }
        ],
        e: {
          code: `# Free Edition (serverless). Celda de Python.
t = "workspace.default.dl_lab"
spark.sql(f"DROP TABLE IF EXISTS {t}")
spark.sql(f"CREATE TABLE {t} (id INT, name STRING, price DOUBLE)")
spark.sql(f"INSERT INTO {t} VALUES (1, 'a', 10.0), (2, 'b', 20.0)")
spark.sql(f"UPDATE {t} SET price = 99 WHERE id = 1")
spark.sql(f"DELETE FROM {t} WHERE id = 2")
display(spark.sql(f"DESCRIBE HISTORY {t}"))
display(spark.sql(f"SELECT * FROM {t} VERSION AS OF 1"))`,
          steps: [
            "Antes de ejecutar, predice cuántas versiones mostrará `DESCRIBE HISTORY` (normalmente una por cada sentencia que cambia la tabla: crear, insertar, actualizar, borrar). Ejecuta y comprueba las operaciones de cada fila.",
            "Ejecuta `spark.sql('RESTORE TABLE workspace.default.dl_lab TO VERSION AS OF 1')` y mira otra vez `DESCRIBE HISTORY`: aparece una versión nueva con operación RESTORE y la tabla vuelve a tener las 2 filas originales.",
            "Ejecuta `DESCRIBE DETAIL workspace.default.dl_lab` y busca `numFiles`, `location` y `format` (delta). Compara con lo que muestra `DESCRIBE HISTORY`.",
            "Ejecuta `VACUUM workspace.default.dl_lab DRY RUN` (no borra nada, lista candidatos) y después `VACUUM workspace.default.dl_lab RETAIN 0 HOURS`. Predice y comprueba el error de la comprobación de seguridad de retención.",
            "Prueba un constraint: `ALTER TABLE workspace.default.dl_lab ADD CONSTRAINT price_pos CHECK (price > 0)` y después `INSERT INTO workspace.default.dl_lab VALUES (3, 'c', -5.0)`. Predice y comprueba que falla.",
            "Haz un append con una columna de más: `spark.createDataFrame([(4, 'd', 5.0, 0.1)], 'id INT, name STRING, price DOUBLE, discount DOUBLE').write.mode('append').saveAsTable(t)` falla; repítelo con `.option('mergeSchema', 'true')` y comprueba que las filas antiguas tienen `discount` NULL."
          ]
        }
      }
    },

    // ═════════════════ TOPIC 3 ═════════════════
    { kind: "new", d: 0,
      topic: {
        t: T3,
        s: "Spark SQL CREATE TABLE AS SELECT views joins window functions explode from_json",
        b: [
          "CTAS: `CREATE TABLE t AS SELECT ...` crea la tabla con el esquema de la consulta y escribe los datos en el mismo paso, así que no declaras columnas ni tipos. Sin `LOCATION` es una tabla gestionada de Unity Catalog (Delta por defecto): al hacer `DROP TABLE`, Databricks elimina también los datos (tras el periodo de recuperación de 7 días, en el que sirve `UNDROP`); en una tabla externa (con `LOCATION`) solo se borran los metadatos. Si la tabla ya existe, `CREATE TABLE` falla: usa `CREATE OR REPLACE TABLE` o `CREATE TABLE IF NOT EXISTS`.",
          "Vistas: `CREATE VIEW v AS SELECT ...` guarda solo la consulta (no los datos), se recalcula en cada lectura y persiste en el esquema con sus permisos. `CREATE TEMP VIEW` (o `df.createOrReplaceTempView('v')`) existe solo en la sesión actual y desaparece al terminar. `CREATE GLOBAL TEMP VIEW` se crea en el esquema `global_temp` y se lee como `global_temp.v` desde otras sesiones del mismo cómputo, hasta que éste se apaga. No está soportada en serverless: allí usa vistas temporales de sesión o tablas. Una tabla guarda datos; una vista guarda una consulta.",
          "Joins: `INNER` (por defecto, solo coincidencias), `LEFT`/`RIGHT`/`FULL OUTER` (conservan un lado o ambos, con NULL donde no hay pareja), `CROSS` (producto cartesiano), `LEFT SEMI JOIN` (filas de la izquierda que SÍ tienen pareja, solo con columnas de la izquierda y sin duplicarlas) y `LEFT ANTI JOIN` (filas de la izquierda que NO tienen pareja). Una clave NULL nunca coincide con otra clave NULL en un join por igualdad. `USING (col)` muestra la columna de unión una sola vez.",
          "Agregaciones: `GROUP BY` agrupa y las columnas del SELECT que no son agregadas deben estar en el GROUP BY. `count(*)` cuenta filas; `count(col)` ignora los NULL; `count(DISTINCT col)` cuenta valores distintos. `WHERE` filtra filas ANTES de agrupar y `HAVING` filtra grupos DESPUÉS de agregar (`HAVING sum(amount) > 100`).",
          "Funciones de ventana: calculan sobre un conjunto de filas relacionadas SIN colapsarlas. `ROW_NUMBER() OVER (PARTITION BY k ORDER BY ts DESC)`, `RANK`, `DENSE_RANK`, `LAG`/`LEAD` (fila anterior o siguiente) y agregados acumulados (`SUM(x) OVER (PARTITION BY k ORDER BY ts)`). Patrón de deduplicación: numera con ROW_NUMBER y quédate con `rn = 1` (en Databricks SQL también con `QUALIFY ROW_NUMBER() OVER (...) = 1`).",
          "PIVOT convierte valores de una columna en columnas: `SELECT * FROM (SELECT region, month, amount FROM sales) PIVOT (SUM(amount) FOR month IN ('Jan', 'Feb'))`. Hay que listar los valores explícitamente. En DataFrame es `df.groupBy('region').pivot('month').agg(F.sum('amount'))`.",
          "JSON en una columna STRING: el operador `:` extrae por ruta, `payload:user.id` o `payload:items[0].sku`, y devuelve STRING, que se convierte con `::int`, `::double`, etc. (`payload:user.id::int`). `from_json(payload, 'id INT, name STRING')` convierte el JSON en un STRUCT que se lee con `.`. `schema_of_json('{\"id\": 1, \"name\": \"a\"}')` devuelve el esquema en formato DDL a partir de un ejemplo, útil para pasarlo a `from_json`. Con un STRUCT se expande con `col.*`.",
          "Arrays: `explode(arr)` genera una fila por elemento (descarta los arrays NULL o vacíos; `explode_outer` los conserva con NULL), `posexplode` añade la posición, `size(arr)` y `array_contains(arr, x)` consultan, `arr[0]` accede por índice. `collect_list` y `collect_set` agregan filas en un array (`collect_set` sin duplicados). Funciones de orden superior con lambdas `x -> expr`: `transform(arr, x -> x * 2)` (mapea), `filter(arr, x -> x > 1)` (filtra elementos) y `exists(arr, x -> x > 1)` (true si algún elemento cumple).",
          "API de DataFrame equivalente: `spark.table('t')`, `.select()`, `.filter()` o `.where()`, `.withColumn()`, `.groupBy().agg()`, `.join(otro, 'id', 'left_anti')`, `.orderBy()`, y `.write.mode('overwrite').saveAsTable('t')`. `spark.sql('...')` devuelve un DataFrame. SQL y DataFrame pasan por el mismo optimizador, así que rinden igual: se elige por claridad.",
          "UDF de SQL: `CREATE FUNCTION f(x INT) RETURNS INT RETURN x * 2` crea una función SQL reutilizable (en Unity Catalog se guarda como `catalog.schema.f`). Es lógica SQL pura que el optimizador entiende, por lo que suele ser más rápida que una UDF de Python. Se prefieren las funciones nativas siempre que existan.",
          "Evaluación perezosa: las transformaciones (`select`, `filter`, `join`, `groupBy`, `withColumn`) solo construyen un plan lógico; no leen datos. Las acciones (`count`, `collect`, `show`, `display`, `take`, escribir una tabla) disparan la ejecución. Cada acción vuelve a ejecutar el plan desde el principio, y como el optimizador ve el plan completo, puede reordenar filtros y proyecciones."
        ],
        c: `CREATE OR REPLACE TABLE workspace.default.recent AS
SELECT * FROM workspace.default.orders WHERE order_date >= current_date() - INTERVAL 30 DAYS;

SELECT payload:user.id::int AS user_id,
       explode(from_json(payload:items, 'ARRAY<STRUCT<sku: STRING, qty: INT>>')) AS item
FROM events;

SELECT c.* FROM customers c LEFT ANTI JOIN orders o ON c.id = o.customer_id;`,
        x: [
          "`count(col)` ignora los NULL y `count(*)` no: dan resultados distintos con NULL.",
          "`LEFT SEMI JOIN` solo devuelve columnas de la izquierda y no duplica filas; `LEFT ANTI JOIN` devuelve las que NO tienen pareja.",
          "El operador `:` devuelve STRING: sin `::tipo` no hay número, y `payload.user.id` (punto) es para STRUCT, no para JSON en texto.",
          "`WHERE` no puede filtrar por un agregado: eso es `HAVING`. Y una vista temporal no se ve desde otra sesión.",
          "`explode` descarta los arrays vacíos o NULL; `CREATE TABLE ... AS SELECT` falla si la tabla ya existe. Una transformación sola no ejecuta nada."
        ],
        l: [["CREATE TABLE AS SELECT", "sql/language-manual/sql-ref-syntax-ddl-create-table-using.html"], ["Joins en SQL", "sql/language-manual/sql-ref-syntax-qry-select-join.html"], ["Operador : (JSON)", "sql/language-manual/functions/colonsign.html"], ["Funciones de orden superior", "semi-structured/higher-order-functions.html"]]
      },
      practice: {
        q: ["LEFT ANTI JOIN", "Evaluación perezosa: transformaciones vs acciones"],
        g: [
          { k: "table", t: "Joins entre customers (1, 2, 3) y orders (1, 3, 3)", cols: ["tipo de join", "filas que salen", "columnas"],
            rows: [["INNER JOIN", "1, 3, 3", "de ambas tablas"], ["LEFT JOIN", "1, 2 (con NULL), 3, 3", "de ambas tablas"], ["LEFT SEMI JOIN", "1, 3", "solo customers"], ["LEFT ANTI JOIN", "2", "solo customers"]], hl: [2, 3],
            note: "Cliente 3 tiene dos pedidos: INNER y LEFT lo repiten, SEMI no. ANTI es lo opuesto a SEMI." },
          { k: "flow", t: "Evaluación perezosa", n: [["spark.table('sales')", "transformación: plan"], [".filter(...)", "transformación: plan"], [".groupBy().agg(...)", "transformación: plan"], [".count() o display()", "ACCIÓN: ejecuta el plan"]], note: "Nada se lee hasta la acción final. Cada acción nueva vuelve a ejecutar el plan." }
        ],
        r: [
          { q: "La tabla `t` tiene 4 filas y la columna `email` es NULL en una de ellas. ¿Qué devuelve `SELECT count(*), count(email) FROM t`?",
            o: [["4 y 3", "Correcta. `count(*)` cuenta filas y `count(email)` ignora los NULL."],
              ["4 y 4", "`count(col)` no cuenta los NULL."],
              ["3 y 3", "`count(*)` cuenta todas las filas, incluso con NULL."],
              ["3 y 4", "Es justo al revés."]] },
          { q: "customers tiene los ids 1, 2 y 3; orders solo tiene pedidos de los clientes 1 y 3. ¿Qué devuelve `SELECT * FROM customers c LEFT ANTI JOIN orders o ON c.id = o.customer_id`?",
            o: [["Solo la fila del cliente 2, con únicamente las columnas de customers", "Correcta. ANTI deja las filas de la izquierda sin pareja y nunca trae columnas de la derecha."],
              ["Las filas de los clientes 1 y 3", "Eso sería un SEMI join."],
              ["Las tres filas, con NULL en las columnas de orders para el cliente 2", "Eso sería un LEFT JOIN normal."],
              ["Ninguna fila, porque hay pedidos para algunos clientes", "ANTI devuelve los que no tienen pedidos."]] },
          { q: "La columna `raw` es un STRING con `{\"qty\": 3, \"price\": 9.5}`. ¿Qué devuelve `SELECT typeof(raw:qty), typeof(raw:qty::int)`?",
            o: [["string e int", "Correcta. El operador `:` devuelve STRING y `::int` lo convierte."],
              ["int e int", "Sin cast el resultado de `:` es STRING."],
              ["double e int", "El operador `:` no infiere tipos numéricos."],
              ["string y string", "`::int` convierte el tipo."]] },
          { q: "Una vista temporal `v` se crea con `CREATE TEMP VIEW v AS SELECT 1 AS n` en el notebook A. Abres el notebook B (otra sesión) y ejecutas `SELECT * FROM v`. ¿Qué ocurre?",
            o: [["Falla: la vista temporal solo existe en la sesión que la creó", "Correcta. Una vista global temporal (`global_temp.v`) sí se vería desde otras sesiones del mismo cómputo clásico, pero serverless no la soporta."],
              ["Devuelve 1, porque las vistas temporales se comparten en el workspace", "Son locales a la sesión."],
              ["Devuelve 1, solo si ambos notebooks usan el mismo catálogo", "El catálogo no cambia el alcance de una vista temporal."],
              ["Crea la vista de nuevo automáticamente", "Spark no crea vistas al consultarlas."]] }
        ],
        e: {
          code: `# Free Edition (serverless). Celda de Python.
spark.sql("""CREATE OR REPLACE TABLE workspace.default.ev AS
SELECT 1 AS id, '{"user": {"id": 42}, "tags": ["a", "b", "c"]}' AS payload
UNION ALL SELECT 2, '{"user": {"id": 7}, "tags": []}'""")
spark.sql("CREATE OR REPLACE TEMP VIEW tv AS SELECT * FROM workspace.default.ev")
display(spark.sql("""SELECT id,
  payload:user.id AS uid_txt, payload:user.id::int AS uid,
  from_json(payload:tags, 'ARRAY<STRING>') AS tags
FROM tv"""))`,
          steps: [
            "Ejecuta la celda y fíjate en `uid_txt` (STRING) frente a `uid` (INT). Después ejecuta `SELECT typeof(payload:user.id) FROM tv` y comprueba que es `string`.",
            "Con `explode(from_json(payload:tags, 'ARRAY<STRING>'))` en el SELECT, predice cuántas filas salen: 3, porque el array de la fila 2 está vacío y `explode` lo descarta. Cámbialo por `explode_outer` y comprueba que vuelve a salir la fila 2.",
            "Prueba higher-order functions: `SELECT transform(array(1,2,3), x -> x * 2), filter(array(1,2,3), x -> x > 1), exists(array(1,2,3), x -> x > 2)`.",
            "Haz `CREATE OR REPLACE TABLE workspace.default.ev2 AS SELECT * FROM workspace.default.ev` dos veces y después cambia a `CREATE TABLE workspace.default.ev2 AS SELECT * FROM workspace.default.ev`. Predice y comprueba que falla porque la tabla ya existe.",
            "Calcula la deduplicación con una ventana: `SELECT * FROM workspace.default.ev QUALIFY ROW_NUMBER() OVER (ORDER BY id DESC) = 1` y comprueba que queda una sola fila.",
            "En Python, `df = spark.table('workspace.default.ev').filter('id > 0')` no lanza ningún trabajo; ejecuta `df.count()` y verás que solo ahora se lee la tabla."
          ]
        }
      }
    },

    // ═════════════════ TOPIC 4 ═════════════════
    { kind: "new", d: 0,
      topic: {
        t: T4,
        s: "COPY INTO Auto Loader cloudFiles read_files volumes ingest files",
        b: [
          "Consultar ficheros directamente: en SQL puedes leer un fichero o carpeta sin crear tabla poniendo el formato y la ruta entre acentos graves (backticks) tras `SELECT * FROM`, por ejemplo `SELECT * FROM json.` seguido de la ruta /Volumes/main/raw/orders/ entre backticks (formatos `json`, `csv`, `parquet`, `text`, `binaryFile`...). Es rápido para explorar pero con opciones por defecto (por ejemplo, un CSV se lee sin cabecera, con columnas `_c0`, `_c1`...). Para controlar opciones se usa `read_files`.",
          "`read_files('ruta', format => 'csv', header => true)` es una función de tabla de SQL que lee ficheros, infiere el esquema y acepta opciones con nombre (`schema => 'id INT, ts TIMESTAMP'`, `schemaHints`). Si no indicas `format` lo detecta. Añade por defecto una columna `_rescued_data` para lo que no encaja. Es una lectura por lotes que relee todo en cada ejecución, salvo que se use dentro de una streaming table con `STREAM read_files(...)`, que usa Auto Loader por debajo. Requiere `READ VOLUME` en el volumen o `READ FILES` en la ubicación externa.",
          "Volúmenes de Unity Catalog: objetos para guardar ficheros (CSV, JSON, imágenes, ficheros de checkpoint...) con gobierno. Se accede con rutas `/Volumes/<catalog>/<schema>/<volume>/<ruta>`; se crean con `CREATE VOLUME catalog.schema.vol`. Pueden ser gestionados o externos y se controlan con los privilegios `READ VOLUME` y `WRITE VOLUME`. Son el sitio habitual de aterrizaje (landing) de ficheros crudos.",
          "`COPY INTO` carga ficheros en una tabla Delta que ya existe: `COPY INTO main.bronze.orders FROM '/Volumes/main/raw/orders/' FILEFORMAT = JSON FORMAT_OPTIONS ('multiLine' = 'true') COPY_OPTIONS ('mergeSchema' = 'true')`. Es idempotente: recuerda qué ficheros ya cargó y los omite en las ejecuciones siguientes, así que reejecutarlo no duplica datos. `COPY_OPTIONS ('force' = 'true')` desactiva esa idempotencia y recarga todo. Filtra ficheros con `FILES = (...)` (hasta 1.000) o `PATTERN = '*.json'`. Es una sentencia por lotes: se programa en un job.",
          "Auto Loader es el origen de streaming `cloudFiles`: `spark.readStream.format('cloudFiles').option('cloudFiles.format', 'json').option('cloudFiles.schemaLocation', ruta).load(carpeta)`. Procesa de forma incremental solo los ficheros nuevos y guarda su progreso en el `checkpointLocation` (exactamente una vez). Para ejecutarlo como un lote incremental se usa `.trigger(availableNow=True)`: procesa todo lo pendiente y se detiene. Escala a millones de ficheros y es la opción recomendada para ingesta continua o muy grande.",
          "Inferencia de esquema en Auto Loader: `cloudFiles.schemaLocation` es obligatorio para inferir y evolucionar; ahí se guarda el esquema inferido. En JSON, CSV y XML todas las columnas se infieren como STRING salvo que actives `cloudFiles.inferColumnTypes = true` o des tipos con `cloudFiles.schemaHints` (`'id INT, price DOUBLE'`). En Parquet y Avro los tipos vienen del propio fichero.",
          "Columna `_rescued_data`: Auto Loader la añade al inferir el esquema y guarda en ella, como un JSON con la ruta del fichero origen, los datos que no encajan: columnas que no están en el esquema, tipos incompatibles y diferencias de mayúsculas. Así no se pierde información. Con un esquema explícito hay que pedirla con la opción `rescuedDataColumn`.",
          "Modos de evolución de esquema (`cloudFiles.schemaEvolutionMode`): `addNewColumns` (por defecto cuando no das esquema): al llegar una columna nueva el stream FALLA una vez con `UnknownFieldException`, actualiza el esquema y al reiniciar sigue con la columna nueva (por eso se ejecuta en un job con reintentos); `rescue`: el esquema nunca cambia, el stream no falla y lo nuevo va a `_rescued_data`; `failOnNewColumns`: falla hasta que cambias el esquema a mano; `none` (por defecto si das esquema): ignora lo nuevo. Con un esquema explícito `addNewColumns` no está permitido, salvo que pases los tipos como `schemaHints`.",
          "Formatos soportados por la ingesta de ficheros: CSV, JSON, XML, Parquet, Avro, ORC, texto y binario (`binaryFile`). Un fichero CSV necesita `header` y delimitador correctos, y un JSON multilínea necesita `multiLine`.",
          "COPY INTO o Auto Loader: COPY INTO encaja con volúmenes moderados (miles de ficheros), con flujos centrados en SQL y cuando quieres recargar un subconjunto de ficheros de forma sencilla. Auto Loader encaja con muchísimos ficheros (millones), esquemas que cambian y la ingesta continua o casi en tiempo real. Para producción nueva Databricks recomienda Auto Loader o streaming tables (`CREATE STREAMING TABLE ... AS SELECT * FROM STREAM read_files(...)`) dentro de Lakeflow Spark Declarative Pipelines. En el Professional esto aparece como Auto Loader en bronze con schema evolution y `_rescued_data`."
        ],
        c: "-- SQL\nSELECT * FROM json.`/Volumes/workspace/default/landing/`;  -- lectura directa\nSELECT * FROM read_files('/Volumes/workspace/default/landing/', format => 'json');\n\nCOPY INTO workspace.default.bronze\nFROM '/Volumes/workspace/default/landing/'\nFILEFORMAT = JSON\nCOPY_OPTIONS ('mergeSchema' = 'true');\n\n# Python: Auto Loader\n(spark.readStream.format('cloudFiles')\n  .option('cloudFiles.format', 'json')\n  .option('cloudFiles.schemaLocation', '/Volumes/workspace/default/meta/schema')\n  .load('/Volumes/workspace/default/landing/')\n  .writeStream\n  .option('checkpointLocation', '/Volumes/workspace/default/meta/chk')\n  .trigger(availableNow=True)\n  .toTable('workspace.default.bronze'))",
        x: [
          "Creer que COPY INTO duplica datos si lo reejecutas: es idempotente; solo `force = true` recarga ficheros ya cargados.",
          "Esperar tipos numéricos en JSON o CSV con Auto Loader sin `cloudFiles.inferColumnTypes` o `schemaHints`: todo sale como STRING.",
          "Confundir los modos: `addNewColumns` hace fallar el stream una vez, `rescue` no falla nunca y `none` ignora columnas nuevas sin rescatarlas.",
          "Olvidar `cloudFiles.schemaLocation` (para inferir) o el `checkpointLocation` (para el progreso) en Auto Loader.",
          "Usar `read_files` o la lectura directa `SELECT * FROM json.` con la ruta entre backticks creyendo que son incrementales: releen los ficheros cada vez."
        ],
        l: [["COPY INTO", "ingestion/cloud-object-storage/copy-into/"], ["Auto Loader", "ingestion/cloud-object-storage/auto-loader/"], ["Esquema en Auto Loader", "ingestion/cloud-object-storage/auto-loader/schema.html"], ["Función read_files", "sql/language-manual/functions/read_files.html"]]
      },
      practice: {
        q: ["COPY INTO es idempotente", "Auto Loader: modo rescue"],
        g: [
          { k: "compare", t: "COPY INTO frente a Auto Loader", cols: [
            ["COPY INTO", ["Sentencia SQL por lotes", "Idempotente, miles de ficheros", "Tabla Delta destino ya existente"]],
            ["Auto Loader (cloudFiles)", ["Streaming incremental (o `availableNow`)", "Millones de ficheros, esquemas cambiantes", "Checkpoint y `schemaLocation`"]]
          ], note: "Para producción nueva: Auto Loader o streaming tables con `STREAM read_files`." },
          { k: "table", t: "Modos de evolución de esquema ante una columna nueva", cols: ["modo", "¿falla el stream?", "esquema", "dato nuevo"],
            rows: [["addNewColumns", "una vez, luego sigue", "se actualiza", "columna nueva"], ["rescue", "no", "no cambia", "en `_rescued_data`"], ["failOnNewColumns", "sí, hasta arreglarlo", "no cambia", "no se ingiere"], ["none", "no", "no cambia", "se ignora"]], hl: [1] }
        ],
        r: [
          { q: "Ejecutas dos veces seguidas `COPY INTO main.bronze.t FROM '/Volumes/main/raw/t/' FILEFORMAT = JSON` sin que llegue ningún fichero entre medias. La carpeta tiene 5 ficheros. ¿Cuántas filas nuevas añade la segunda ejecución?",
            o: [["Ninguna: COPY INTO omite los ficheros que ya cargó", "Correcta. Es idempotente y reejecutarlo no duplica datos."],
              ["Las filas de los 5 ficheros otra vez", "Solo con `COPY_OPTIONS ('force' = 'true')`."],
              ["Las filas del último fichero", "No se usa el orden ni la fecha de los ficheros."],
              ["Falla la segunda ejecución por no haber ficheros nuevos", "No falla: carga cero ficheros."]] },
          { q: "Lees JSON con Auto Loader con `schemaLocation` y sin `inferColumnTypes`. El JSON trae `{\"qty\": 3}`. ¿Qué tipo tiene la columna `qty` y por qué?",
            o: [["STRING: JSON, CSV y XML se infieren como texto salvo con `inferColumnTypes`", "Correcta. Parquet y Avro sí traen sus tipos en el fichero."],
              ["BIGINT, porque Auto Loader infiere siempre los tipos numéricos al leer JSON", "Por defecto no infiere tipos en JSON."],
              ["INT, porque el valor 3 cabe en un entero y Auto Loader elige el tipo más pequeño", "La inferencia no depende del tamaño del valor."],
              ["Ninguna: la columna `qty` no se lee y va entera a `_rescued_data`", "Va a `_rescued_data` solo lo que no encaja con el esquema."]] },
          { q: "Un stream de Auto Loader usa `cloudFiles.schemaEvolutionMode = addNewColumns` y llega un fichero con una columna nueva. ¿Qué ocurre?",
            o: [["Falla una vez con UnknownFieldException; al reiniciarlo ya incluye la columna", "Correcta. Por eso se ejecuta como job con reintentos."],
              ["Sigue sin fallar, y la columna nueva aparece de inmediato en el esquema y la tabla", "Eso es `rescue`, que no evoluciona el esquema."],
              ["Falla y se queda parado hasta que cambias el esquema a mano y lo reinicias", "Eso es `failOnNewColumns`."],
              ["Ignora la columna nueva sin avisar y sigue con el esquema anterior", "Eso es `none`."]] },
          { q: "Ejecutas SELECT * FROM csv.<ruta> (ruta /Volumes/main/raw/people/ entre backticks) sobre un CSV con cabecera. ¿Cómo se llaman las columnas?",
            o: [["`_c0`, `_c1`...: la lectura directa no toma la cabecera por defecto", "Correcta. `read_files(..., format => 'csv')` asume cabecera si no das esquema."],
              ["Las de la cabecera, porque Databricks siempre detecta la primera fila como nombres", "La lectura directa no activa `header` por defecto."],
              ["`col1`, `col2`...: Spark las nombra así al leer ficheros sin cabecera", "Los nombres por defecto de CSV son `_c0`, `_c1`..."],
              ["Falla, porque un CSV no se puede leer sin crear antes una tabla sobre él", "Sí se puede, con esta sintaxis."]] }
        ],
        e: {
          code: `# Free Edition (serverless). Celda de Python.
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.lab_ing")
base = "/Volumes/workspace/default/lab_ing"
dbutils.fs.put(f"{base}/landing/a.json", '{"id": 1, "qty": 3}\\n{"id": 2, "qty": 5}', True)
spark.sql("DROP TABLE IF EXISTS workspace.default.bronze_lab")
spark.sql("CREATE TABLE workspace.default.bronze_lab (id BIGINT, qty BIGINT)")
display(spark.sql(f"SELECT * FROM read_files('{base}/landing/', format => 'json')"))
display(spark.sql(f"COPY INTO workspace.default.bronze_lab FROM '{base}/landing/' FILEFORMAT = JSON"))`,
          steps: [
            "Ejecuta la celda: `read_files` muestra las 2 filas (y la columna `_rescued_data` si se infiere) y COPY INTO informa de 2 filas cargadas.",
            "Ejecuta solo la sentencia `COPY INTO` otra vez. Predice y comprueba que carga 0 filas: es idempotente. Después añade `COPY_OPTIONS ('force' = 'true')` y comprueba que duplica filas.",
            "Escribe otro fichero con `dbutils.fs.put(f'{base}/landing/b.json', '{\"id\": 3, \"qty\": 7}', True)` y ejecuta COPY INTO: solo se cargan las filas del fichero nuevo.",
            "Monta Auto Loader: `spark.readStream.format('cloudFiles').option('cloudFiles.format','json').option('cloudFiles.schemaLocation', f'{base}/meta/schema').load(f'{base}/landing/').writeStream.option('checkpointLocation', f'{base}/meta/chk').option('mergeSchema','true').trigger(availableNow=True).toTable('workspace.default.bronze_al')`. Comprueba con `SELECT typeof(qty)` que `qty` es STRING; repite con `.option('cloudFiles.inferColumnTypes','true')` y un schemaLocation, un checkpoint y una tabla destino nuevos (por ejemplo `bronze_al2`) y comprueba que ahora es bigint.",
            "Escribe un fichero con una columna nueva (`{\"id\": 4, \"qty\": 1, \"coupon\": \"X\"}`) y relanza el Auto Loader del paso anterior (`bronze_al`, mismo checkpoint y schemaLocation) con el modo por defecto. Predice y comprueba que falla una vez con UnknownFieldException y que al relanzarlo funciona.",
            "Prueba el modo `rescue` con una carpeta de entrada nueva (`landing2`) y un schemaLocation, un checkpoint y una tabla nuevos: ejecuta primero con solo `a.json` y `.option('cloudFiles.schemaEvolutionMode','rescue')`; después copia ahí el fichero con `coupon` y relanza. No falla y `coupon` aparece dentro de `_rescued_data`."
          ]
        }
      }
    }
  ]
};
