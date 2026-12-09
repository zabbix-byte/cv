import type { Extra } from "./types";

export const EXTRA_S1: Extra[] = [
  // ───────────────────────── NUEVO 1: Structured Streaming vs. Pipelines ─────────────────────────
  {
    kind: "new",
    d: 1,
    topic: {
      t: "Structured Streaming vs. Spark Declarative Pipelines",
      s: "Lakeflow Spark Declarative Pipelines Structured Streaming ETL approach",
      b: [
        "Structured Streaming es el motor de Spark: tú escribes `readStream` / `writeStream`, eliges el `checkpointLocation`, el trigger, la lógica de estado y cómo se orquesta y reintenta. Control total, responsabilidad total.",
        "Lakeflow Spark Declarative Pipelines (SDP) es un framework DECLARATIVO en SQL y Python: defines datasets (streaming tables, materialized views, views) y flujos (flows); la plataforma resuelve el orden de ejecución, el paralelismo, los checkpoints, los reintentos y la infraestructura.",
        "Orquestación: un pipeline ejecuta los flujos en orden de dependencia con el máximo paralelismo. Con Structured Streaming puro, encadenar varias etapas lo orquestas tú (normalmente con tareas de Lakeflow Jobs).",
        "Reintentos: el pipeline reintenta fallos transitorios a nivel de tarea Spark, de flujo y de pipeline. En Structured Streaming debes configurar el reinicio automático (Lakeflow Jobs: reintentos, o job continuo, que arranca una nueva ejecución tras un fallo con backoff exponencial).",
        "Calidad de datos: las expectations de SDP (`EXPECT`) validan registros y pueden avisar (warn), descartar (drop) o fallar el update. En Structured Streaming lo programas a mano (filtros, cuarentena, asserts).",
        "CDC: `AUTO CDC` (antes APPLY CHANGES) gestiona eventos fuera de orden y SCD tipo 1 y 2 sin código manual de watermark. Con Structured Streaming lo haces con `foreachBatch` + `MERGE`.",
        "Streaming table: procesa cada registro una sola vez (fuente append-only); ideal para ingesta. Materialized view: se recalcula para reflejar el estado actual de la fuente (incremental cuando es posible; el refresco incremental requiere serverless); ideal para agregaciones y joins. View: se evalúa a demanda y no se persiste.",
        "Modos de ejecución del pipeline: triggered (refresca los datos disponibles y se detiene) o continuous (mantiene las tablas frescas conforme llegan datos). El tipo de update por defecto es Refresh; Full refresh borra datos y checkpoints de las streaming tables y reprocesa todo; `pipelines.reset.allowed = false` lo bloquea en una tabla.",
        "Cuándo elegir SDP: ETL por capas (bronze/silver/gold), muchas tablas dependientes, necesidad de expectations, CDC, poco código de operación y mantenimiento automático (predictive optimization en tablas gestionadas por el pipeline).",
        "Cuándo elegir Structured Streaming: lógica de bajo nivel que no encaja en lo declarativo (por ejemplo `foreachBatch` arbitrario, escribir a sinks propios, estado personalizado como `transformWithState`, latencia operativa muy baja con trigger `processingTime` de 0) o un streaming suelto dentro de un job existente.",
        "Restricciones de SDP a recordar: un dataset solo puede ser destino de UNA operación en todos los pipelines (excepción: streaming tables con varios append flows); la función `pivot()` no está soportada; un pipeline solo admite SQL y Python; hasta 1.000 datasets por pipeline.",
        "En producción, un stream de Structured Streaming debe correr como Lakeflow Job o pipeline (no en all-purpose), con un checkpoint por consulta en almacenamiento cloud duradero, sin `awaitTermination()` dentro del job. En serverless solo se admiten los triggers `AvailableNow` y `Once` (se recomienda `AvailableNow`); para streaming continuo en serverless se usa un pipeline en modo continuous.",
      ],
      c: `# Structured Streaming: tú gestionas checkpoint, trigger y orquestación
(spark.readStream.table("bronze_orders")
   .writeStream
   .option("checkpointLocation", "/Volumes/workspace/default/chk/silver_orders")
   .trigger(availableNow=True)
   .toTable("silver_orders"))

# Spark Declarative Pipelines: declaras el resultado, la plataforma opera
from pyspark import pipelines as dp

@dp.table
@dp.expect_or_drop("valid_id", "order_id IS NOT NULL")
def silver_orders():
    return spark.readStream.table("bronze_orders")

@dp.materialized_view
def daily_sales():
    return spark.read.table("silver_orders").groupBy("order_date").sum("amount")`,
      x: [
        "SDP no sustituye a Structured Streaming: está construido sobre él. La pregunta suele ser quién gestiona checkpoints, reintentos y orden de ejecución.",
        "Streaming table = fuente append-only y procesamiento una vez por registro; si la fuente se actualiza o borra filas, usa un materialized view o la opción adecuada, no una streaming table sin más.",
        "Full refresh borra datos y checkpoints y reprocesa: si la fuente ya expiró (retención de Kafka, ficheros borrados), esos datos desaparecen del destino. Hay que bloquearlo con `pipelines.reset.allowed = false` en tablas críticas.",
        "En un job con streaming, `awaitTermination()` impide que Jobs rastree la consulta (métricas de backlog y notificaciones). Úsalo en notebooks interactivos.",
        "Serverless solo admite `Trigger.AvailableNow` y `Trigger.Once` en Structured Streaming; `processingTime` o `continuous` no son para serverless.",
        "Un mismo dataset no puede ser escrito por dos pipelines distintos (salvo append flows a una streaming table).",
      ],
      l: [
        ["Conceptos de Lakeflow Spark Declarative Pipelines", "ldp/concepts"],
        ["Limitaciones de pipelines", "ldp/limitations"],
        ["Updates de un pipeline", "ldp/updates"],
        ["Structured Streaming en producción", "structured-streaming/production"],
      ],
    },
    practice: {
      g: [
        {
          k: "compare",
          t: "Quién se encarga de qué",
          cols: [
            ["Structured Streaming", ["Tú: `checkpointLocation` por consulta", "Tú: orden entre etapas (Lakeflow Jobs)", "Tú: reintentos y reinicio automático", "Tú: calidad de datos y CDC con `foreachBatch` + `MERGE`", "Máximo control del código"]],
            ["Spark Declarative Pipelines", ["Plataforma: checkpoints de cada flujo", "Plataforma: orden y paralelismo por dependencias", "Plataforma: reintentos en tarea, flujo y pipeline", "Expectations y `AUTO CDC` integrados", "Solo SQL y Python, sin DML arbitrario"]],
          ],
          note: "Las dos corren sobre el mismo motor de streaming; cambia cuánto operas tú.",
        },
        {
          k: "table",
          t: "Tipo de dataset según el caso",
          cols: ["Dataset", "Se calcula", "Úsalo para"],
          rows: [
            ["Streaming table", "Cada registro una vez (append-only)", "Ingesta de datos que solo crecen"],
            ["Materialized view", "Se recalcula para reflejar la fuente (incremental si se puede)", "Agregaciones, joins, resultados reutilizados"],
            ["View", "A demanda, sin persistir", "Pasos intermedios"],
          ],
          hl: [0],
        },
        {
          k: "flow",
          t: "Tipos de update de un pipeline",
          n: [["Refresh (por defecto)", "procesa lo nuevo"], ["Full refresh", "borra datos y checkpoints y reprocesa todo"], ["Reset checkpoints", "conserva datos, reprocesa la fuente"], ["Dry run (Preview)", "valida sin materializar"]],
          note: "Full refresh pierde lo que la fuente ya no conserve.",
        },
      ],
      r: [
        {
          q: "Tu equipo mantiene 25 tablas bronze/silver/gold con dependencias, quiere validaciones de calidad con descarte de filas y CDC SCD2, y el mínimo de operación. ¿Qué eliges?",
          o: [
            ["Spark Declarative Pipelines: orden por dependencias, expectations y `AUTO CDC` integrados", "Correcta. Es el caso para el que está pensado SDP."],
            ["Structured Streaming con un notebook por tabla y orquestación manual", "Funciona, pero asumes checkpoints, orden, reintentos y CDC a mano."],
            ["Un job batch que reescribe todas las tablas cada hora", "No aprovecha procesamiento incremental ni expectations declarativas."],
            ["Structured Streaming con `foreachBatch` en cada tabla", "Es justo lo que SDP evita escribiendo `AUTO CDC`."],
          ],
        },
        {
          q: "Necesitas escribir cada micro-batch con lógica arbitraria hacia un sistema externo propio mediante `foreachBatch`. ¿Qué enfoque encaja mejor?",
          o: [
            ["Structured Streaming: da control de bajo nivel sobre cada micro-batch", "Correcta. Lógica arbitraria por batch no es el modelo declarativo."],
            ["Una materialized view", "Una MV define una consulta, no ejecuta código arbitrario por batch."],
            ["Una view de pipeline", "Las views no se persisten ni escriben a sistemas externos."],
            ["Spark Declarative Pipelines con `pivot()`", "`pivot()` ni siquiera está soportado en pipelines."],
          ],
        },
        {
          q: "Un job serverless ejecuta un stream con este trigger y falla al arrancar. ¿Cuál es la causa más probable?",
          code: `(df.writeStream
   .trigger(processingTime="10 seconds")
   .toTable("silver"))`,
          o: [
            ["En serverless solo se admiten `AvailableNow` y `Once`", "Correcta. Para streaming continuo en serverless se recomienda un pipeline en modo continuous."],
            ["Falta `checkpointLocation`, que es obligatorio solo en serverless", "El checkpoint es una buena práctica general; la limitación aquí es el tipo de trigger."],
            ["`toTable` no existe en serverless", "`toTable` funciona; lo que no funciona es el trigger."],
            ["`processingTime` exige un clúster con Photon desactivado", "No es la restricción documentada."],
          ],
        },
        {
          q: "Lanzas un Full refresh sobre una streaming table que ingiere de Kafka con retención de 7 días y la tabla acumulaba 6 meses. ¿Qué ocurre?",
          o: [
            ["Se borran datos y checkpoints y solo se reprocesa lo que Kafka aún conserva: pierdes el resto", "Correcta. Por eso se recomienda `pipelines.reset.allowed = false` en tablas críticas."],
            ["Solo se reprocesa el último día", "Se reprocesa todo lo disponible en la fuente, no solo un día."],
            ["Nada cambia porque las streaming tables no admiten full refresh", "Sí lo admiten; de ahí el peligro."],
            ["Se conservan los datos y solo se reinician los checkpoints", "Eso es la opción Reset streaming flow checkpoints, no Full refresh."],
          ],
        },
        {
          q: "Dos pipelines distintos definen una materialized view con el mismo nombre en el mismo schema. ¿Qué ocurre?",
          o: [
            ["No se permite: un dataset solo puede ser destino de una operación en todos los pipelines", "Correcta. La excepción son las streaming tables con varios append flows."],
            ["Los dos pipelines la actualizan por turnos", "No hay turnos: es una limitación."],
            ["Gana el pipeline con el update más reciente", "No hay lógica de último gana."],
            ["Se crea una versión por pipeline automáticamente", "No se crean versiones paralelas."],
          ],
        },
      ],
      e: {
        code: `# Free Edition, serverless. Structured Streaming con AvailableNow y checkpoint propio.
# Celda 1 (preparación: reinicia el experimento cada vez que la ejecutas)
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.chk")
dbutils.fs.rm("/Volumes/workspace/default/chk/dst_ev", True)
spark.sql("DROP TABLE IF EXISTS workspace.default.dst_ev")
spark.sql("CREATE OR REPLACE TABLE workspace.default.src_ev (id INT)")
spark.sql("INSERT INTO workspace.default.src_ev VALUES (1),(2),(3)")

# Celda 2 (la función y la primera llamada)

def correr():
    (spark.readStream.table("workspace.default.src_ev")
        .writeStream
        .option("checkpointLocation", "/Volumes/workspace/default/chk/dst_ev")
        .trigger(availableNow=True)
        .toTable("workspace.default.dst_ev")
        .awaitTermination())
    print(spark.table("workspace.default.dst_ev").count(), "filas en dst_ev")

correr()`,
        steps: [
          "PREDICE: tras ejecutar las celdas 1 y 2, ¿cuántas filas tendrá `dst_ev`? Ejecuta y compruébalo (esperado: 3).",
          "En una celda nueva ejecuta `spark.sql(\"INSERT INTO workspace.default.src_ev VALUES (4),(5)\")` y luego `correr()`. ¿Cuántas filas hay? El checkpoint recuerda lo ya procesado (esperado: 5).",
          "Rómpelo: ejecuta `dbutils.fs.rm(\"/Volumes/workspace/default/chk/dst_ev\", True)` y llama a `correr()`. Sin checkpoint reprocesa todo y `dst_ev` queda con 10 filas (duplicados): esto es lo que borra un Full refresh en un pipeline.",
          "Rómpelo otra vez: copia la función `correr` con otro nombre, cambia `availableNow=True` por `processingTime=\"5 seconds\"` y llámala. En serverless debe fallar con un error de trigger no soportado; léelo.",
          "Opcional, para ver la versión declarativa (un pipeline activo por tipo; si ya tienes uno, bórralo antes): Jobs & Pipelines > Create > ETL pipeline, catálogo `workspace` y esquema `default`, fichero Python con `from pyspark import pipelines as dp` y `@dp.table def dst_dp(): return spark.readStream.table(\"workspace.default.src_ev\")`. Ejecútalo y compara: aquí no escribes checkpoint ni trigger.",
          "Limpia (celda `%sql` o `spark.sql(...)`): `DROP TABLE workspace.default.src_ev`, `DROP TABLE workspace.default.dst_ev` y `DROP VOLUME workspace.default.chk`; si creaste el pipeline, bórralo desde la UI.",
        ],
      },
    },
  },

  // ───────────────────────── NUEVO 2: Lakeflow Jobs ─────────────────────────
  {
    kind: "new",
    d: 1,
    topic: {
      t: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
      s: "Lakeflow Jobs serverless performance optimized retries automate API CLI",
      b: [
        "Un job es el recurso principal para coordinar, programar y ejecutar trabajo. Sus tareas y dependencias forman un DAG (vista Graph). Una tarea es una unidad de trabajo (notebook, Python script, Python wheel, pipeline, dbt, JAR, SQL, etc.). Un trigger inicia una ejecución.",
        "Tres vías para crear y gestionar jobs: UI (Jobs & Pipelines), CLI/SDKs/REST API y, para CI/CD, Declarative Automation Bundles o el provider de Terraform. La CLI envuelve la REST API: `databricks jobs get` equivale a `GET /api/2.2/jobs/get`.",
        "CLI: `databricks jobs create --json @job.json` crea un job guardado; `databricks jobs run-now` ejecuta un job guardado; `databricks jobs submit` lanza una ejecución puntual que NO se guarda y no aparece en la UI.",
        "Como un `submit` no está guardado, no puede auto-optimizarse en serverless tras un fallo (sin reintentos automáticos). Para trabajo recurrente usa un job guardado.",
        "Triggers: scheduled (cron Quartz con `quartz_cron_expression`, `timezone_id`, `pause_status`), table update, file arrival (ubicación de almacenamiento de Unity Catalog), continuous (nueva ejecución cuando acaba o falla la anterior), manual y, en Beta, model update y job completion. Un trigger continuo no se combina con otros; los triggers se pausan por separado.",
        "Concurrencia: por defecto solo una ejecución activa por job (`max_concurrent_runs`, ampliable en Advanced settings). Sin cola (queueing) las ejecuciones que superan el límite se saltan.",
        "Límites del workspace: 2.000 ejecuciones de tareas concurrentes (si no, `429 Too Many Requests`), 10.000 jobs creados por hora, 12.000 jobs guardados, 1.000 tareas por job.",
        "Cómputo: serverless es el predeterminado para tareas de notebook, Python script, dbt, Python wheel y JAR, y Databricks lo recomienda para todas las tareas; puedes fijar otro tipo de cómputo por tarea si un tipo de tarea no lo soporta. Autoscaling y Photon van activados automáticamente. Requiere Unity Catalog y standard access mode.",
        "Performance mode (jobs serverless): por defecto está activado `Performance optimized` (arranque rápido, pensado para cargas interactivas y sensibles al tiempo). Si lo desactivas (panel Job details) pasas al modo estándar: arranque típico de 4 a 6 minutos pero menos DBUs, es decir, más barato. Solo se puede cambiar si el job tiene al menos una tarea serverless.",
        "Auto-optimization serverless: activada por defecto, optimiza el cómputo y reintenta tareas fallidas. Para desactivarla (por ejemplo en jobs que deben ejecutarse como máximo una vez, no idempotentes) se desmarca `Enable serverless auto-optimization (may include additional retries)` en el diálogo Retry Policy. Databricks aconseja dejarla activa en cargas críticas.",
        "Retry policy manual: en los ajustes avanzados de la tarea, el icono + junto a Retries. El intervalo se mide en milisegundos desde el INICIO de la ejecución fallida hasta el inicio del reintento. En la API: `max_retries`, `min_retry_interval_millis`, `retry_on_timeout`. Si defines Timeout y Retries, el timeout se aplica a cada reintento. Por defecto, en la mayoría de configuraciones las tareas fallidas no se reintentan.",
        "Entornos y dependencias en serverless: se configuran con environments; para ejecuciones repetibles fija `environment_version`. Sin fijarla, un job usa la versión disponible al crearlo y la conserva. Notebook tasks pueden usar `Notebook Environment` o un entorno a nivel de job (que también anula el de notebooks llamados con `dbutils.notebook.run()`); las tareas Python script y Python wheel requieren un entorno.",
        "High memory (Public Preview): solo para tareas de notebook, con el ajuste `Memory` en el panel Environment del notebook. Standard son 16 GB y High 32 GB de memoria del REPL (no de la sesión Spark) y High consume más DBUs.",
      ],
      c: `# job.json  ->  databricks jobs create --json @job.json
{
  "name": "nightly-etl",
  "max_concurrent_runs": 1,
  "schedule": {
    "quartz_cron_expression": "0 0 2 * * ?",
    "timezone_id": "UTC",
    "pause_status": "UNPAUSED"
  },
  "environments": [
    {"environment_key": "default",
     "spec": {"environment_version": "3", "dependencies": ["requests==2.32.3"]}}
  ],
  "tasks": [
    {
      "task_key": "load",
      "environment_key": "default",
      "notebook_task": {"notebook_path": "/Workspace/etl/load"},
      "max_retries": 2,
      "min_retry_interval_millis": 60000,
      "retry_on_timeout": false
    }
  ]
}
# Después:  databricks jobs run-now <job_id>`,
      x: [
        "`jobs submit` NO guarda el job: no aparece en la UI y no se auto-optimiza. `jobs create` + `run-now` sí.",
        "Performance optimized está activado por defecto; desactivarlo ahorra DBUs pero el arranque pasa a unos 4 a 6 minutos.",
        "Para un job no idempotente que no debe repetirse, desactiva la auto-optimization serverless (reintentos adicionales) en el Retry Policy.",
        "El intervalo de reintento se cuenta desde el inicio de la ejecución fallida, no desde su final.",
        "`libraries` en una tarea serverless no sirve: las tareas Python script y wheel necesitan un `environment_key`. Fija `environment_version` para repetibilidad.",
        "High memory afecta a la memoria del REPL (16 GB a 32 GB), no a la sesión de Spark, y solo aplica a notebooks.",
        "Un trigger continuo no se puede combinar con otro trigger. Para CI/CD usa bundles o Terraform, no scripts sueltos de la UI.",
      ],
      l: [
        ["Lakeflow Jobs", "jobs/"],
        ["Automatizar jobs (API, CLI)", "jobs/automate"],
        ["Jobs serverless", "jobs/run-serverless-jobs"],
        ["Triggers", "jobs/triggers"],
        ["Dependencias serverless", "compute/serverless/dependencies"],
      ],
    },
    practice: {
      g: [
        {
          k: "flow",
          t: "Del JSON a una ejecución",
          n: [["jobs create --json", "crea el job guardado"], ["Trigger", "schedule, file arrival, table update..."], ["Run", "arranca el DAG"], ["Task + retry policy", "reintenta si falla"], ["Resultado", "visible en la UI"]],
          note: "`jobs submit` se salta el guardado: ejecución puntual, sin UI ni auto-optimization.",
        },
        {
          k: "compare",
          t: "Performance mode en jobs serverless",
          cols: [
            ["Performance optimized (por defecto)", ["Arranque rápido", "Para cargas interactivas o sensibles al tiempo", "Más DBUs"]],
            ["Estándar (lo desmarcas en Job details)", ["Arranque típico de 4 a 6 minutos", "Menos DBUs, más barato", "Para cargas programadas sin prisa"]],
          ],
          note: "Solo editable si el job tiene al menos una tarea serverless.",
        },
        {
          k: "table",
          t: "Reintentos: qué decide cada ajuste",
          cols: ["Ajuste", "Efecto"],
          rows: [
            ["`max_retries`", "Número de reintentos de la tarea"],
            ["`min_retry_interval_millis`", "Espera desde el inicio del intento fallido"],
            ["`retry_on_timeout`", "Si un timeout cuenta como fallo reintentable"],
            ["Serverless auto-optimization", "Reintentos adicionales automáticos; desactivable"],
          ],
          hl: [3],
        },
      ],
      r: [
        {
          q: "Un job serverless inserta pagos en una tabla y NO es idempotente: una segunda ejecución duplicaría cobros. ¿Qué haces con los reintentos?",
          o: [
            ["Desactivar la serverless auto-optimization (reintentos adicionales) en el Retry Policy de la tarea", "Correcta. Está activada por defecto y puede reintentar tareas fallidas."],
            ["Subir `max_retries` a 5 para asegurar que termina", "Más reintentos aumentan el riesgo de duplicados."],
            ["Cambiar a performance optimized", "El modo de rendimiento no controla los reintentos."],
            ["Usar `jobs submit` para que reintente mejor", "Un submit no se auto-optimiza, pero no es el mecanismo correcto de control."],
          ],
        },
        {
          q: "Un job nocturno no es urgente y quieres reducir su coste en serverless. ¿Qué ajustas?",
          o: [
            ["Desmarcar `Performance optimized` en Job details (modo estándar, menos DBUs)", "Correcta. A cambio el arranque tarda típicamente 4 a 6 minutos."],
            ["Activar High memory en el notebook", "High memory consume más DBUs."],
            ["Activar Photon manualmente", "Photon ya se activa de forma automática en serverless."],
            ["Aumentar `max_concurrent_runs`", "Eso afecta a concurrencia, no al coste por ejecución."],
          ],
        },
        {
          q: "Desde CI ejecutas `databricks jobs submit --json @run.json` cada noche y notas que no ves el job en la UI ni se reintenta tras fallos. ¿Por qué?",
          o: [
            ["`submit` es una ejecución puntual que no se guarda ni se auto-optimiza", "Correcta. Para trabajo recurrente usa `jobs create` y `run-now` (o un bundle)."],
            ["Falta permiso de CAN VIEW en el job", "No hay job guardado sobre el que dar permisos."],
            ["La CLI oculta los jobs de CI", "No existe ese comportamiento."],
            ["Hay que usar la API 1.2", "Las versiones de la API no explican esto."],
          ],
        },
        {
          q: "Una tarea de notebook falla por falta de memoria al cargar un dataset grande en el REPL de Python. ¿Qué opción es la adecuada en serverless?",
          o: [
            ["Ajustar `Memory` a High en el panel Environment del notebook (32 GB de REPL; Preview)", "Correcta. Solo aplica a tareas de notebook y consume más DBUs."],
            ["Añadir workers en la compute policy", "Serverless no usa compute policies ni clústeres configurables."],
            ["Subir `spark.driver.memory` en un init script", "Serverless no admite init scripts."],
            ["Activar Performance optimized", "No cambia la memoria disponible."],
          ],
        },
        {
          q: "Quieres que un job se dispare cuando lleguen ficheros nuevos a una ubicación de almacenamiento y también cada noche. Además has marcado un trigger continuo. ¿Qué problema hay?",
          o: [
            ["Un trigger continuo no puede combinarse con otros triggers; además varios triggers son Beta", "Correcta. Se permiten hasta cinco triggers (Beta) pero el continuo va solo."],
            ["Los triggers de file arrival no existen", "Sí existen (ubicaciones de almacenamiento de Unity Catalog)."],
            ["Solo se admite un cron por workspace", "No existe ese límite."],
            ["El trigger continuo ignora `max_concurrent_runs`, pero eso es todo", "El problema es la combinación no permitida."],
          ],
        },
      ],
      e: {
        code: `# Notebook para una tarea de job. Falla siempre para que veas los reintentos.
import time
print("intento a las", time.strftime("%H:%M:%S"))
raise Exception("fallo a propósito")`,
        steps: [
          "Guarda este código como notebook en tu workspace de Free Edition (solo hay serverless).",
          "Jobs & Pipelines > Create > Job. Añade una tarea de notebook con este notebook. PREDICE: ¿cuántos intentos verás si no tocas los reintentos?",
          "Ejecuta con Run now y mira la vista de la ejecución. Compara con tu predicción.",
          "En la tarea, abre Retries (+) y pon 2 reintentos con un intervalo corto. Ejecuta y observa los intentos y la hora de cada uno (el intervalo cuenta desde el inicio del fallo).",
          "Abre el Retry Policy y desmarca `Enable serverless auto-optimization (may include additional retries)`. Ejecuta otra vez y observa si cambia el número de intentos.",
          "En Job details desmarca `Performance optimized`, ejecuta y compara el tiempo de arranque con el modo anterior.",
          "Si tienes la CLI configurada contra tu workspace, corre `databricks jobs list` y `databricks jobs run-now <id>`; si no, omite este paso (no está verificado que Free Edition dé acceso a CLI o API).",
          "Limpia: borra el job y el notebook.",
        ],
      },
    },
  },

  // ───────────────────────── BOOST: Dependencias ─────────────────────────
  {
    kind: "boost",
    d: 1,
    title: "Dependencias: PyPI, wheels y serverless",
    b: [
      "Formatos que acepta el entorno serverless de notebook: cualquier línea válida de `requirements.txt` (PyPI con versión), wheels y proyectos Python (carpeta con `pyproject.toml` o `setup.py`) en `/Workspace/...` o en volúmenes `/Volumes/<catalog>/<schema>/<volume>/...`. Un archivo fuente comprimido (sdist `.tar.gz`) no figura explícitamente en la documentación de serverless: la vía documentada es el wheel o el directorio de proyecto; verifica un sdist antes de depender de él.",
      "Pipelines: las dependencias van en `Settings` > `Pipeline environment` > `Edit environment` > `Add dependency` (por ejemplo `simplejson==3.19.*`) o una ruta a un wheel en un volumen, por ejemplo `/Volumes/mi_catalogo/mi_schema/mi_volumen/paquete-1.0-py3-none-any.whl`. Esto sirve a TODOS los ficheros fuente del pipeline y permite reutilizar librerías en caché entre ejecuciones.",
      "Pipelines no soportan `dbutils.library.restartPython()`; no se instalan librerías JVM (comportamiento impredecible); en pipelines serverless no hay init scripts. El entorno del pipeline puede fijar una versión (Beta) para que Python y las librerías preinstaladas no cambien con las actualizaciones del runtime.",
      "Bundles: en `libraries` de una tarea clásica caben `whl`, `jar`, `pypi` (`package`, y `repo` opcional), `maven` y `requirements`. Para un pipeline con `pyproject.toml`, añade `environment.dependencies` con `--editable ${workspace.file_path}`. Para construir el wheel con uv: `artifacts` con `type: whl` y `build: uv build --wheel`.",
      "Síntoma: `ModuleNotFoundError` en una tarea serverless con `libraries:` → la dependencia no se declaró en un `environment` con `environment_key`. Arreglo: moverla a `environments[].spec.dependencies`.",
      "Síntoma: error de sesión al aplicar el entorno tras añadir una librería → instalaste PySpark (o algo que lo arrastra). Quítala y haz `Reset to defaults` (flecha junto a Apply). No instales PySpark en serverless.",
      "Síntoma: el wheel nativo funciona en una ejecución y falla en otra → cambió la arquitectura (`aarch64` o `x86_64`). Usa wheels puros (`py3-none-any`) o ambas variantes con marcador `platform_machine`.",
      "Síntoma: no se descarga un paquete de un repositorio privado → las dependencias se resuelven ANTES de ejecutar código y serverless ignora los ajustes de proxy del runtime. Usa `index-url` o `extra-index-url` en el spec, o pide al admin un repositorio de paquetes por defecto.",
      "Síntoma: cambias el código de tu paquete propio y el job sigue con el anterior → el entorno está en caché. Sube la versión del paquete; para reinstalar todo usa `Reset to defaults` (empezar una sesión nueva no limpia la caché).",
      "Conflictos de versiones: fija versiones exactas, revisa el log en `pip logs` (panel Environment, abajo) y la pestaña `Installed`. Un entorno a nivel de job anula el de los notebooks que llame `dbutils.notebook.run()`. Un error de dependencias con la API no falla al crear el job, falla en tiempo de ejecución.",
      "Compatibilidad: el entorno debe coincidir con el tipo de cómputo (CPU o GPU); un acelerador a nivel de job exige un entorno base a nivel de job.",
    ],
    x: [
      "En pipelines las dependencias se declaran en el `Pipeline environment`, no con `dbutils.library.restartPython()` ni con init scripts (serverless).",
      "Instalar PySpark en serverless rompe la sesión: es un error clásico de conflicto de dependencias.",
      "Un `wheel` con código nativo de una sola arquitectura puede fallar de forma intermitente en serverless.",
      "Las dependencias se resuelven antes de ejecutar tu código: no puedes arreglar un `index-url` desde una celda.",
    ],
    r: [
      {
        q: "Tu pipeline serverless de Lakeflow necesita un wheel interno guardado en un volumen. ¿Dónde y cómo lo declaras?",
        o: [
          ["En Settings > Pipeline environment > Edit environment > Add dependency con la ruta `/Volumes/...whl`", "Correcta. Aplica a todos los ficheros del pipeline y se cachea entre ejecuciones."],
          ["Con `%pip install` y `dbutils.library.restartPython()` al inicio del notebook", "Los pipelines no soportan `restartPython()`; se declara en el environment."],
          ["Con un init script en el pipeline", "Serverless no admite init scripts."],
          ["En la compute policy del pipeline", "No es la vía para dependencias."],
        ],
      },
      {
        q: "Añadiste `pyspark==3.5.0` a tu entorno serverless y el notebook ya no arranca la sesión. ¿Qué haces?",
        o: [
          ["Quitar la dependencia y hacer Reset to defaults del entorno", "Correcta. No debe instalarse PySpark ni librerías que lo arrastren."],
          ["Fijar `pyspark==3.5.1`", "El problema no es la versión: es instalarlo."],
          ["Reiniciar el clúster", "Serverless no tiene clúster del usuario que reiniciar."],
          ["Cambiar a x86", "La arquitectura no es la causa."],
        ],
      },
      {
        q: "Un job de bundle usa un paquete propio y tras desplegar una corrección sigue ejecutándose el comportamiento antiguo. Compilaste el wheel con la misma versión. ¿Por qué?",
        o: [
          ["El entorno está en caché y la versión no cambió: sube la versión del paquete (o Reset to defaults)", "Correcta. Si cambias la implementación de un paquete propio, cambia su versión."],
          ["Los wheels de bundles no se pueden actualizar", "Se pueden; el problema es la caché."],
          ["`bundle deploy` no sube artefactos", "Sí los sube."],
          ["Falta `bundle run --refresh`", "Esa opción no existe en este contexto."],
        ],
      },
      {
        q: "Tu job serverless no consigue descargar un paquete de un repositorio PyPI privado, aunque funciona en tu portátil con un proxy. ¿Qué haces?",
        o: [
          ["Declarar `index-url` o `extra-index-url` en las dependencias, o pedir al admin un repositorio por defecto", "Correcta. Se resuelve antes de ejecutar código y serverless ignora los ajustes de proxy."],
          ["Configurar el proxy con `os.environ` en la primera celda", "El código no puede cambiar cómo se resuelven las dependencias."],
          ["Usar un init script que configure pip", "Serverless no admite init scripts."],
          ["Cambiar a `libraries` con `pypi`", "`libraries` no es para serverless."],
        ],
      },
    ],
    g: [
      {
        k: "table",
        t: "Síntoma y arreglo",
        cols: ["Síntoma", "Causa probable", "Arreglo"],
        rows: [
          ["`ModuleNotFoundError` en serverless", "Declarado en `libraries`", "`environments` + `environment_key`"],
          ["Sesión no arranca tras añadir paquete", "PySpark instalado", "Quitarlo y Reset to defaults"],
          ["Falla a ratos con wheel nativo", "Arquitectura distinta", "Wheel puro o ambas variantes"],
          ["No descarga de repo privado", "Proxy ignorado", "`index-url` o repo por defecto"],
          ["Código antiguo tras cambiar el paquete", "Entorno en caché", "Subir versión o Reset"],
        ],
        hl: [1],
      },
    ],
  },

  // ───────────────────────── BOOST: Bundles ─────────────────────────
  {
    kind: "boost",
    d: 1,
    title: "Declarative Automation Bundles (databricks.yml)",
    b: [
      "`include` es una lista de rutas o globs de ficheros YAML adicionales: el `databricks.yml` raíz se queda corto (`bundle`, `include`, `targets`) y cada job o pipeline vive en su fichero en `resources/` (por ejemplo `include: - resources/*.yml`). Las claves de cada tipo de recurso (`jobs`, `pipelines`, `schemas`, `volumes`...) tienen nombre único.",
      "Estructura escalable: `src/<paquete>/` (código Python importable, con `pyproject.toml`), `resources/` (un YAML por job o pipeline), `tests/` (pytest unitarios del paquete), `databricks.yml` y, si usas Python para los recursos, un `resources/__init__.py` con `load_resources`.",
      "Código modular: empaqueta la lógica en un wheel (`artifacts` con `type: whl` y `build: uv build --wheel`) y las tareas la usan con `python_wheel_task`; los notebooks y los ficheros de job quedan finos. Así los tests de CI importan el mismo paquete que se despliega.",
      "Los targets sobrescriben ajustes de nivel superior (`workspace`, `resources`, `sync`, `variables`, `run_as`); solo uno puede tener `default: true`. Lo que no se sobrescribe cae al valor global.",
      "`sync` (`include`, `exclude`, `paths`) controla qué ficheros se suben al workspace; útil para no subir `tests/` ni cachés, o para sincronizar carpetas fuera de la raíz del bundle.",
      "Resources en Python (soporte Python, CLI 0.275.0 o superior, `databricks bundle init pydabs`): la sección `python` define `venv_path`, `resources` (`modulo:funcion`) y `mutators`. `load_resources` carga los ficheros del paquete `resources` y permite generar recursos en un bucle (un job por país). Los mutators (`@job_mutator`) modifican recursos YAML o Python y abortan el despliegue si lanzan una excepción.",
      "Patrón CI/CD: en el pipeline de CI ejecuta `pytest`, `databricks bundle validate -t <target>`, `databricks bundle deploy -t <target>` y, si procede, `databricks bundle run`. Usa un service principal en el target de producción con `mode: production`.",
    ],
    x: [
      "Un fichero YAML en `resources/` solo cuenta si lo cubre `include`; si no, el recurso no se despliega.",
      "Los resources en Python conviven con los de YAML; los mutators pueden cambiar ambos.",
      "`tests/` se ejecuta en CI, no en el workspace: usa `sync.exclude` si no quieres subirlo.",
    ],
    r: [
      {
        q: "Creaste `resources/etl_job.yml` con un job nuevo, pero `bundle deploy` no lo despliega. El `databricks.yml` raíz solo tiene `bundle`, `targets` y `variables`. ¿Cuál es la causa más probable?",
        o: [
          ["Falta un `include` que cubra `resources/*.yml`", "Correcta. Los YAML adicionales se cargan solo si `include` los referencia."],
          ["Los jobs solo se definen en el `databricks.yml` raíz", "Se pueden repartir en ficheros adicionales con `include`."],
          ["Hay que ejecutar `bundle init` otra vez", "`init` crea la plantilla; no registra ficheros."],
          ["Falta `mode: production`", "El modo no afecta a qué ficheros se cargan."],
        ],
      },
      {
        q: "Quieres que el equipo reutilice la lógica ETL en varios jobs y la pruebe en CI con pytest. ¿Cómo estructuras el bundle?",
        o: [
          ["Paquete en `src/` con `pyproject.toml`, wheel en `artifacts` (`uv build --wheel`), tareas `python_wheel_task` y `tests/` con pytest", "Correcta. El mismo paquete se prueba en CI y se despliega."],
          ["Copiar el código en cada notebook de `resources/`", "Duplica lógica y no se puede testear como paquete."],
          ["Un único notebook enorme con todas las funciones", "No es modular ni testeable."],
          ["Subir el código como librería de clúster", "En serverless no hay librerías de clúster."],
        ],
      },
      {
        q: "Necesitas generar un job por cada país de una lista, sin repetir YAML. ¿Qué ofrece el soporte Python de bundles?",
        o: [
          ["`load_resources` con `resources.add_resource(...)` en un bucle, declarado en la sección `python`", "Correcta. Los recursos Python conviven con los YAML."],
          ["Una variable de tipo lista en `targets`", "Las variables no generan recursos."],
          ["Repetir el `include` por país", "`include` carga ficheros, no genera recursos."],
          ["Un mutator que borre jobs", "Los mutators modifican recursos existentes."],
        ],
      },
    ],
    g: [
      {
        k: "tree",
        t: "Proyecto de bundle escalable",
        n: [
          [0, "mi_proyecto/"],
          [1, "databricks.yml", "bundle, include, variables, targets"],
          [1, "pyproject.toml", "metadatos del paquete y dependencias"],
          [1, "src/mi_paquete/", "código Python modular"],
          [1, "resources/", "un YAML (o .py) por job o pipeline"],
          [1, "tests/", "pytest en CI"],
        ],
        note: "`include: - resources/*.yml` conecta resources/ con el bundle.",
      },
    ],
    steps: [
      "Si tienes la CLI (no necesaria en Free Edition), ejecuta `databricks bundle init` y compara la estructura generada con este árbol; si no, lee la plantilla en la documentación.",
    ],
  },
];
