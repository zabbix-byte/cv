import type { BankFile } from "./types";

export const BANK_S1B: BankFile = {
questions: [
{ d: 1, t: "Structured Streaming stateful",
  q: "A data engineer writes the following streaming aggregation and starts the query. What happens?",
  es: "Un ingeniero de datos escribe la siguiente agregación en streaming e inicia la consulta. ¿Qué ocurre?",
  code: `(events
   .groupBy(window("event_time", "5 minutes"), "store_id").count()
   .writeStream
   .outputMode("append")
   .option("checkpointLocation", "/Volumes/main/chk/store_5m")
   .toTable("gold.store_counts_5m"))`,
  o: [
    ["The query fails with an analysis error, because append mode on a streaming aggregation requires a watermark.", "Correcta. Sin watermark Spark no sabe cuándo una ventana está completa y no puede emitirla una sola vez en append."],
    ["The query runs and emits each window once, after the 5 minutes of the window have elapsed in processing time.", "Append no se guía por el tiempo de procesamiento: necesita el watermark sobre el tiempo de evento para cerrar ventanas."],
    ["The query runs but Spark switches silently to update mode, because append cannot be used with aggregations.", "Spark no cambia de modo por su cuenta: rechaza la combinación en el análisis de la consulta."],
    ["The query runs, but it keeps all windows in state and writes them only when the query is stopped.", "No existe ese comportamiento: sin watermark append directamente no es válido para esta agregación."]],
  k: "Append con agregación exige watermark" },
{ d: 1, t: "Structured Streaming stateful",
  q: "Two streaming queries read from different Kafka topics and write to two different Delta tables. To save storage, the team points both queries to the same checkpointLocation. What is the correct guidance?",
  es: "Dos consultas en streaming leen de topics de Kafka distintos y escriben en dos tablas Delta distintas. Para ahorrar almacenamiento, el equipo apunta ambas al mismo checkpointLocation. ¿Cuál es la recomendación correcta?",
  o: [
    ["Give each query its own checkpointLocation, since a checkpoint holds the offsets and state of one query.", "Correcta. Compartirlo mezcla offsets y estado de consultas distintas y rompe la recuperación tolerante a fallos."],
    ["Keep the shared checkpoint, because Delta keeps the progress of each target table separately.", "El progreso lo guarda el checkpoint de la consulta, no la tabla destino; compartirlo no es seguro."],
    ["Keep the shared checkpoint, but give each query a different trigger interval so their micro-batches never overlap.", "Cambiar el trigger no separa el estado: los dos siguen escribiendo en las mismas carpetas del checkpoint."],
    ["Share the checkpoint only if both queries use the same output mode and the same schema.", "No hay condición que lo permita: un checkpoint es siempre de una sola consulta, sean cuales sean sus ajustes."]],
  k: "Un checkpoint por consulta" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A dashboard needs the running count per 10-minute window to be visible as soon as events arrive, and the state must stay bounded. The sink is written through foreachBatch with a MERGE. Which configuration fits?",
  es: "Un dashboard necesita ver el conteo acumulado por ventana de 10 minutos en cuanto llegan los eventos, y el estado debe mantenerse acotado. El destino se escribe con foreachBatch y un MERGE. ¿Qué configuración encaja?",
  o: [
    ["withWatermark on event time and outputMode(\"update\"), upserting the changed windows per micro-batch.", "Correcta. Update emite las filas cambiadas sin esperar al cierre y, con watermark, descarta el estado viejo."],
    ["withWatermark and outputMode(\"append\"), because append is the only mode that works with foreachBatch.", "Append retrasa cada ventana hasta que el watermark pasa su final, así que no muestra conteos parciales; y foreachBatch admite también update."],
    ["outputMode(\"complete\") with a watermark, so the full result is rewritten in every trigger.", "En complete el estado nunca se descarta, aunque haya watermark, así que no queda acotado."],
    ["outputMode(\"update\") without a watermark, because update mode removes old windows by itself.", "Sin watermark Spark no sabe cuándo una ventana ya no recibirá datos y el estado crece sin límite."]],
  k: "Update + watermark: parciales con estado acotado" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A query joins two streams: clicks, with withWatermark(\"event_time\", \"10 minutes\"), and impressions, with withWatermark(\"event_time\", \"30 minutes\"). With default settings, the latest event time seen in each stream is 12:00. Which global watermark does Spark use to drop state?",
  es: "Una consulta une dos streams: clicks, con withWatermark(\"event_time\", \"10 minutes\"), e impressions, con withWatermark(\"event_time\", \"30 minutes\"). Con la configuración por defecto, el último tiempo de evento visto en cada stream es 12:00. ¿Qué watermark global usa Spark para descartar estado?",
  o: [
    ["11:30, the minimum of the two watermarks (11:50 and 11:30), so state is kept for the slowest stream.", "Correcta. Por defecto la política de varios watermarks es min: así no se pierden datos del stream más lento."],
    ["11:50, the maximum of the two watermarks, because the fastest stream decides when state can be dropped.", "El máximo solo se obtiene cambiando `spark.sql.streaming.multipleWatermarkPolicy` a `max`, a costa de descartar datos del stream lento."],
    ["11:40, the average of the two, so both streams are treated fairly.", "No existe una política de media: solo se elige entre mínimo (por defecto) y máximo."],
    ["No single value: each stream drops its own state with its own watermark, independently.", "Aunque cada entrada tiene su watermark, Spark calcula un único watermark global para la consulta."]],
  k: "Varios watermarks: el global es el mínimo" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A stream receives retried events. A retry has the same event_id as the original but a slightly different event_time, and duplicates arrive within one hour of each other. The deduplication state must not grow forever. Which approach is correct?",
  es: "Un stream recibe eventos reenviados. Un reenvío tiene el mismo event_id que el original pero un event_time ligeramente distinto, y los duplicados llegan con menos de una hora de diferencia. El estado de deduplicación no debe crecer sin límite. ¿Qué enfoque es correcto?",
  o: [
    ["Apply withWatermark(\"event_time\", \"1 hour\") and then dropDuplicatesWithinWatermark([\"event_id\"]).", "Correcta. Deduplica por event_id aunque el event_time difiera, y el watermark acota el estado."],
    ["Apply withWatermark(\"event_time\", \"1 hour\") and then dropDuplicates([\"event_id\", \"event_time\"]).", "Con event_time en la clave, dos copias con tiempos distintos no se consideran duplicadas y pasan las dos."],
    ["Call dropDuplicates([\"event_id\"]) with no watermark, and clear the checkpoint once a week to free the state.", "Sin watermark el estado crece sin límite, y borrar el checkpoint reinicia la consulta y puede reprocesar datos."],
    ["Group by window(\"event_time\", \"1 hour\") and event_id, and keep the first row per group with outputMode(\"complete\").", "Complete nunca descarta estado, y las ventanas fijas pueden separar duplicados que caen a ambos lados del límite."]],
  k: "dropDuplicatesWithinWatermark" },
{ d: 1, t: "Structured Streaming stateful",
  q: "A foreachBatch function hardcodes the transaction version, as shown. The query runs for hours with new data arriving in every micro-batch. What is the effect?",
  es: "Una función foreachBatch fija a mano la versión de transacción, como se muestra. La consulta funciona durante horas y llegan datos nuevos en cada micro-batch. ¿Cuál es el efecto?",
  code: `def write_batch(batch_df, batch_id):
    (batch_df.write.format("delta")
        .option("txnAppId", "orders_sink_v1")
        .option("txnVersion", 1)
        .mode("append")
        .saveAsTable("silver.orders"))`,
  o: [
    ["Only the first micro-batch is written; Delta skips later ones as already applied, silently.", "Correcta. El par (txnAppId, txnVersion) ya está registrado, así que Delta ignora el resto. La versión debe ser el batch_id."],
    ["Every micro-batch is written, and a batch replayed after a failure is also written twice.", "Con una versión fija Delta omite todas las escrituras tras la primera; no escribe todo."],
    ["The query fails on the second micro-batch with a conflict error on the transaction version.", "Delta no lanza error: omite en silencio las escrituras con un par ya visto, y de ahí el peligro."],
    ["Every micro-batch is written, and txnVersion is automatically raised by Delta after each commit.", "Delta no incrementa nada: usa el valor que le pasas, por eso debe ser batch_id."]],
  k: "foreachBatch: txnVersion = batch_id" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A Lakeflow Job runs weekly. A job parameter mode takes the value full or incremental. A full load must run on full and an incremental load otherwise, without adding code to any notebook. What is the best design?",
  es: "Un Lakeflow Job se ejecuta cada semana. Un parámetro de job mode toma el valor full o incremental. Debe ejecutarse una carga completa con full y una incremental en caso contrario, sin añadir código a ningún notebook. ¿Cuál es el mejor diseño?",
  o: [
    ["An If/else task testing {{job.parameters.mode}} == full, with the full load on true and the incremental on false.", "Correcta. Los operandos de If/else pueden ser parámetros del job y la condición no ejecuta código."],
    ["One notebook task that reads the parameter with dbutils.widgets.get and calls dbutils.notebook.run for the right load.", "Exige código nuevo en un notebook y oculta la ramificación al grafo del job, que es lo que se quería evitar."],
    ["Two tasks with Run if set to ALL_SUCCESS and AT_LEAST_ONE_SUCCESS, one for each load.", "Run if decide según el resultado de las tareas anteriores, no según el valor de un parámetro."],
    ["A For each task over the list [\"full\", \"incremental\"] with concurrency 1, so only the matching load succeeds.", "For each ejecutaría las dos cargas, una por elemento; no elige según un parámetro."]],
  k: "If/else con parámetro de job" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A task sets dbutils.jobs.taskValues.set(\"total\", 12.0). A downstream If/else task uses left operand {{tasks.calc.values.total}}, operator ==, right operand 12. Which branch runs and why?",
  es: "Una tarea ejecuta dbutils.jobs.taskValues.set(\"total\", 12.0). Una tarea If/else posterior usa operando izquierdo {{tasks.calc.values.total}}, operador == y operando derecho 12. ¿Qué rama se ejecuta y por qué?",
  o: [
    ["The false branch, because == compares the operands as strings and \"12.0\" is not equal to \"12\".", "Correcta. Solo >, >=, < y <= comparan numéricamente; con >= 12 el resultado sería true."],
    ["The true branch, because both operands are numerically equal.", "== no compara numéricamente: trata los operandos como texto, y 12.0 y 12 son textos distintos."],
    ["Neither branch: the task fails because a float cannot be compared with an integer operand.", "Los task values numéricos son válidos; la comparación se hace sin error, solo que como texto con ==."],
    ["Both branches run, because a condition with equal-looking values is not decided.", "Una condición siempre se evalúa a true o false y solo se activa una de las dos ramas."]],
  k: "If/else: == compara como texto" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A For each task has the static inputs [{\"region\": \"eu\", \"day\": \"mon\"}, {\"region\": \"us\", \"day\": \"tue\"}]. The nested notebook task has a parameter named region. Which value must the parameter receive so each iteration gets its own region?",
  es: "Una tarea For each tiene las entradas estáticas [{\"region\": \"eu\", \"day\": \"mon\"}, {\"region\": \"us\", \"day\": \"tue\"}]. La tarea de notebook anidada tiene un parámetro llamado region. ¿Qué valor debe recibir el parámetro para que cada iteración reciba su propia región?",
  o: [
    ["{{input.region}}", "Correcta. `{{input}}` es el elemento de la iteración y `{{input.<clave>}}` accede a un campo del objeto."],
    ["{{item.region}}", "`item` no es una referencia dinámica de For each; el elemento se llama `input`."],
    ["{{tasks.for_each.values.region}}", "Los task values son valores que una tarea publica; las entradas de las iteraciones no se leen así."],
    ["{{job.parameters.region}}", "Los job parameters son comunes a todo el job y no cambian entre iteraciones."]],
  k: "For each: {{input.<clave>}}" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "After a For each task, a notify task must send a summary email whether all iterations succeeded, some failed, or all failed. Which Run if setting on the notify task does this?",
  es: "Después de una tarea For each, una tarea notify debe enviar un correo resumen tanto si todas las iteraciones tuvieron éxito, como si algunas fallaron o todas fallaron. ¿Qué ajuste Run if en la tarea notify lo consigue?",
  o: [
    ["All done (ALL_DONE), which runs once the upstream task has finished, whatever its result.", "Correcta. ALL_DONE no depende del éxito o fallo, solo de que las dependencias hayan terminado."],
    ["At least one succeeded (AT_LEAST_ONE_SUCCESS), which runs when any upstream task is successful.", "Si todas las iteraciones fallan no hay ningún éxito y la tarea notify se omitiría."],
    ["All succeeded (ALL_SUCCESS), which is the default dependency behavior.", "Con un solo fallo la dependencia no se cumple y la tarea notify no se ejecuta."],
    ["All failed (ALL_FAILED), which runs when every upstream task has failed.", "Solo cubre el caso en que todo falla; si alguna iteración tiene éxito no se ejecutaría."]],
  k: "Run if: ALL_DONE ejecuta siempre" },
{ d: 1, t: "Lakeflow Jobs: If/else, For each, task values y cómputo",
  q: "A serverless notebook task runs a large Spark join and is slow. A teammate turns on the High memory setting in the notebook Environment panel, expecting more Spark executor memory. What is the effect?",
  es: "Una tarea de notebook serverless ejecuta un join grande de Spark y es lenta. Un compañero activa el ajuste High memory en el panel Environment del notebook esperando más memoria para los ejecutores de Spark. ¿Cuál es el efecto?",
  o: [
    ["It raises only the Python REPL memory (16 to 32 GB), not the Spark session, so the join is unaffected.", "Correcta. High memory ayuda a código Python en el driver (por ejemplo pandas), y consume más DBUs."],
    ["It doubles the executor memory of the Spark session, so the join spills less to disk.", "El ajuste no toca la sesión de Spark: solo la memoria del REPL del notebook."],
    ["It has no effect, because High memory is only honored by classic clusters with memory-optimized nodes.", "Sí tiene efecto en serverless: es un ajuste de tareas de notebook serverless, pero sobre el REPL."],
    ["It reduces the cost of the task, because High memory selects fewer but larger nodes.", "Al contrario: High memory consume más DBUs que la memoria estándar."]],
  k: "High memory: solo memoria del REPL en notebooks" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "What is the result of the following test with the default arguments of assertDataFrameEqual?",
  es: "¿Cuál es el resultado de la siguiente prueba con los argumentos por defecto de assertDataFrameEqual?",
  code: `from pyspark.testing import assertDataFrameEqual

actual = spark.createDataFrame([(1, 0.1 + 0.2)], "id INT, v DOUBLE")
expected = spark.createDataFrame([(1, 0.3)], "id INT, v DOUBLE")
assertDataFrameEqual(actual, expected)`,
  o: [
    ["It passes, because float values are compared with a small default tolerance (rtol and atol).", "Correcta. 0.1 + 0.2 da 0.30000000000000004 y la tolerancia por defecto lo acepta frente a 0.3."],
    ["It fails, because the two DOUBLE values are not exactly equal and the comparison is exact.", "La comparación de floats no es exacta: usa `rtol` y `atol`, que por defecto toleran esa diferencia."],
    ["It fails, because the DataFrames must be sorted by id before they can be compared.", "No hace falta ordenar: por defecto `checkRowOrder=False` ignora el orden de filas."],
    ["It passes only if rtol is set explicitly, because the tolerance is off by default.", "La tolerancia viene activa por defecto, no hace falta configurarla para este caso."]],
  k: "assertDataFrameEqual: tolerancia de floats" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "A test must confirm that a transformation adds a total column of type DOUBLE and keeps the other columns and types, without building expected rows. Which check is the most appropriate?",
  es: "Una prueba debe confirmar que una transformación añade una columna total de tipo DOUBLE y mantiene el resto de columnas y tipos, sin construir filas esperadas. ¿Qué comprobación es la más adecuada?",
  o: [
    ["assertSchemaEqual(actual.schema, expected_schema), where expected_schema is a StructType.", "Correcta. assertSchemaEqual recibe StructTypes y valida solo el esquema, nombres y tipos incluidos."],
    ["assert actual.columns == [\"id\", \"amount\", \"total\"], comparing only the column names.", "Comprueba los nombres pero no los tipos, así que un total de tipo INT pasaría la prueba."],
    ["assertDataFrameEqual(actual, empty_expected), with an empty DataFrame that has the expected schema.", "Compara también los datos: con filas en actual y ninguna en expected, la prueba falla."],
    ["assertSchemaEqual(actual, expected_df), passing the actual DataFrame and a DataFrame with the right schema.", "assertSchemaEqual espera los esquemas (`df.schema`), no los DataFrames."]],
  k: "assertSchemaEqual para el contrato de esquema" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "The function with_tax(df, rate) adds a total column. A developer wants to apply it with the DataFrame.transform method. Which call is correct?",
  es: "La función with_tax(df, rate) añade una columna total. Un desarrollador quiere aplicarla con el método DataFrame.transform. ¿Qué llamada es correcta?",
  o: [
    ["orders.transform(with_tax, 0.21)", "Correcta. transform recibe la función y pasa los argumentos extra a partir del segundo parámetro de la función."],
    ["orders.transform(with_tax(0.21))", "Llama a with_tax sin el DataFrame y falla antes de llegar a transform."],
    ["orders.transform(with_tax(orders, 0.21))", "with_tax(orders, 0.21) ya devuelve un DataFrame, y transform espera una función."],
    ["orders.apply(with_tax, 0.21)", "Un DataFrame de Spark no tiene un método apply para esto; el método previsto es transform."]],
  k: "DataFrame.transform(f, *args)" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "A team keeps its transformation functions in src/ and wants every pull request to verify them before the bundle is deployed. Which setup is correct?",
  es: "Un equipo guarda sus funciones de transformación en src/ y quiere que cada pull request las verifique antes de desplegar el bundle. ¿Qué configuración es correcta?",
  o: [
    ["Put pytest files named test_*.py in tests/ and run pytest in the CI pipeline before databricks bundle deploy.", "Correcta. Las funciones puras DataFrame a DataFrame se prueban en CI antes de llegar a ningún workspace."],
    ["Deploy the bundle first and add a final task to the production job that runs the assertions on live data.", "Detecta el error después de desplegar y con datos reales, no antes como pide el requisito."],
    ["Add print statements to the notebooks and review the job output after each deploy.", "No es una prueba automática ni se ejecuta antes del despliegue."],
    ["Name the files tax_test.py and rely on the Databricks workspace to run them when the bundle is validated.", "`bundle validate` solo comprueba la configuración; no ejecuta tests, y pytest busca ficheros `test_*.py`."]],
  k: "Tests con pytest en CI antes del deploy" },
{ d: 1, t: "Testing: transform, assertDataFrameEqual, assertSchemaEqual",
  q: "A unit test intermittently fails on CI. It compares a groupBy result with assertDataFrameEqual(actual, expected, checkRowOrder=True), and the failing runs show the same rows in a different order. What is the minimal correct fix?",
  es: "Una prueba unitaria falla de forma intermitente en CI. Compara el resultado de un groupBy con assertDataFrameEqual(actual, expected, checkRowOrder=True), y las ejecuciones fallidas muestran las mismas filas en otro orden. ¿Cuál es la corrección mínima correcta?",
  o: [
    ["Remove checkRowOrder=True so the default (False) is used, because a groupBy does not guarantee row order.", "Correcta. Tras una agregación el orden no está definido, y la prueba solo debe comparar el contenido."],
    ["Add coalesce(1) to actual so that all rows are in one partition and the order is stable.", "Reducir particiones no define un orden: sigue sin haber garantía sin un orderBy."],
    ["Increase rtol so that small differences between rows are tolerated.", "rtol afecta a valores float, no al orden de las filas."],
    ["Replace it with assertSchemaEqual(actual.schema, expected.schema), which ignores the row order.", "Solo valida el esquema y dejaría de comprobar los valores calculados por el groupBy."]],
  k: "checkRowOrder y orden tras groupBy" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "A telecom team must track user sessions: for each user key it needs custom state, inactivity timers that close the session, and one output record per closed session. Which approach should the team choose?",
  es: "Un equipo de telecomunicaciones debe seguir sesiones de usuario: para cada clave de usuario necesita estado personalizado, temporizadores de inactividad que cierren la sesión y un registro de salida por sesión cerrada. ¿Qué enfoque debe elegir el equipo?",
  o: [
    ["Structured Streaming with arbitrary stateful processing (transformWithState), because the per-key state and timers are custom logic.", "Correcta. El estado personalizado como transformWithState es un caso de Structured Streaming, no del modelo declarativo."],
    ["A Spark Declarative Pipelines materialized view with a GROUP BY on the user key, refreshed in continuous mode.", "Una agregación declarativa no ofrece temporizadores de inactividad ni lógica de cierre por clave."],
    ["A Spark Declarative Pipelines streaming table with an EXPECT constraint that fails the update when a session is inactive.", "Las expectations validan la calidad de los registros; no modelan estado ni temporizadores."],
    ["A Spark Declarative Pipelines AUTO CDC flow with SCD Type 2, which keeps one row per session version.", "AUTO CDC aplica cambios de una fuente de cambios a una tabla; no calcula sesiones con temporizadores."]],
  k: "Estado personalizado: Structured Streaming" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "Three chained notebooks (bronze, silver, gold) run as Structured Streaming queries. A Lakeflow Job orders them, and engineers maintain the checkpoints, retries and restarts by hand. The team wants the platform to take over these duties. What should they do?",
  es: "Tres notebooks encadenados (bronze, silver, gold) se ejecutan como consultas de Structured Streaming. Un Lakeflow Job los ordena y los ingenieros mantienen a mano los checkpoints, los reintentos y los reinicios. El equipo quiere que la plataforma asuma estas tareas. ¿Qué debe hacer?",
  o: [
    ["Rewrite the layers as one Spark Declarative Pipelines pipeline that handles order, checkpoints and retries.", "Correcta. En un pipeline declarativo la plataforma resuelve orden, paralelismo, checkpoints y reintentos."],
    ["Merge the three notebooks into one that runs the queries in sequence and ends with awaitTermination().", "Sigue siendo Structured Streaming imperativo: los checkpoints y reintentos siguen a cargo del equipo."],
    ["Switch the three queries to a continuous trigger, which makes Spark handle the checkpoints automatically.", "El tipo de trigger no traslada a la plataforma el orden entre etapas ni los reintentos."],
    ["Replace the streaming queries with a nightly batch job that overwrites the three tables with spark.read.", "Pierde el procesamiento incremental y el equipo sigue gestionando el orden y los reintentos del job."]],
  k: "SDP automatiza checkpoints, orden y reintentos" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "Files land in cloud storage in bursts about every 6 hours. A Spark Declarative Pipelines pipeline must make the new data available within about 15 minutes of arrival, at the lowest cost. Which design meets this?",
  es: "Los ficheros llegan al almacenamiento cloud en ráfagas cada unas 6 horas. Un pipeline de Spark Declarative Pipelines debe dejar disponibles los datos nuevos en unos 15 minutos desde su llegada, con el menor coste. ¿Qué diseño lo cumple?",
  o: [
    ["A triggered pipeline, run by a Lakeflow Job with a file arrival trigger, so compute runs only when files arrive.", "Correcta. Triggered refresca lo disponible y se detiene; el trigger de llegada de ficheros evita pagar entre ráfagas."],
    ["A continuous pipeline, which keeps the tables fresh as data arrives.", "Cumple la frescura pero mantiene el cómputo activo durante las 6 horas sin datos: no es el menor coste."],
    ["A triggered pipeline on a schedule that runs every minute, so a new burst is always picked up quickly.", "Lanza cientos de ejecuciones sin datos por cada ráfaga; se paga cómputo sin necesidad."],
    ["A Structured Streaming query with trigger(processingTime=\"15 minutes\") in a serverless job.", "En serverless el trigger processingTime no está soportado; se recomienda AvailableNow."]],
  k: "Triggered + file arrival frente a continuous" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "The following pipeline code defines a customer table that must reflect the current state of raw.customers, where rows are updated and deleted. The update fails when it runs. What is the right fix?",
  es: "El siguiente código de pipeline define una tabla de clientes que debe reflejar el estado actual de raw.customers, donde las filas se actualizan y se borran. El update falla al ejecutarse. ¿Cuál es la corrección adecuada?",
  code: `from pyspark import pipelines as dp

@dp.table
def customers_current():
    return spark.readStream.table("raw.customers")`,
  o: [
    ["Use @dp.materialized_view with a batch read, so updates and deletes are reflected.", "Correcta. Una streaming table asume una fuente append-only; para reflejar el estado actual se usa una materialized view."],
    ["Add the skipChangeCommits option to the stream read so the updates and deletes are ignored.", "El update dejaría de fallar, pero la tabla no reflejaría los cambios, que es el requisito."],
    ["Add an @dp.expect_or_fail expectation on the customer key so changed rows are rejected cleanly.", "Las expectations validan datos de entrada; no cambian cómo se lee una fuente con actualizaciones."],
    ["Run a full refresh of the streaming table after every change in the source.", "Es costoso, borra checkpoints y no corrige que el modelo de streaming table no encaja con esa fuente."]],
  k: "Streaming table vs materialized view" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "The following materialized view in a pipeline fails at planning time. Which change fixes it while keeping the same result?",
  es: "La siguiente materialized view de un pipeline falla en la planificación. ¿Qué cambio la corrige manteniendo el mismo resultado?",
  code: `from pyspark import pipelines as dp

@dp.materialized_view
def metrics_wide():
    return (spark.read.table("silver_metrics")
            .groupBy("device_id")
            .pivot("metric")
            .sum("value"))`,
  o: [
    ["Use conditional aggregation, one sum(when(...)) per metric, instead of pivot.", "Correcta. pivot() no está soportado en pipelines porque exige cargar datos para conocer el esquema de salida."],
    ["Change the decorator to @dp.table so the pivot runs as a streaming flow.", "El decorador no cambia la restricción: pivot() tampoco se admite en una streaming table."],
    ["Move the pivot into a pipeline view (@dp.view) that the materialized view reads.", "Una view del pipeline también se evalúa dentro del pipeline, así que la restricción sigue aplicando."],
    ["Add the table property pipelines.pivot.allowed = true to the materialized view.", "Esa propiedad no existe; la restricción de pivot() no se puede activar con una propiedad."]],
  k: "SDP: pivot() no soportado" },
{ d: 1, t: "Structured Streaming vs. Spark Declarative Pipelines",
  q: "A bronze streaming table ingests files that the source system deletes after 30 days. The table holds two years of history. How can the team prevent an accidental full refresh from destroying the history?",
  es: "Una streaming table bronze ingiere ficheros que el sistema de origen borra a los 30 días. La tabla guarda dos años de historial. ¿Cómo puede el equipo evitar que un full refresh accidental destruya el historial?",
  o: [
    ["Set the table property pipelines.reset.allowed = false on the bronze table.", "Correcta. Bloquea el full refresh de esa tabla, que borraría datos y checkpoints y solo reprocesaría lo que la fuente aún conserve."],
    ["Run the pipeline in continuous mode, because a continuous pipeline cannot be fully refreshed.", "El modo de ejecución no impide el full refresh; solo la propiedad de la tabla lo bloquea."],
    ["Add an @dp.expect_or_fail expectation so the update fails when old files are missing.", "Las expectations validan registros procesados, y no impiden que se borren los datos ya almacenados."],
    ["Choose Reset streaming flow checkpoints instead of Full refresh every time a reprocess is needed.", "Es una buena práctica puntual, pero no impide que alguien lance un full refresh por error."]],
  k: "pipelines.reset.allowed = false" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A team has five Lakeflow Jobs created by hand in the UI. They need the same job definitions in dev, staging and prod, kept in git and reviewed in pull requests. Which approach fits best?",
  es: "Un equipo tiene cinco Lakeflow Jobs creados a mano en la UI. Necesitan las mismas definiciones de job en dev, staging y prod, guardadas en git y revisadas en pull requests. ¿Qué enfoque encaja mejor?",
  o: [
    ["Define the jobs as resources in a Declarative Automation Bundle and deploy each target.", "Correcta. Los bundles (o Terraform) son la vía para CI/CD: la definición vive en git y se despliega por entorno."],
    ["Clone each job manually in the UI of every workspace and document the changes in a wiki.", "No hay revisión en pull requests ni garantía de que los entornos queden iguales."],
    ["Run databricks jobs submit with the saved JSON every night in each environment.", "`submit` lanza ejecuciones puntuales que no crean un job guardado, así que no gestiona definiciones."],
    ["Export the job JSON from the UI and paste it into the REST API console of each workspace.", "Es un proceso manual y repetitivo, sin versionado ni despliegue por target."]],
  k: "CI/CD de jobs con bundles" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A nightly job normally takes 3 hours, but sometimes a run lasts past the next night's start. With queueing disabled and max_concurrent_runs at its default, the next night's run is skipped. The next run must wait for the previous one instead of being skipped. What should the engineer do?",
  es: "Un job nocturno suele durar 3 horas, pero a veces una ejecución se alarga más allá del inicio de la noche siguiente. Con la cola desactivada y max_concurrent_runs por defecto, la ejecución de la noche siguiente se omite. La siguiente debe esperar a la anterior en lugar de omitirse. ¿Qué debe hacer el ingeniero?",
  o: [
    ["Enable queueing for the job, so a run that exceeds the concurrency limit waits until the active run finishes.", "Correcta. Sin cola, las ejecuciones que superan el límite se omiten; con cola se encolan."],
    ["Raise max_concurrent_runs to 2 so both runs execute at the same time.", "Las dos ejecuciones se solapan, lo contrario de esperar, y podrían pisarse al escribir en las mismas tablas."],
    ["Replace the schedule with a continuous trigger, which starts a run when the previous one finishes.", "Cambia el comportamiento a ejecución ininterrumpida: ya no hay una por noche, no es lo que se pidió."],
    ["Set max_retries to 1, so the skipped run is retried once the active run ends.", "Los reintentos son para tareas que fallan; una ejecución omitida por concurrencia no es un fallo de tarea."]],
  k: "Cola de ejecuciones y max_concurrent_runs" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "The following retry settings apply to a task. The first attempt starts at 02:00 and fails at 02:05. What is the earliest time the first retry starts?",
  es: "Los siguientes ajustes de reintento se aplican a una tarea. El primer intento empieza a las 02:00 y falla a las 02:05. ¿A qué hora empieza como pronto el primer reintento?",
  code: `{
  "task_key": "load",
  "notebook_task": {"notebook_path": "/Workspace/etl/load"},
  "max_retries": 3,
  "min_retry_interval_millis": 600000,
  "retry_on_timeout": false
}`,
  o: [
    ["02:10, because the interval counts from the start of the failed run to the retry.", "Correcta. 600000 ms son 10 minutos desde las 02:00; el fallo a las 02:05 no desplaza la cuenta."],
    ["02:15, because the interval starts to count when the failed run ends.", "El intervalo se cuenta desde el inicio de la ejecución fallida, no desde su final."],
    ["02:05, because retries start immediately and the interval is only a maximum wait.", "`min_retry_interval_millis` es un mínimo: el reintento no empieza antes de ese intervalo."],
    ["02:00, because with retry_on_timeout set to false the retry replaces the failed run in place.", "retry_on_timeout solo indica si un timeout cuenta como fallo reintentable; no cambia el intervalo."]],
  k: "Intervalo de reintento desde el inicio del fallo" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A serverless job has a Python wheel task that needs requests==2.32.3. The team wants repeatable runs. The task uses the following libraries block and it does not install the dependency. How should it be fixed?",
  es: "Un job serverless tiene una tarea de Python wheel que necesita requests==2.32.3. El equipo quiere ejecuciones repetibles. La tarea usa el siguiente bloque libraries y no instala la dependencia. ¿Cómo se corrige?",
  code: `"tasks": [{
  "task_key": "load",
  "python_wheel_task": {"package_name": "etl", "entry_point": "main"},
  "libraries": [{"pypi": {"package": "requests==2.32.3"}}]
}]`,
  o: [
    ["Add an environment with a pinned environment_version and requests==2.32.3, set via environment_key.", "Correcta. En serverless las tareas Python wheel y script requieren un entorno; fijar environment_version da repetibilidad."],
    ["Keep the libraries block and add a cluster init script that runs pip install requests==2.32.3.", "Serverless no tiene clústeres configurables ni admite init scripts."],
    ["Run the task on a classic all-purpose cluster attached to a cluster policy that preinstalls the package.", "Abandona serverless y usa cómputo interactivo para un job programado; no es el ajuste que pedía la tarea."],
    ["Add %pip install requests==2.32.3 as the first line of the wheel's main module.", "`%pip` es magia de notebooks y no funciona en un módulo Python de una wheel."]],
  k: "Serverless: environment_key y environment_version" },
{ d: 1, t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
  q: "A serverless job is started by a file arrival trigger, and a report must be refreshed within a couple of minutes of each file. The team considers turning off Performance optimized to save DBUs. What is the best advice?",
  es: "Un job serverless se inicia con un trigger de llegada de ficheros y un informe debe refrescarse en un par de minutos desde cada fichero. El equipo considera desactivar Performance optimized para ahorrar DBUs. ¿Cuál es el mejor consejo?",
  o: [
    ["Keep it on, since standard mode typically takes 4 to 6 minutes to start.", "Correcta. El modo estándar es más barato pero con arranque lento; no sirve para cargas sensibles al tiempo."],
    ["Turn it off, because standard mode starts as fast as performance mode and only uses fewer DBUs.", "El modo estándar ahorra DBUs a cambio de un arranque más lento."],
    ["Turn it off and compensate by raising max_concurrent_runs so that the runs start earlier.", "La concurrencia no acorta el tiempo de arranque de cada ejecución."],
    ["Turn on High memory in the notebook, which also speeds up the startup of the serverless compute.", "High memory aumenta la memoria del REPL y consume más DBUs; no acelera el arranque."]],
  k: "Performance optimized frente a modo estándar" },
],
extras: [
{ kind: "boost", d: 1, title: "Structured Streaming stateful", b: [
  "Con varios streams (por ejemplo un join), cada entrada tiene su watermark y Spark usa por defecto el MÍNIMO como watermark global (`spark.sql.streaming.multipleWatermarkPolicy` = `min`). Con `max` baja la latencia pero se descartan datos del stream más lento. Ejemplo: umbrales de 10 y 30 minutos con último evento a las 12:00 dan 11:50 y 11:30, y el global es 11:30.",
  "`dropDuplicatesWithinWatermark([\"event_id\"])` (requiere un watermark) elimina duplicados por una clave aunque el `event_time` difiera entre copias, y el watermark acota el estado. `dropDuplicates` sin watermark guarda estado sin límite, y con `event_time` en la clave no une copias con tiempos distintos."] },
{ kind: "boost", d: 1, title: "Lakeflow Jobs: If/else, For each, task values y cómputo", b: [
  "Si cada elemento del For each es un objeto JSON, `{{input.<clave>}}` accede a uno de sus campos. Ejemplo: con entradas `[{\"region\": \"eu\", \"day\": \"mon\"}]`, el parámetro de la tarea anidada `region` recibe `{{input.region}}`.",
  "High memory (solo tareas de notebook serverless, ajuste `Memory` del panel Environment) sube la memoria del REPL de Python de 16 GB a 32 GB, no la de la sesión de Spark, y consume más DBUs. Sirve para código Python en el driver (por ejemplo pandas), no para acelerar un join de Spark."] },
{ kind: "boost", d: 1, title: "Testing: transform, assertDataFrameEqual, assertSchemaEqual", b: [
  "`assertDataFrameEqual` compara floats con tolerancia por defecto (`rtol=1e-5`, `atol=1e-8`), así que `0.1 + 0.2` (0.30000000000000004) pasa frente a `0.3`. Puedes ajustar `rtol` y `atol`; esos parámetros no afectan al orden de filas, que depende de `checkRowOrder`."] },
{ kind: "boost", d: 1, title: "Structured Streaming vs. Spark Declarative Pipelines", b: [
  "Una streaming table asume una fuente append-only: si la fuente tiene UPDATE o DELETE, el stream falla. La opción `skipChangeCommits` evita el fallo pero IGNORA esos cambios, así que la tabla no refleja el estado actual. Para reflejarlo usa una materialized view (`@dp.materialized_view` con `spark.read.table(...)`).",
  "Si los datos llegan en ráfagas espaciadas, un job con trigger de llegada de ficheros que lance un pipeline en modo triggered paga cómputo solo cuando hay datos; un pipeline continuous mantiene el cómputo activo entre ráfagas. Elige continuous cuando la frescura de segundos o minutos sea constante y el coste no sea el factor principal."] },
{ kind: "boost", d: 1, title: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo", b: [
  "Un job tiene `max_concurrent_runs` = 1 por defecto. Sin cola (queueing), una ejecución que llega con el job ocupado se omite; con la cola activada espera a que termine la activa. Subir `max_concurrent_runs` en cambio permite ejecuciones solapadas, lo que puede chocar si escriben en las mismas tablas."] },
] };
