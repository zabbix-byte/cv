import type { BankFile } from "./types";

export const BANK_S1C: BankFile = {
questions: [
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "A pipeline named sales_pipeline is deployed with a bundle. After a logic fix, the team must rebuild only the streaming table bronze_orders from scratch, while every other table gets a normal update. Which command does this?",
  es: "Un pipeline llamado sales_pipeline se despliega con un bundle. Tras corregir la lógica, el equipo debe reconstruir desde cero solo la streaming table bronze_orders, y que el resto de tablas haga una actualización normal. ¿Qué comando lo hace?",
  o: [
    ["databricks bundle run sales_pipeline --full-refresh bronze_orders", "Correcta. `--full-refresh` recibe la lista de tablas a resetear y recomputar; el resto se actualiza de forma normal."],
    ["databricks bundle run sales_pipeline --refresh bronze_orders", "`--refresh` actualiza solo esa tabla de forma incremental, sin resetear su checkpoint ni recomputar el histórico."],
    ["databricks bundle run sales_pipeline --full-refresh-all", "`--full-refresh-all` resetea y recomputa todo el grafo, no solo bronze_orders, y es mucho más caro."],
    ["databricks bundle deploy --force followed by a normal run of sales_pipeline", "`--force` solo ignora comprobaciones como el bloqueo o la rama de git; no resetea ninguna tabla."]],
  k: "bundle run: --full-refresh de tablas concretas" },
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "A bundle project has resources/jobs.yml and resources/pipelines.yml. The databricks.yml below is at the root. After databricks bundle deploy -t dev, neither the jobs nor the pipelines appear in the workspace. What is the fix?",
  es: "Un proyecto de bundle tiene resources/jobs.yml y resources/pipelines.yml. El databricks.yml de abajo está en la raíz. Tras databricks bundle deploy -t dev, ni los jobs ni los pipelines aparecen en el workspace. ¿Cuál es la solución?",
  code: `bundle:
  name: sales_etl

targets:
  dev:
    mode: development
    default: true
    workspace:
      host: https://adb-1234567890.1.azuredatabricks.net`,
  o: [
    ["Add an include list such as resources/*.yml at the top level, so the other files are merged into the bundle.", "Correcta. Solo se carga databricks.yml; los demás ficheros YAML entran en la configuración únicamente si se listan en `include`."],
    ["Add a sync section with the paths resources/jobs.yml and resources/pipelines.yml, so they are uploaded to the workspace.", "`sync` controla qué ficheros de código se suben al workspace, no qué ficheros de configuración se leen."],
    ["Rename the folder resources to .databricks, which the CLI scans for resource definitions.", ".databricks guarda estado local de la CLI; no se leen definiciones de recursos de ahí."],
    ["Move the dev target definition into resources/targets.yml, since targets cannot live in databricks.yml.", "Los targets sí se definen en databricks.yml; el problema es que los demás ficheros nunca se incluyen."]],
  k: "Bundles: include para fusionar ficheros de recursos" },
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "A job with a daily cron schedule is deployed with databricks bundle deploy -t dev, and the dev target uses mode: development. What happens?",
  es: "Un job con un schedule cron diario se despliega con databricks bundle deploy -t dev, y el target dev usa mode: development. ¿Qué ocurre?",
  o: [
    ["The job is deployed with its schedule paused and a [dev <user>] name prefix; it can be unpaused explicitly.", "Correcta. En modo development los schedules y triggers se pausan y los recursos llevan el prefijo [dev usuario]; con `pause_status: UNPAUSED` se reactiva uno."],
    ["The job runs at the scheduled time, but under the identity of the developer who deployed it and with the [dev <user>] prefix.", "El modo development pausa los schedules para que un despliegue de pruebas no dispare ejecuciones automáticas."],
    ["The deployment is rejected during validation, because schedules are only allowed in targets with mode: production.", "Los schedules son válidos en cualquier modo; development solo cambia su estado a pausado."],
    ["The schedule is silently removed from the deployed job, and it must be recreated by hand in the UI.", "No se elimina: el schedule se despliega con estado PAUSED y se puede reactivar desde el bundle."]],
  k: "Bundles: mode development pausa schedules y prefija nombres" },
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "Several engineers deploy the prod target of a bundle from their laptops. The security team requires that every job in prod always runs as one service principal, whoever executes the deployment. Which bundle configuration enforces it?",
  es: "Varios ingenieros despliegan el target prod de un bundle desde sus portátiles. Seguridad exige que todos los jobs de prod se ejecuten siempre como un único service principal, sin importar quién haga el despliegue. ¿Qué configuración del bundle lo garantiza?",
  o: [
    ["Set run_as with service_principal_name in the prod target (or at the top level of the bundle).", "Correcta. `run_as` fija la identidad con la que se ejecutan los workflows y pipelines desplegados, distinta de quien despliega."],
    ["Grant the service principal CAN_MANAGE_RUN in the permissions section of the prod target.", "`permissions` controla quién puede ver, ejecutar o gestionar el recurso, no con qué identidad se ejecuta."],
    ["Authenticate the CLI of every engineer with the service principal's OAuth profile and keep mode: development.", "Es frágil y rompe la separación de funciones: nada en el bundle impide que alguien despliegue con otra identidad."],
    ["Set root_path of the prod workspace to a folder owned by the service principal.", "`root_path` solo decide dónde se suben los ficheros del bundle, no la identidad de ejecución de los jobs."]],
  k: "Bundles: run_as con service principal" },
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "A bundle was deployed to dev with two jobs, ingest and report. An engineer deletes the report job from the YAML and runs databricks bundle deploy -t dev again with the same bundle name, target and workspace. What happens to the report job in the workspace?",
  es: "Un bundle se desplegó en dev con dos jobs, ingest y report. Un ingeniero borra el job report del YAML y vuelve a ejecutar databricks bundle deploy -t dev con el mismo nombre de bundle, target y workspace. ¿Qué pasa con el job report en el workspace?",
  o: [
    ["It is deleted from the workspace, because the bundle removes resources that left the configuration.", "Correcta. El bundle conserva el estado de lo desplegado por ID; lo que sale de la configuración se borra en el siguiente `deploy`."],
    ["It stays in the workspace as an orphan job that the bundle no longer manages, and it must be deleted manually.", "Un bundle no deja huérfanos mientras conserve el estado: sabe que lo creó y lo elimina."],
    ["It stays but is paused, so the team can restore it by adding the YAML again.", "No hay modo de archivado: el job se elimina; para restaurarlo habría que volver a desplegarlo y sería un job nuevo."],
    ["The deployment fails until the job is removed with databricks bundle destroy --target dev.", "`destroy` borra todo el despliegue del target, no un solo job, y el despliegue no falla por esto."]],
  k: "Bundles: deploy elimina recursos quitados de la config" },
{ d: 1, t: "Declarative Automation Bundles (databricks.yml)",
  q: "A bundle project contains a Python package, and a job task must install the wheel built from it as a library. Where does the bundle define how the wheel is built?",
  es: "Un proyecto de bundle contiene un paquete de Python, y una tarea de un job debe instalar como librería el wheel construido a partir de él. ¿Dónde define el bundle cómo se construye el wheel?",
  o: [
    ["In a top-level artifacts mapping with type: whl and a build command, such as uv build --wheel.", "Correcta. `artifacts` declara cómo construir el artefacto; la tarea lo referencia después en `libraries` con un mapeo `whl`."],
    ["In the sync section, with an include pattern for dist/*.whl so that the CLI compiles the package.", "`sync` solo decide qué ficheros se suben al workspace; no ejecuta ningún comando de construcción."],
    ["In the targets.dev.mode setting, which builds all Python packages when it is set to development.", "`mode` cambia el comportamiento del despliegue (prefijos, pausas), no construye paquetes."],
    ["In the include list, which runs the build commands found in each listed YAML file.", "`include` solo fusiona ficheros de configuración YAML; no ejecuta comandos."]],
  k: "Bundles: artifacts para construir un wheel" },
{ d: 1, t: "Dependencias: PyPI, wheels y serverless",
  q: "Two data scientists share one all-purpose cluster. Notebook A needs pandas==1.5.3 and notebook B needs pandas==2.2.2, and each must not affect the other. Which approach fits?",
  es: "Dos científicos de datos comparten un cluster all-purpose. El notebook A necesita pandas==1.5.3 y el notebook B pandas==2.2.2, y ninguno debe afectar al otro. ¿Qué enfoque encaja?",
  o: [
    ["Run %pip install with the version at the top of each notebook, giving each session its own library.", "Correcta. `%pip` instala librerías con ámbito de notebook: solo afectan a la sesión que las instala."],
    ["Install pandas 2.2.2 as a cluster library, and let notebook A downgrade it with a pip command in its first cell.", "Una librería de cluster es común para todos los notebooks; bajarla desde fuera del aislamiento de notebook rompería al B."],
    ["Add an init script that installs each version into a separate virtualenv selected by an environment variable.", "Es sobreingeniería y frágil; los init scripts se ejecutan al arrancar el cluster y no dan aislamiento por notebook."],
    ["Attach each notebook to its own cluster-scoped library set; clusters allow one library version per notebook.", "Las librerías de cluster no se asignan por notebook: se instalan para todo el cluster."]],
  k: "%pip: librerías con ámbito de notebook" },
{ d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
  q: "A scalar pandas UDF scores rows with a 1.5 GB model that it loads from a volume inside the function body. The job is very slow because the model is reloaded for every Arrow batch. Which change fixes it with the least rewrite?",
  es: "Un pandas UDF escalar puntúa filas con un modelo de 1.5 GB que carga desde un volumen dentro del cuerpo de la función. El job es muy lento porque el modelo se recarga en cada batch de Arrow. ¿Qué cambio lo arregla con el menor reescrito?",
  o: [
    ["Use an iterator pandas UDF (Iterator[pd.Series] to Iterator[pd.Series]) and load the model once before the batch loop.", "Correcta. El UDF de iterador permite inicializar estado costoso una vez por tarea y reutilizarlo en todos los batches."],
    ["Replace it with a row-at-a-time @udf that loads the model into a module-level variable on the first call, then keeps using it.", "Pierde la vectorización de Arrow y añade serialización por fila, justo lo que hace lenta a la alternativa."],
    ["Lower spark.sql.execution.arrow.maxRecordsPerBatch so each call processes less data and the model fits in memory.", "Menos filas por batch significa más batches y, con ello, más recargas del modelo."],
    ["Call df.cache() on the input before applying the UDF, so the model is loaded only once per executor.", "Cachear los datos de entrada no afecta a lo que ocurre dentro de la función: el modelo se sigue cargando en cada llamada."]],
  k: "Pandas UDF de iterador: estado costoso una vez" },
{ d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
  q: "A Lakeflow SQL pipeline has a column prices of type ARRAY<DOUBLE>. Each element must be multiplied by 1.21 and the array structure kept, on billions of rows. Which implementation is the most efficient?",
  es: "Un pipeline SQL de Lakeflow tiene una columna prices de tipo ARRAY<DOUBLE>. Cada elemento debe multiplicarse por 1.21 y conservar la estructura de array, sobre miles de millones de filas. ¿Qué implementación es la más eficiente?",
  o: [
    ["Use the built-in higher-order function: transform(prices, p -> p * 1.21).", "Correcta. `transform` aplica una expresión a cada elemento dentro del motor de Spark, sin salir a Python ni reorganizar filas."],
    ["Explode the array, multiply each value and rebuild it with collect_list grouped by the row key.", "Añade un shuffle por la agrupación, es mucho más caro y collect_list no garantiza conservar el orden original."],
    ["Register a Python UDF that returns [p * 1.21 for p in prices] and call it on the column.", "Funciona, pero serializa cada fila entre la JVM y Python; con funciones nativas disponibles es la opción más lenta."],
    ["Use a pandas UDF over the array column, which vectorizes the multiplication with Arrow batches.", "Mejora al UDF fila a fila, pero sigue saliendo de la JVM; una expresión nativa es más rápida y sin transferencias."]],
  k: "Funciones nativas de orden superior antes que UDF" },
{ d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
  q: "A Python function is registered in Unity Catalog as main.utils.mask_phone. The group analysts must call it from SQL warehouses and own no other object in that schema. Which grants follow least privilege?",
  es: "Una función de Python está registrada en Unity Catalog como main.utils.mask_phone. El grupo analysts debe llamarla desde SQL warehouses y no es dueño de ningún otro objeto de ese esquema. ¿Qué privilegios siguen el mínimo privilegio?",
  o: [
    ["USE CATALOG on main, USE SCHEMA on main.utils and EXECUTE on the function.", "Correcta. Para invocar una función de UC hace falta EXECUTE sobre ella más acceso al catálogo y al esquema que la contienen."],
    ["USE CATALOG on main, USE SCHEMA on main.utils and SELECT on the function.", "SELECT aplica a tablas y vistas; para funciones el privilegio es EXECUTE."],
    ["ALL PRIVILEGES on the schema main.utils, which includes EXECUTE on its functions.", "Concede además CREATE y otros privilegios sobre todo el esquema, mucho más de lo necesario."],
    ["CREATE FUNCTION on main.utils plus EXECUTE on the function, so analysts can redefine it if needed.", "CREATE FUNCTION permite crear funciones nuevas en el esquema, algo que no se pide y rompe el mínimo privilegio."]],
  k: "Funciones UC: EXECUTE + USE CATALOG/SCHEMA" },
{ d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
  q: "Two regional notebooks ingest orders from different Kafka topics. Both must feed one streaming table orders_all, and a third region will be added next quarter without a full refresh of orders_all. Which design is correct?",
  es: "Dos notebooks regionales ingieren pedidos de topics de Kafka distintos. Ambos deben alimentar una sola streaming table orders_all, y el trimestre próximo se añadirá una tercera región sin full refresh de orders_all. ¿Qué diseño es correcto?",
  o: [
    ["Create orders_all with dp.create_streaming_table and add one @dp.append_flow(target=\"orders_all\") per region.", "Correcta. Varios append flows pueden escribir en un mismo destino, y añadir otro flow no obliga a un full refresh."],
    ["Define orders_all as one @dp.table that unions the readStream of each topic, and edit the union for the third region.", "Cambiar la consulta para añadir una fuente rompe el checkpoint de esa unión y obliga a un full refresh."],
    ["Create one streaming table per region and a materialized view orders_all that reads all of them with UNION ALL.", "Funciona, pero orders_all dejaría de ser una streaming table incremental y se recalcularía como vista materializada."],
    ["Write both regions into orders_all with two AUTO CDC flows using different sequence_by columns.", "AUTO CDC aplica cambios (upserts y deletes) por clave; no es el mecanismo para unir fuentes de solo inserciones."]],
  k: "append_flow: varias fuentes a un streaming table" },
{ d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
  q: "The Python pipeline code below runs in a Lakeflow pipeline. What type of dataset does it create and how does it behave on each update?",
  es: "El siguiente código Python se ejecuta en un pipeline de Lakeflow. ¿Qué tipo de dataset crea y cómo se comporta en cada actualización?",
  code: `from pyspark import pipelines as dp

@dp.table
def clicks_clean():
    return (spark.read.table("main.raw.clicks")
            .where("user_id IS NOT NULL"))`,
  o: [
    ["A materialized view: the source is read in batch, so the result is kept up to date, incrementally when possible.", "Correcta. Una consulta batch (`spark.read`) sobre `@dp.table` produce una materialized view; con `readStream` sería una streaming table."],
    ["A streaming table: @dp.table always creates streaming tables, which process only the new rows of main.raw.clicks.", "El tipo lo decide la consulta: para una streaming table la fuente debe leerse como stream."],
    ["A temporary view: it exists only during the update and is not published to Unity Catalog.", "Una vista temporal se declara con el decorador de vistas (`@dp.temporary_view`), no con `@dp.table`."],
    ["The pipeline fails, because a batch read under @dp.table is only valid inside a @dp.materialized_view decorator.", "No falla: `@dp.table` acepta una consulta batch y crea una materialized view."]],
  k: "Lectura batch en @dp.table = materialized view" },
{ d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
  q: "A pipeline update processes a batch of 1,000 rows from the table below, where 40 rows have amount <= 0. What is the outcome?",
  es: "Una actualización del pipeline procesa un lote de 1.000 filas de la tabla de abajo, donde 40 filas tienen amount <= 0. ¿Cuál es el resultado?",
  code: `@dp.table
@dp.expect("valid_amount", "amount > 0")
def silver_orders():
    return spark.readStream.table("main.bronze.orders")`,
  o: [
    ["All 1,000 rows are written, and the 40 violations are recorded as metrics in the event log.", "Correcta. `expect` es la acción por defecto: conserva los registros inválidos y solo anota las métricas de cumplimiento."],
    ["960 rows are written and the 40 invalid rows are dropped, with the count logged.", "Descartar registros es el comportamiento de `expect_or_drop`, no de `expect`."],
    ["The update fails and no rows are written, until the 40 rows are fixed upstream.", "Detener la actualización es el comportamiento de `expect_or_fail`."],
    ["960 rows are written to silver_orders and the 40 invalid rows go to an automatic quarantine table.", "Las expectativas no crean tablas de cuarentena automáticas; habría que diseñarlas aparte."]],
  k: "expect: conserva filas inválidas y mide" },
{ d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
  q: "The code below adds an audit write inside a dataset definition. The audit table receives many more rows than the number of pipeline updates. What is the cause and the fix?",
  es: "El siguiente código añade una escritura de auditoría dentro de la definición de un dataset. La tabla de auditoría recibe muchas más filas que el número de actualizaciones del pipeline. ¿Cuál es la causa y la solución?",
  code: `@dp.materialized_view
def daily_totals():
    df = spark.read.table("main.silver.orders")
    df.write.mode("append").saveAsTable("main.audit.orders_snapshot")
    return df.groupBy("order_day").sum("amount")`,
  o: [
    ["The pipeline evaluates its code several times, so the write repeats; dataset functions must have no side effects.", "Correcta. El código se evalúa en planificación y ejecución; una función de dataset solo debe devolver un DataFrame, sin escribir ni llamar acciones."],
    ["Materialized views are recomputed from scratch at each update, so the append runs once per full refresh; add a MERGE.", "Una escritura dentro de la función no es una operación del pipeline: se repite en cada evaluación, y un MERGE ahí seguiría teniendo el mismo problema."],
    ["The saveAsTable call retries on failure with exponential backoff; set retries to 0 in the pipeline settings.", "Los reintentos de pipeline no explican filas extra sin fallos; la causa es la evaluación repetida del código."],
    ["The audit table is not in the pipeline, so Unity Catalog duplicates the write; grant the pipeline owner MODIFY on it.", "Unity Catalog no duplica escrituras; un permiso no cambia el número de veces que se ejecuta el código."]],
  k: "Funciones de dataset sin efectos secundarios" },
{ d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
  q: "A pipeline still uses dp.apply_changes(target=..., source=..., keys=[...], sequence_by=..., stored_as_scd_type=1). What is the recommended action?",
  es: "Un pipeline todavía usa dp.apply_changes(target=..., source=..., keys=[...], sequence_by=..., stored_as_scd_type=1). ¿Cuál es la acción recomendada?",
  o: [
    ["Migrate to dp.create_auto_cdc_flow with the same arguments; apply_changes still works but is no longer recommended.", "Correcta. Las APIs `AUTO CDC` sustituyen a `APPLY CHANGES`: mismo concepto y parámetros, y la antigua sigue funcionando."],
    ["Migrate to dp.create_auto_cdc_from_snapshot_flow, because it is the only AUTO CDC API that supports sequence_by.", "La variante de snapshot compara copias completas y no usa sequence_by; el feed de cambios usa `create_auto_cdc_flow`."],
    ["Change nothing now, but plan for it: apply_changes was removed and pipelines using it will fail at the next release.", "La API antigua sigue disponible; lo que se recomienda es migrar a las nuevas, no que haya sido eliminada."],
    ["Rewrite it as a streaming table with a foreachBatch MERGE, since declarative CDC APIs only cover SCD type 2.", "Las APIs AUTO CDC cubren SCD tipo 1 y tipo 2 (`stored_as_scd_type`) y gestionan eventos fuera de orden."]],
  k: "create_auto_cdc_flow sustituye a apply_changes" },
{ d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
  q: "An SCD type 2 flow is configured with apply_as_deletes for op = 'D'. Customer 5 is deleted at sequence 9 after having two versions. How does the target table dim_customer reflect this, and how are the currently active customers listed?",
  es: "Un flujo SCD tipo 2 está configurado con apply_as_deletes para op = 'D'. El cliente 5 se borra en la secuencia 9 tras tener dos versiones. ¿Cómo lo refleja la tabla destino dim_customer y cómo se listan los clientes activos ahora?",
  o: [
    ["The history is kept and customer 5's last version gets __END_AT = 9; active rows have __END_AT IS NULL.", "Correcta. En SCD tipo 2 un borrado cierra la versión vigente en la secuencia del delete; la fila actual es la que tiene `__END_AT` nulo."],
    ["All rows of customer 5 are physically removed from dim_customer; active rows are all remaining rows.", "Eso ocurre con SCD tipo 1; en tipo 2 el histórico se conserva y la versión vigente se cierra."],
    ["Only the last version is marked with a boolean is_deleted column; active rows are those where is_deleted = false.", "AUTO CDC no genera una columna is_deleted; los metadatos de versión son `__START_AT` y `__END_AT`."],
    ["The flow fails, because apply_as_deletes is only valid with stored_as_scd_type 1.", "`apply_as_deletes` se admite en ambos tipos de SCD; la diferencia está en cómo se refleja el borrado."]],
  k: "SCD2 + deletes: cierra __END_AT" },
{ d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
  q: "The SQL flow below is meant to keep op and ts out of dim_customer, which should contain only the business columns. As written, those two columns appear in the target. Which clause is missing?",
  es: "El flujo SQL de abajo debe dejar op y ts fuera de dim_customer, que solo debe contener las columnas de negocio. Tal como está, esas dos columnas aparecen en el destino. ¿Qué cláusula falta?",
  code: `CREATE FLOW cdc_customers AS AUTO CDC INTO dim_customer
FROM STREAM(main.bronze.customers_cdf)
KEYS (customer_id)
APPLY AS DELETE WHEN op = "D"
SEQUENCE BY ts
STORED AS SCD TYPE 1;`,
  o: [
    ["COLUMNS * EXCEPT (op, ts) before STORED AS.", "Correcta. `COLUMNS * EXCEPT (...)` elige las columnas del destino y deja fuera las de control como la operación y la secuencia."],
    ["IGNORE NULL UPDATES after SEQUENCE BY ts.", "Esa cláusula evita que un NULL sobrescriba un valor existente; no cambia las columnas del destino."],
    ["TRACK HISTORY ON * EXCEPT (op, ts) before STORED AS.", "Controla qué columnas generan una nueva versión en SCD tipo 2; no las excluye del destino y aquí es tipo 1."],
    ["Change STORED AS SCD TYPE 1 to SCD TYPE 2, which stores control columns in system columns.", "El tipo de SCD no excluye columnas: tipo 2 solo añade `__START_AT` y `__END_AT`."]],
  k: "AUTO CDC SQL: COLUMNS * EXCEPT" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A Kafka stream is restarted from its checkpoint after the topic's retention deleted offsets the checkpoint expects, and the query fails because data may have been lost. The team accepts skipping the missing data. Which option lets the query continue?",
  es: "Un stream de Kafka se reinicia desde su checkpoint después de que la retención del topic borrara offsets que el checkpoint espera, y la consulta falla porque pudo perderse información. El equipo acepta saltarse los datos que faltan. ¿Qué opción permite que la consulta continúe?",
  o: [
    ["Set failOnDataLoss to false on the Kafka source, so missing data is skipped and the query continues.", "Correcta. La opción (por defecto true) hace fallar la consulta ante una posible pérdida de datos, como topics borrados u offsets truncados."],
    ["Set startingOffsets to earliest, which replaces the checkpoint offsets that no longer exist.", "Con un checkpoint existente `startingOffsets` se ignora: manda el offset confirmado."],
    ["Set maxOffsetsPerTrigger to 1, so Spark reads only the offsets that still exist.", "Limita el tamaño de los lotes, no cambia cómo se gestionan los offsets perdidos."],
    ["Run OPTIMIZE on the checkpoint location to rebuild the offsets that were truncated.", "OPTIMIZE es un comando de tablas Delta; no actúa sobre ficheros de checkpoint."]],
  k: "Kafka: failOnDataLoss para seguir tras perder offsets" },
{ d: 1, t: "Structured Streaming stateful",
  q: "The aggregation below uses a sliding window. An event has event_time 12:07. In how many windows is it counted, and which ones?",
  es: "La siguiente agregación usa una ventana deslizante. Un evento tiene event_time 12:07. ¿En cuántas ventanas se cuenta y en cuáles?",
  code: `counts = (events
    .withWatermark("event_time", "20 minutes")
    .groupBy(window("event_time", "10 minutes", "5 minutes"))
    .count())`,
  o: [
    ["Two windows: [12:00, 12:10) and [12:05, 12:15).", "Correcta. Con duración 10 y deslizamiento 5, cada evento cae en duración/deslizamiento = 2 ventanas solapadas."],
    ["One window: [12:05, 12:15), because the slide moves the window start to the nearest 5 minutes.", "El deslizamiento no elige una sola ventana: genera ventanas solapadas y el evento cuenta en todas las que lo contienen."],
    ["Three windows: [11:55, 12:05), [12:00, 12:10) and [12:05, 12:15).", "La ventana [11:55, 12:05) termina antes de las 12:07 y no contiene el evento."],
    ["Four windows, one for each 5-minute slot of the 20-minute watermark delay.", "El watermark solo decide cuándo se descarta el estado; no influye en cuántas ventanas contienen el evento."]],
  k: "Ventanas deslizantes: duración/deslizamiento" },
{ d: 1, t: "Structured Streaming stateful",
  q: "The stream-stream left outer join below fails at analysis time. Which change makes it valid, so that unmatched impressions are eventually emitted with NULL click columns?",
  es: "El stream-stream left outer join de abajo falla en el análisis. ¿Qué cambio lo hace válido, de modo que las impresiones sin coincidencia se emitan con el tiempo con las columnas de clic en NULL?",
  code: `joined = (impressions.join(
    clicks,
    expr("imp_ad = click_ad"),
    "leftOuter"))`,
  o: [
    ["Add withWatermark on both inputs and a time-range condition, such as click_time BETWEEN imp_time AND imp_time + interval 1 hour.", "Correcta. Un outer join entre streams necesita watermarks y una restricción de tiempo para saber cuándo una fila ya no tendrá pareja."],
    ["Add withWatermark only on the impressions stream, since the unmatched rows come from that side.", "Con solo un watermark y sin rango de tiempo Spark no puede acotar el estado del lado de clics ni decidir cuándo emitir los NULL."],
    ["Switch the output mode to complete, which keeps all rows in state so unmatched impressions can be found at the end.", "Los joins entre streams no admiten el modo complete, y mantener todo el estado lo haría crecer sin límite."],
    ["Change the join type to inner, then add the missing impressions back with a union in the same query.", "Es un rodeo que no funciona: un union no puede reconstruir las impresiones sin pareja sin conocer el estado del join."]],
  k: "Outer join entre streams: watermarks + rango de tiempo" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A stateful query runs with the default state store and suffers long garbage collection pauses as the state reaches hundreds of millions of keys. The team sets spark.sql.streaming.stateStore.providerClass to the RocksDB provider and restarts the query with the same checkpointLocation. What should they expect?",
  es: "Una consulta con estado funciona con el state store por defecto y sufre pausas largas de recolección de basura cuando el estado llega a cientos de millones de claves. El equipo fija spark.sql.streaming.stateStore.providerClass al proveedor RocksDB y reinicia la consulta con el mismo checkpointLocation. ¿Qué deben esperar?",
  o: [
    ["Not supported: the state scheme cannot change between restarts, so RocksDB needs a new checkpoint location.", "Correcta. La documentación indica que el esquema de estado no se puede cambiar entre reinicios; hay que empezar con otro checkpoint."],
    ["Spark migrates the existing state into RocksDB automatically during the first micro-batch and the pauses disappear.", "No hay migración automática entre proveedores de state store sobre un checkpoint ya creado."],
    ["The query restarts, and only keys created after the restart use RocksDB while older keys stay in memory.", "El estado de una consulta no se reparte entre dos proveedores: un único esquema por checkpoint."],
    ["The change only takes effect after OPTIMIZE is run on the checkpoint directory to rewrite the state files.", "OPTIMIZE es un comando de tablas Delta; no actúa sobre ficheros de estado de un checkpoint."]],
  k: "RocksDB: el esquema de estado no cambia entre reinicios" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A Kafka stream restarts after an outage and its first micro-batch must read millions of messages at once, which exhausts memory. Which option caps the amount of data read in each micro-batch?",
  es: "Un stream de Kafka se reinicia tras una caída y su primer micro-batch debe leer millones de mensajes de golpe, lo que agota la memoria. ¿Qué opción limita la cantidad de datos leídos en cada micro-batch?",
  o: [
    ["maxOffsetsPerTrigger on the Kafka source, which limits the offsets processed per trigger interval.", "Correcta. Es la opción de límite de tasa del conector de Kafka; reparte los offsets de forma proporcional entre las particiones."],
    ["maxFilesPerTrigger on the Kafka source, which limits the messages read per batch.", "`maxFilesPerTrigger` es para fuentes de ficheros (Delta, Auto Loader), no para Kafka."],
    ["startingOffsets set to latest, which makes each micro-batch read only the newest messages.", "`startingOffsets` solo fija dónde empieza una consulta nueva, no limita el tamaño de cada micro-batch."],
    ["failOnDataLoss set to false, which makes Spark read messages in smaller batches.", "`failOnDataLoss` solo decide si se falla cuando se han perdido datos; no limita el tamaño de los lotes."]],
  k: "Kafka: maxOffsetsPerTrigger limita cada micro-batch" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A job defines the job parameter env with the value dev. One notebook task that takes key-value parameters also sets a task parameter env with the static value prod. Which value does the notebook receive for env?",
  es: "Un job define el parámetro de job env con el valor dev. Una tarea de notebook que admite parámetros clave-valor define también un parámetro de tarea env con el valor estático prod. ¿Qué valor recibe el notebook para env?",
  o: [
    ["dev, because the job parameter takes precedence over a task parameter with the same key.", "Correcta. Según la documentación, el parámetro de job prevalece sobre el de tarea cuando comparten clave."],
    ["prod, because the more specific task-level value overrides the job-level one.", "Es lo contrario: en los jobs, el parámetro de job tiene prioridad sobre el de tarea."],
    ["The run fails at start, because the same key is defined at two levels.", "Definir la misma clave en dos niveles es válido; se resuelve por precedencia."],
    ["Both values, as a list [dev, prod], and the notebook must pick one.", "El notebook recibe un único valor por clave."]],
  k: "Jobs: el parámetro de job prevalece sobre el de tarea" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A notebook task must receive the UTC date on which the job run started, as a parameter run_date, with no extra task and no change to the notebook code. Which task parameter value does this?",
  es: "Una tarea de notebook debe recibir la fecha UTC en que empezó la ejecución del job, como parámetro run_date, sin tarea extra y sin cambiar el código del notebook. ¿Qué valor del parámetro de tarea lo consigue?",
  o: [
    ["Set run_date to the dynamic value reference {{job.start_time.iso_date}}.", "Correcta. Las referencias dinámicas se sustituyen al ejecutar la tarea, y `job.start_time.iso_date` da la fecha UTC de inicio de la ejecución."],
    ["Leave the parameter empty and compute datetime.now() inside the notebook.", "Cambia el código del notebook y da una fecha distinta en reintentos y reparaciones, no la de inicio de la ejecución."],
    ["Set run_date to {{tasks.run_date.values.iso_date}}, which reads a task value of the job itself.", "Esa referencia exige una tarea previa llamada run_date que defina el valor; no existe y sería una tarea extra."],
    ["Set run_date to ${bundle.start_time}, which the CLI resolves when the run starts.", "Las sustituciones `${...}` de un bundle se resuelven en el despliegue, no en la ejecución, y no existe esa variable."]],
  k: "Referencias dinámicas: job.start_time.iso_date" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "A developer runs pytest from a local terminal. The tests create the session with DatabricksSession.builder.getOrCreate() through Databricks Connect. Which configuration profile does pytest use to find the compute?",
  es: "Un desarrollador ejecuta pytest desde una terminal local. Las pruebas crean la sesión con DatabricksSession.builder.getOrCreate() mediante Databricks Connect. ¿Qué perfil de configuración usa pytest para encontrar el cómputo?",
  o: [
    ["The DEFAULT profile, which must include the cluster or serverless compute to use.", "Correcta. La documentación indica que `pytest` desde la terminal solo funciona con el perfil DEFAULT, que debe incluir el cómputo."],
    ["Any profile, chosen by the name of the test file or by a pytest --profile flag.", "pytest no tiene una opción --profile para Databricks; solo se usa DEFAULT."],
    ["No profile is needed, because pytest starts a local Spark session on the laptop.", "DatabricksSession se conecta al cómputo remoto; no arranca un Spark local."],
    ["The profile named after the bundle target, such as dev, read by pytest from databricks.yml.", "pytest no lee databricks.yml; el perfil viene de la configuración de Databricks Connect."]],
  k: "pytest con Databricks Connect: perfil DEFAULT" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "A developer connects a local IDE to a cluster with Databricks Connect and runs spark.sparkContext.parallelize(range(100)).map(lambda x: x * 2).collect(). The call fails. What is the explanation?",
  es: "Un desarrollador conecta un IDE local a un cluster con Databricks Connect y ejecuta spark.sparkContext.parallelize(range(100)).map(lambda x: x * 2).collect(). La llamada falla. ¿Cuál es la explicación?",
  o: [
    ["Databricks Connect does not support RDDs or SparkContext; the logic needs the DataFrame API.", "Correcta. La limitación documentada: RDD y SparkContext no están disponibles, y tampoco las librerías que dependen de ellos."],
    ["The cluster is too small, so the collect() on 100 elements exceeds the driver memory.", "Son solo 100 enteros; el fallo es una limitación de la API, no de memoria."],
    ["The lambda cannot be serialized, so it must be replaced by a named function defined in a separate module.", "El problema no es la lambda: aunque fuera una función con nombre, la API de RDD no está disponible."],
    ["Databricks Connect only runs against SQL warehouses, so the cluster must be replaced by one.", "Databricks Connect se conecta a clusters y a cómputo serverless, no está limitado a SQL warehouses."]],
  k: "Databricks Connect: sin RDD ni SparkContext" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "An engineer iterates on a pipeline by clicking Start in the pipeline editor, while in production a Lakeflow Job triggers the same pipeline. Which statement about update behavior is correct?",
  es: "Un ingeniero itera sobre un pipeline pulsando Start en el editor del pipeline, mientras que en producción un Lakeflow Job lanza el mismo pipeline. ¿Qué afirmación sobre el comportamiento de las actualizaciones es correcta?",
  o: [
    ["The editor run disables retries and reuses its cluster; the job run retries and stops the cluster at the end.", "Correcta. La ejecución interactiva prioriza detectar errores rápido y reutilizar cómputo; la de producción prioriza la resiliencia y no deja cómputo encendido."],
    ["Both retry on transient errors, but the editor update keeps the cluster for two hours while the job update does not.", "Solo la ejecución de producción reintenta; la del editor desactiva los reintentos para ver el error de inmediato."],
    ["The editor update retries three times and shuts the cluster down immediately, while the job update never retries.", "Es lo contrario: el editor no reintenta y reutiliza el cluster; la ejecución desde un job es la que reintenta."],
    ["Both behave identically, because retries and cluster lifetime are fixed pipeline settings that do not depend on the trigger.", "El comportamiento depende de cómo se inicia la actualización: interactiva en el editor o automática desde un job o la API."]],
  k: "Pipeline: actualización interactiva vs de producción" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A job must start whenever the Unity Catalog table main.sales.orders is updated, using a table update trigger. The table changes daily, but the job never fires. The job runs as a service principal. What is the most likely cause?",
  es: "Un job debe iniciarse cada vez que se actualiza la tabla de Unity Catalog main.sales.orders, con un trigger de actualización de tabla. La tabla cambia a diario, pero el job nunca se dispara. El job se ejecuta como un service principal. ¿Cuál es la causa más probable?",
  o: [
    ["The run-as principal lacks SELECT on the table (plus USE CATALOG and USE SCHEMA), required for monitored tables.", "Correcta. El trigger de tabla comprueba las tablas con la identidad Run as, que necesita acceso de lectura a cada objeto monitorizado."],
    ["The trigger only works if Change Data Feed is enabled on main.sales.orders.", "No se exige Change Data Feed: el trigger detecta actualizaciones de la tabla por sí mismo."],
    ["Table update triggers only support Delta tables outside Unity Catalog, such as Hive metastore tables.", "Es al revés: están pensados para tablas de Unity Catalog."],
    ["The job needs a file arrival trigger as well, because a table update trigger cannot start serverless jobs.", "No existe esa restricción: ambos tipos de trigger sirven con cómputo serverless o clásico."]],
  k: "Trigger de tabla: Run as necesita SELECT" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A continuous job run fails because of a bug in a transformation. The team does nothing and does not pause the job. What does the job do?",
  es: "Una ejecución de un job continuo falla por un error en una transformación. El equipo no hace nada y no pausa el job. ¿Qué hace el job?",
  o: [
    ["It automatically starts a new run, with longer waits between restarts if failures repeat.", "Correcta. Un job continuo mantiene siempre una ejecución activa y se reinicia solo, con esperas crecientes (backoff) tras fallos repetidos."],
    ["It stays failed until someone starts a manual run or repairs it.", "Eso describe un job programado; un job continuo se reinicia solo."],
    ["It starts a second run in parallel while the failed one is retried, up to max_concurrent_runs.", "Solo puede haber una ejecución activa de un job continuo."],
    ["It is paused automatically after the first failure, until the code is fixed.", "No se pausa por sí solo; sigue reiniciándose con esperas crecientes."]],
  k: "Jobs continuos: reinicio automático tras un fallo" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A team built a Lakeflow Job with notebook tasks in the UI and now wants the job as YAML inside an existing bundle project, as a starting point. Which command does this?",
  es: "Un equipo construyó en la UI un Lakeflow Job con tareas de notebook y ahora quiere el job como YAML dentro de un proyecto de bundle existente, como punto de partida. ¿Qué comando lo hace?",
  o: [
    ["databricks bundle generate job --existing-job-id <job-id>", "Correcta. `bundle generate job` crea la configuración YAML del job existente (y descarga sus notebooks) dentro del proyecto."],
    ["databricks bundle init --existing-job-id <job-id>", "`bundle init` crea un proyecto nuevo a partir de una plantilla; no importa jobs existentes."],
    ["databricks jobs get <job-id> and paste the JSON output under resources.jobs in databricks.yml", "Devuelve el JSON de la API, que no es la sintaxis YAML de bundle y deja los notebooks fuera del proyecto."],
    ["databricks bundle validate --job-id <job-id>", "`validate` comprueba la configuración que ya existe; no genera ninguna."]],
  k: "bundle generate job desde un job existente" },
{ d: 9, t: "Diseño físico Delta / Iceberg y compactación",
  q: "A team wants OPTIMIZE on a Unity Catalog managed Delta table to produce files of about 256 MB instead of the automatic size. Which table-level setting does this?",
  es: "Un equipo quiere que OPTIMIZE sobre una tabla Delta gestionada de Unity Catalog produzca ficheros de unos 256 MB en lugar del tamaño automático. ¿Qué ajuste a nivel de tabla lo consigue?",
  o: [
    ["Set the table property delta.targetFileSize to 256mb, a best-effort target that OPTIMIZE respects.", "Correcta. `delta.targetFileSize` fija el tamaño objetivo de los ficheros que escriben las operaciones de disposición, como OPTIMIZE."],
    ["Set spark.sql.files.maxPartitionBytes to 256mb, which fixes the size of the files OPTIMIZE writes.", "Esa configuración limita cuántos bytes lee cada partición de entrada; no el tamaño de los ficheros escritos."],
    ["Run OPTIMIZE with a ZORDER BY clause, which always produces files of exactly 256 MB.", "ZORDER ordena datos y no fija tamaños; además el tamaño objetivo es de mejor esfuerzo, no exacto."],
    ["Set delta.targetFileSize to 256, which Delta reads as megabytes and enforces on every write.", "Sin unidad se interpreta como bytes, y el tamaño objetivo es de mejor esfuerzo."]],
  k: "Delta: delta.targetFileSize fija el tamaño objetivo de OPTIMIZE" },
{ d: 9, t: "Diseño físico Delta / Iceberg y compactación",
  q: "A team wants to define a new events table with Liquid Clustering on customer_id and, to be safe, also keep PARTITIONED BY (event_date) and run ZORDER on customer_id. Which statement is correct?",
  es: "Un equipo quiere definir una nueva tabla events con Liquid Clustering por customer_id y, por si acaso, mantener también PARTITIONED BY (event_date) y ejecutar ZORDER por customer_id. ¿Qué afirmación es correcta?",
  o: [
    ["Clustering is not compatible with partitioning or ZORDER, so the table must use CLUSTER BY alone.", "Correcta. Liquid Clustering sustituye al particionado y a ZORDER; no se combinan en una misma tabla."],
    ["Partitioning by event_date plus clustering on customer_id is the recommended combination for tables over 1 TB.", "No es una combinación admitida, ni siquiera para tablas grandes."],
    ["The combination works, but ZORDER is ignored because Liquid Clustering already orders the data.", "No se admite la combinación; no se acepta con una regla de ignorar parte de ella."],
    ["ZORDER is allowed with Liquid Clustering, but PARTITIONED BY is not.", "Ninguno de los dos es compatible con Liquid Clustering."]],
  k: "Liquid Clustering no se combina con partición ni ZORDER" },
{ d: 9, t: "Diseño físico Delta / Iceberg y compactación",
  q: "A wide Delta table has 90 columns. Queries filter on customer_id, the 55th column, and file skipping is poor, although the data is well organized. What is the most likely cause and fix?",
  es: "Una tabla Delta ancha tiene 90 columnas. Las consultas filtran por customer_id, la columna 55, y el salto de ficheros es pobre aunque los datos están bien organizados. ¿Cuál es la causa más probable y la solución?",
  o: [
    ["Statistics cover 32 columns by default; set delta.dataSkippingStatsColumns to include customer_id.", "Correcta. Sin estadísticas de la columna no hay data skipping; la propiedad cambia las columnas y `ANALYZE ... COMPUTE DELTA STATISTICS` recalcula lo antiguo."],
    ["Partition the table by customer_id, since data skipping only works on partition columns.", "El data skipping usa estadísticas mín/máx por fichero; no se limita a columnas de partición, y particionar por alta cardinalidad crea ficheros pequeños."],
    ["Run OPTIMIZE ZORDER BY (customer_id), which creates the missing statistics while it sorts.", "Ordenar no crea estadísticas de columnas fuera de las indexadas: sin ellas los ficheros no se pueden saltar."],
    ["Increase spark.databricks.delta.stats.skipping so data skipping is applied to every column.", "Esa configuración solo activa o desactiva el uso de estadísticas; no cambia qué columnas las tienen."]],
  k: "Data skipping: estadísticas de las primeras 32 columnas" },
{ d: 9, t: "Materialized Views + Unity Catalog Metric Views",
  q: "A pre-aggregated daily table stores margin_pct per day and region. A dashboard averages margin_pct to show the monthly margin per region, and the figures disagree with finance. How does a Unity Catalog metric view solve this?",
  es: "Una tabla diaria preagregada guarda margin_pct por día y región. Un dashboard promedia margin_pct para mostrar el margen mensual por región, y las cifras no coinciden con finanzas. ¿Cómo lo resuelve una metric view de Unity Catalog?",
  o: [
    ["Define margin as a measure, SUM(profit) / SUM(revenue), over the detailed source, recalculated at any queried grain.", "Correcta. Una medida guarda la expresión agregada, no un valor ya calculado; las ratios se recomputan sobre sumas en cada agrupación."],
    ["Define margin_pct as a dimension of the metric view, so it can be averaged by any group.", "Una dimensión es un atributo para agrupar o filtrar; promediar una ratio ya calculada repite el error."],
    ["Store margin_pct in a materialized view with a weekly refresh, so the average is computed once.", "Materializar el valor ya calculado conserva el error de promediar ratios; solo cambia cuándo se calcula."],
    ["Create a standard view that returns AVG(margin_pct) grouped by month and region, and point the dashboard to it.", "Una vista estándar fija la agregación al crearla y sigue promediando una ratio, con el mismo error."]],
  k: "Metric view: medidas ratio a partir de sumas" },
{ d: 9, t: "Materialized Views + Unity Catalog Metric Views",
  q: "A materialized view created in a SQL warehouse must refresh every 6 hours, with no separate job or external orchestrator to maintain. Which approach is correct?",
  es: "Una materialized view creada en un SQL warehouse debe refrescarse cada 6 horas, sin un job aparte ni un orquestador externo que mantener. ¿Qué enfoque es correcto?",
  o: [
    ["Add SCHEDULE EVERY 6 HOURS to CREATE MATERIALIZED VIEW; its serverless pipeline does the refresh.", "Correcta. La cláusula SCHEDULE programa el refresco, que lo ejecuta el pipeline serverless de Lakeflow que respalda la vista."],
    ["Create a Lakeflow Job with a SQL task that runs REFRESH MATERIALIZED VIEW every 6 hours.", "Funciona, pero añade precisamente el job aparte que se quería evitar."],
    ["Set the table property delta.autoRefresh.interval = '6 hours' on the materialized view.", "No existe esa propiedad; el refresco se programa con la cláusula SCHEDULE."],
    ["Use CREATE STREAMING TABLE instead, since only streaming tables support a refresh schedule.", "Las materialized views también admiten SCHEDULE y su refresco programado."]],
  k: "MV: SCHEDULE gestionado por pipeline serverless" },
{ d: 9, t: "Modelado dimensional: estrella, hechos y dimensiones",
  q: "dim_customer is an SCD type 2 table with columns customer_id, segment, __START_AT and __END_AT (NULL for the current version). A report joins fact_orders to it only on customer_id, and order counts per segment are inflated and some orders show the wrong segment. Which join condition fixes it?",
  es: "dim_customer es una tabla SCD tipo 2 con las columnas customer_id, segment, __START_AT y __END_AT (NULL en la versión actual). Un informe une fact_orders con ella solo por customer_id, y los conteos de pedidos por segmento salen inflados y algunos pedidos muestran un segmento incorrecto. ¿Qué condición de join lo corrige?",
  o: [
    ["Add AND o.order_ts >= d.__START_AT AND (o.order_ts < d.__END_AT OR d.__END_AT IS NULL).", "Correcta. Un join punto en el tiempo empareja cada hecho con una sola versión de la dimensión, la vigente en su fecha."],
    ["Add AND d.__END_AT IS NULL, so each order joins the current version of the customer.", "Evita duplicados, pero asigna a pedidos antiguos el segmento actual en lugar del vigente cuando se hicieron."],
    ["Replace the join by SELECT DISTINCT o.order_id, d.segment, to remove the duplicated rows.", "DISTINCT oculta los duplicados pero deja un segmento arbitrario entre varias versiones."],
    ["Add AND o.order_ts = d.__START_AT, so the order must match the exact start of a version.", "Casi ningún pedido coincide exactamente con el inicio de una versión; se perderían casi todos."]],
  k: "Dimensión SCD2: join punto en el tiempo" },
{ d: 9, t: "Modelado dimensional: estrella, hechos y dimensiones",
  q: "Sales facts for customer C-900 arrive in the pipeline before the customer row reaches dim_customer. An inner join to the dimension drops those sales from the star schema. Which dimensional modeling practice handles this late-arriving dimension?",
  es: "Los hechos de ventas del cliente C-900 llegan al pipeline antes de que la fila del cliente llegue a dim_customer. Un inner join con la dimensión descarta esas ventas del esquema en estrella. ¿Qué práctica de modelado dimensional gestiona esta dimensión tardía?",
  o: [
    ["Insert a placeholder (inferred) dimension row for C-900 with a surrogate key, and complete it later.", "Correcta. El miembro inferido conserva la integridad: el hecho ya tiene una clave válida y la fila se completa después."],
    ["Keep the sales in a staging table and delete them if the customer never arrives within the same load.", "Pierde hechos reales de negocio, justo lo que se quiere evitar."],
    ["Store the customer attributes directly in the fact table and drop the dimension for those rows.", "Desnormaliza solo algunos hechos y rompe la estructura estrella con atributos duplicados."],
    ["Switch dim_customer to SCD type 1 so that the missing row is created by the next overwrite.", "El tipo de SCD decide cómo se guardan los cambios, no qué ocurre con un hecho sin fila de dimensión."]],
  k: "Dimensión tardía: miembro inferido" },
{ d: 9, t: "Modelado dimensional: estrella, hechos y dimensiones",
  q: "A dimension uses a surrogate key defined as id BIGINT GENERATED ALWAYS AS IDENTITY. The auditors assume the keys form an unbroken sequence 1..N, but they find gaps after some loads. What is the correct interpretation?",
  es: "Una dimensión usa una clave sustituta definida como id BIGINT GENERATED ALWAYS AS IDENTITY. Los auditores suponen que las claves forman una secuencia sin huecos 1..N, pero encuentran huecos tras algunas cargas. ¿Cuál es la interpretación correcta?",
  o: [
    ["Identity values are unique but not guaranteed contiguous, so gaps are expected and harmless.", "Correcta. Las columnas identity garantizan unicidad, no continuidad; como clave sustituta basta con que sea única y estable."],
    ["The gaps show a data loss: GENERATED ALWAYS guarantees a gapless sequence, so the failed loads must be re-run.", "Ninguna variante de identity garantiza ausencia de huecos; no implica pérdida de datos."],
    ["Gaps appear because the column is GENERATED ALWAYS; switching to GENERATED BY DEFAULT would make the sequence continuous.", "BY DEFAULT solo permite insertar valores propios; no hace continua la secuencia generada."],
    ["Gaps appear only in tables with Liquid Clustering, and running OPTIMIZE renumbers the keys without gaps.", "OPTIMIZE no modifica valores de columnas; renumerar claves rompería las referencias de la tabla de hechos."]],
  k: "Identity como clave sustituta: única, no contigua" },
],
extras: [
  { kind: "boost", d: 1, title: "Declarative Automation Bundles (databricks.yml)", b: [
    "`databricks bundle deployment bind <clave> <id>` enlaza un recurso del bundle con uno ya existente (por ejemplo un pipeline creado en la UI) para que el siguiente `bundle deploy` lo actualice en su sitio, sin recrearlo ni perder datos. Los recursos se rastrean por ID, no por nombre: dos recursos con el mismo nombre no se adoptan solos. Si quitas un recurso del YAML y despliegas de nuevo, el bundle lo elimina del workspace. Con `mode: development` los schedules y triggers se despliegan en pausa y los nombres llevan el prefijo `[dev usuario]`. `databricks bundle generate job --existing-job-id <id>` genera el YAML de un job existente. Para construir un wheel, `artifacts` define `type: whl` y un `build` (por ejemplo `uv build --wheel`), y la tarea lo referencia en `libraries` con `whl`."
  ] },
  { kind: "boost", d: 1, title: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views", b: [
    "En Python, `@dp.table` crea una materialized view si la función devuelve una lectura batch (`spark.read`) y una streaming table si devuelve un `readStream`. Varias fuentes pueden alimentar una misma streaming table con `dp.create_streaming_table(\"destino\")` y un `@dp.append_flow(target=\"destino\")` por fuente; añadir un flow nuevo no exige full refresh. Las funciones que definen datasets se evalúan varias veces (planificación y ejecución): no deben escribir en tablas ni llamar a `collect()`, `count()` o `toPandas()`. `@dp.expect` conserva las filas inválidas y solo mide; `expect_or_drop` las descarta; `expect_or_fail` detiene la actualización."
  ] },
  { kind: "boost", d: 1, title: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)", b: [
    "`dp.create_auto_cdc_flow` (SQL: `AUTO CDC INTO`) es la API recomendada y sustituye a `dp.apply_changes`, que sigue disponible. En SCD tipo 2, un delete (`apply_as_deletes`) no borra filas: cierra la versión vigente poniendo `__END_AT` a la secuencia del delete, y las filas actuales son las de `__END_AT IS NULL`. En SQL, `COLUMNS * EXCEPT (op, ts)` deja fuera del destino las columnas de control."
  ] },
  { kind: "boost", d: 1, title: "Structured Streaming stateful", b: [
    "`Trigger.Once` está obsoleto: usa `Trigger.AvailableNow`, que se detiene al terminar pero respeta `maxFilesPerTrigger` y `maxBytesPerTrigger` (se corta con el primero que se alcance). `startingOffsets` de Kafka solo se aplica al iniciar una consulta nueva: con checkpoint, manda el último offset confirmado. El esquema de estado (por ejemplo cambiar al proveedor RocksDB) no se puede cambiar entre reinicios: requiere un checkpoint nuevo. Un outer join entre streams exige watermark en ambas entradas y una condición de rango de tiempo de evento. Con `window(col, \"10 minutes\", \"5 minutes\")` cada evento cae en 2 ventanas (duración / deslizamiento). En Kafka, `maxOffsetsPerTrigger` limita los offsets por micro-batch (`maxFilesPerTrigger` es solo para fuentes de ficheros) y `failOnDataLoss=false` permite seguir tras perder offsets por retención (por defecto es `true`)."
  ] },
  { kind: "boost", d: 1, title: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo", b: [
    "Un trigger de actualización de tabla comprueba las tablas con la identidad Run as del job, que necesita `SELECT` sobre cada tabla monitorizada (más `USE CATALOG` y `USE SCHEMA`); si no, el job no se dispara. Un umbral de aviso de duración solo notifica; el timeout del job es lo que cancela la ejecución. Repair run vuelve a ejecutar solo las tareas fallidas o canceladas y las que dependen de ellas. `{{job.start_time.iso_date}}` es la fecha UTC de inicio de la ejecución. Si un parámetro de job y uno de tarea comparten clave, prevalece el de job. Un job continuo mantiene una sola ejecución activa y se reinicia solo tras un fallo, con esperas crecientes si se repite."
  ] },
  { kind: "boost", d: 1, title: "Testing: transform, assertDataFrameEqual, assertSchemaEqual", b: [
    "`assertDataFrameEqual` compara los floats con tolerancia por defecto (`rtol=1e-5`, `atol=1e-8`); para exactitud se pasa `rtol=0, atol=0`. Databricks Connect no admite RDD ni `SparkContext` (ni librerías que dependan de ellos): hay que usar la API de DataFrame. Al ejecutar `pytest` desde una terminal local con Databricks Connect, solo se usa el perfil DEFAULT, que debe incluir el cómputo."
  ] },
  { kind: "boost", d: 9, title: "Modelado dimensional: estrella, hechos y dimensiones", b: [
    "Con una dimensión SCD tipo 2 el join con los hechos debe ser punto en el tiempo: `fact.ts >= dim.__START_AT AND (fact.ts < dim.__END_AT OR dim.__END_AT IS NULL)`. Si un hecho llega antes que su fila de dimensión, se inserta un miembro inferido (fila marcador con clave sustituta) que se completa después. Las columnas `GENERATED ALWAYS AS IDENTITY` dan valores únicos pero no contiguos: no se debe suponer una secuencia sin huecos."
  ] },
  { kind: "boost", d: 9, title: "Diseño físico Delta / Iceberg y compactación", b: [
    "Por defecto Delta recoge estadísticas de las primeras 32 columnas; el data skipping solo funciona en columnas con estadísticas. Con `delta.dataSkippingStatsColumns` eliges qué columnas (y `ANALYZE TABLE t COMPUTE DELTA STATISTICS` recalcula las de ficheros antiguos). Liquid Clustering no se combina con `PARTITIONED BY` ni con `ZORDER`; tras `ALTER TABLE t CLUSTER BY (...)` el dato antiguo no se reescribe hasta `OPTIMIZE t FULL`. `delta.targetFileSize` (por ejemplo `256mb`) fija el tamaño objetivo de fichero, de mejor esfuerzo, que respeta OPTIMIZE; sin unidad se interpreta como bytes."
  ] },
],
};
