import type { Extra } from "./types";

// S4 boost (alerts + Jobs/pipelines monitoring via UI, API, CLI, SDK) and a new S9 topic (dimensional modeling).
export const EXTRA_S4S9: Extra[] = [
{
kind: "boost",
d: 4,
title: "Alertas y monitorización programática",
b: [
"Definición de una alerta SQL (se crea en Alerts > Create Alert): la alerta posee su propia consulta (no reutiliza consultas guardadas), se ejecuta en un SQL warehouse que eliges en el selector de compute, y tiene condición, notificaciones y programación.",
"Condición: `Value to check` (una agregación como Sum o Average sobre todas las filas de una columna, o el primer valor de la columna), `Column`, `Operator` (por ejemplo `>`) y `Threshold` (por defecto `Static value`). El botón `Test condition` prueba si dispararía con los datos actuales. La condición se evalúa sobre el resultado de la consulta, así que la consulta debe devolver ya el indicador que quieres vigilar (un ratio, un conteo, un porcentaje).",
"Estados de las alertas nuevas: `OK`, `TRIGGERED` y `ERROR`. `UNKNOWN` solo existía en las alertas legacy. Un resultado sin filas se configura en Advanced settings con `Empty result state`.",
"Notificaciones: eliges usuarios o destinos de notificación. Se puede fijar una frecuencia de repetición (sigue avisando hasta que vuelve a `OK`) y activar `Notify on OK` en Advanced settings. El asunto y el cuerpo se personalizan con plantillas con variables como `{{ALERT_NAME}}`, `{{ALERT_STATUS}}`, `{{ALERT_THRESHOLD}}` y `{{QUERY_RESULT_TABLE}}` (el HTML solo se renderiza en destinos de email).",
"Programación: `Edit schedule` (intervalo y minuto de inicio) o sintaxis cron Quartz con `Show cron syntax`. Cada workspace admite 250 ejecuciones de alertas activas a la vez y, si se alcanza el límite, las ejecuciones programadas se omiten: escalona las programaciones.",
"Qué vigilar y de dónde sale cada señal: coste y uso en `system.billing.usage` (con `list_prices`); salud de jobs en `system.lakeflow.job_run_timeline`; salud de consultas y warehouses en `system.query.history`; auditoría y seguridad en `system.access.audit`; anomalías de calidad de datos en `system.data_quality_monitoring.table_results` (anomaly detection de Data Quality Monitoring: frescura y completitud por tabla; por defecto solo los account admins acceden a esta tabla y pueden dar permisos); calidad con expectativas en el event log del pipeline; KPIs de negocio consultando una metric view con `MEASURE(...)`. En todos los casos el patrón es el mismo: una consulta que devuelve un número y una condición sobre él.",
"Anomaly detection tiene sus propias alertas: se activan en el diálogo `Data Quality Monitoring` del esquema (opción `Alerts`) o desde la UI de resultados, sin escribir consulta. Estados de salud: `Healthy`, `Unhealthy`, `Training`, `Error`, `Excluded` y `Not enabled`. Si prefieres control total, consulta `table_results` desde una alerta SQL.",
"Ramificación en Lakeflow Jobs: una tarea de tipo `SQL` con `SQL task` = `Alert` evalúa una alerta existente dentro del job (requiere al menos CAN RUN sobre la alerta y un warehouse serverless o pro; las alertas legacy no valen). Su estado como tarea es `Succeeded` si la evaluación terminó, se haya disparado la condición o no, y `Failed` si hubo un error (warehouse inaccesible, error de SQL). Por eso `Run if` por sí solo no distingue OK de TRIGGERED.",
"Ramificar con una alerta: la tarea de alerta expone su estado como dynamic value reference `{{tasks.<tarea_alerta>.output.alert_state}}`, con valor `UNKNOWN`, `OK` o `TRIGGERED`. Una If/else lo compara (por ejemplo `== TRIGGERED`) y solo corre la rama true o la false. Otras referencias de salida de tareas SQL: `{{tasks.<tarea>.output.first_row.<columna>}}` y `output.rows` (máximo 1.000 filas y 48 KB; `rows` puede ser la entrada de un For each). Para tareas de notebook se usa un task value: `{{tasks.<tarea>.values.<clave>}}`.",
"La tarea de alerta admite `parameters` (pares clave-valor que sustituyen los parámetros de la alerta antes de ejecutar la consulta; valores escalares, pueden ser `{{job.parameters.<nombre>}}`), se evalúa con independencia de la programación propia de la alerta y admite sus propios reintentos, umbral de duración y notificaciones (inicio, fin, fallo).",
"Monitorización de jobs en la UI: la pestaña Runs global lista ejecuciones recientes (incluidas las lanzadas por orquestadores externos) con duración, estado y código de error, y muestra los gráficos `Finished runs count` y `Top 5 error types`. La pestaña Runs de un job tiene vista de matriz (fila `Run total duration` y fila `Tasks` coloreadas por resultado) y de lista. El detalle de una ejecución ofrece vistas Graph, Timeline y List, y por tarea: código, cluster, query history, logs y métricas. Si una ejecución supera el tiempo esperado configurado se muestra un aviso. El historial de ejecuciones se conserva 60 días: para más tiempo usa las system tables.",
"Estados que ves en la UI: Queued, Pending, Running, Skipped, Succeeded, Succeeded with failures, Failed, Timed Out, Canceling y Canceled. En la API cada ejecución tiene `life_cycle_state` (PENDING, RUNNING, TERMINATING, TERMINATED, SKIPPED, INTERNAL_ERROR, BLOCKED, WAITING_FOR_RETRY, QUEUED) y `result_state`, que solo se informa cuando el ciclo de vida es terminal (SUCCESS, FAILED, TIMEDOUT, CANCELED, UPSTREAM_FAILED, UPSTREAM_CANCELED, EXCLUDED, SUCCESS_WITH_FAILURES, DISABLED, MAXIMUM_CONCURRENT_RUNS_REACHED). `termination_details` (`type` y `code`) explica por qué terminó.",
"API de Jobs: `GET /api/2.2/jobs/runs/list` filtra por `job_id`, `active_only` (QUEUED, PENDING, RUNNING, TERMINATING), `completed_only` (no se puede combinar con active_only), `start_time_from` y `start_time_to` (milisegundos UTC), `run_type` y `expand_tasks` (incluye tareas y cluster; en la 2.2 solo los primeros 100 elementos). Pagina con `next_page_token`. `GET /api/2.2/jobs/runs/get` devuelve una ejecución: `include_history` añade el historial de reparaciones e `include_resolved_values` los parámetros ya resueltos. El campo `state` está obsoleto a favor de `status`.",
"Duración y rendimiento por API: el objeto Run trae marcas de inicio y fin y duraciones en milisegundos (preparación del cluster, ejecución, limpieza y total). Para tendencias de muchas ejecuciones es mejor `system.lakeflow.job_run_timeline` (ya visto) que recorrer la API.",
"Pipelines por API: `GET /api/2.0/pipelines/{pipeline_id}/updates` lista las actualizaciones, `.../updates/{update_id}` obtiene una y `GET /api/2.0/pipelines/{pipeline_id}/events` devuelve los eventos del pipeline. En la CLI son `databricks pipelines list-updates`, `get-update` y `list-pipeline-events`; para jobs, `databricks jobs list-runs`, `get-run` y `get-run-output`. El SDK de Python los expone en `w.jobs` y `w.pipelines`."
],
x: [
"Confundir el estado de la tarea de alerta con el de la alerta: la tarea sale `Succeeded` aunque la alerta esté en TRIGGERED. Solo `Failed` indica error de evaluación.",
"Una alerta nueva no reutiliza una consulta guardada: tiene su propia consulta. `UNKNOWN` ya no existe en las nuevas (solo OK, TRIGGERED, ERROR).",
"Una alerta compara un valor de la consulta con un umbral: si la consulta devuelve miles de filas sin agregar, la condición mira la primera o una agregación (Sum, Average...), no 'alguna fila'.",
"`result_state` es NULL/ausente mientras la ejecución no ha terminado: filtra por `life_cycle_state = TERMINATED` antes de interpretarlo.",
"`active_only` y `completed_only` no se pueden activar a la vez.",
"La tabla de resultados de anomaly detection es `system.data_quality_monitoring.table_results` y por defecto solo la ven los account admins: sin permiso, la alerta SQL falla con error de acceso.",
"El historial de ejecuciones de la UI dura 60 días: un análisis anual necesita system tables."
],
g: [
{ k: "flow", t: "Ramificar un job según una alerta", n: [["Tarea SQL: Alert", "evalúa la alerta; estado Succeeded o Failed"], ["Estado de la alerta", "OK, TRIGGERED o ERROR (valor de salida, verifícalo en una prueba)"], ["If/else", "compara el valor con `\"TRIGGERED\"`"], ["Rama true", "notebook de diagnóstico y aviso"], ["Rama false", "continúa con el reporting normal"]], note: "Patrón alternativo siempre válido: una tarea calcula el indicador, lo publica como task value y el If/else lo compara con `{{tasks.<tarea>.values.<clave>}}`." },
{ k: "compare", t: "¿De dónde sale cada señal de alerta?", cols: [["Gobierno y coste", ["`system.billing.usage` + `list_prices`", "`system.access.audit`", "Consulta que devuelve un ratio o un conteo"]], ["Calidad y anomalías", ["`system.data_quality_monitoring.table_results`", "Frescura y completitud de tablas", "Event log del pipeline (expectativas)"]], ["Operación y negocio", ["`system.lakeflow.job_run_timeline`", "`system.query.history`", "Metric view con `MEASURE(...)`"]]], note: "Todas acaban igual: consulta que devuelve un número, condición, programación y destino." },
{ k: "table", t: "life_cycle_state frente a result_state", cols: ["life_cycle_state", "result_state", "Lectura"], rows: [["RUNNING", "(vacío)", "Aún en curso: no interpretes el resultado"], ["TERMINATED", "SUCCESS", "Terminó bien"], ["TERMINATED", "FAILED", "Terminó con error: mira termination_details"], ["TERMINATED", "UPSTREAM_FAILED", "No llegó a ejecutarse por una dependencia fallida"]], hl: [0], note: "result_state solo se informa en estados terminales." }
],
r: [
{ q: "Un job ejecuta una tarea SQL de tipo Alert y después una tarea If/else configurada para continuar solo si la alerta NO se disparó. En una ejecución de prueba la alerta pasa a TRIGGERED, pero la tarea de alerta aparece como Succeeded y el flujo sigue como si nada. ¿Por qué?",
  o: [["Porque la tarea de alerta termina en `Succeeded` siempre que la evaluación se complete, se dispare o no la condición. Hay que ramificar con el valor de estado de la alerta o con un task value, no con el estado de la tarea", "Correcta. Solo `Failed` indica error de evaluación, y Run if no distingue OK de TRIGGERED."],
  ["Porque las alertas TRIGGERED no se pueden usar en jobs", "Sí se pueden: la tarea de alerta existe precisamente para eso."],
  ["Porque hay que usar una alerta legacy para que falle la tarea", "Las alertas legacy no son compatibles con la tarea de alerta."],
  ["Porque `Run if: At least one failed` convierte TRIGGERED en fallo", "Run if mira el estado de las tareas, no el de las alertas, y la tarea no falla."]] },
{ q: "El equipo quiere avisar cuando alguna tabla de un esquema llegue tarde o reciba muchas menos filas de lo habitual, sin definir umbrales manuales por tabla. ¿Qué es lo más adecuado?",
  o: [["Activar anomaly detection (Data Quality Monitoring) en el esquema, que vigila frescura y completitud, y habilitar sus alertas", "Correcta. Usa modelos por tabla, sin umbrales manuales, y registra los problemas en `system.data_quality_monitoring.table_results`."],
  ["Una alerta SQL con un umbral fijo de filas escrito a mano por tabla", "Funciona, pero es justo el umbral manual que se quiere evitar."],
  ["Revisar `DESCRIBE HISTORY` cada mañana", "No es automático."],
  ["Una expectativa `EXPECT` en cada tabla bronze", "Las expectativas validan reglas de fila en pipelines, no detectan retrasos ni caídas de volumen."]] },
{ q: "Un script recorre `jobs/runs/list` para medir cuántas ejecuciones del último mes fallaron y siempre cuenta ejecuciones en curso como fallidas. ¿Qué error comete?",
  code: "runs = w.jobs.list_runs(job_id=ID)\nfailed = [r for r in runs if r.state.result_state != 'SUCCESS']",
  o: [["No filtra por estado terminal: `result_state` solo se informa cuando `life_cycle_state` es terminal, así que las ejecuciones en curso (resultado vacío) entran como fallidas", "Correcta. Usa `completed_only=True` o comprueba que life_cycle_state sea TERMINATED y compara con FAILED."],
  ["`list_runs` solo devuelve ejecuciones fallidas", "Devuelve activas y completadas, salvo que filtres."],
  ["`SUCCESS` debería ser `SUCCEEDED`", "SUCCEEDED es el valor de las system tables. El SDK y la API usan SUCCESS."],
  ["Hay que usar `expand_tasks` para ver el resultado", "expand_tasks añade detalle de tareas, no corrige el filtro."]] },
{ q: "Quieres saber, con una sola consulta, si en 180 días hubo más fallos de un job. La UI de Jobs solo te enseña los últimos 60 días. ¿Qué usas?",
  o: [["`system.lakeflow.job_run_timeline`, que conserva histórico más largo, agregando por job_id y run_id", "Correcta. La UI conserva 60 días de historial de ejecuciones."],
  ["Exportar manualmente cada ejecución a HTML", "El export de notebooks no sirve para analizar tendencias."],
  ["`GET /jobs/runs/list` con `expand_tasks=true`", "Devuelve el historial disponible en el servicio y recorrerlo a mano no escala."],
  ["Un `DESCRIBE HISTORY` del job", "DESCRIBE HISTORY es de tablas Delta."]] },
{ q: "Debes comprobar desde un script de CI qué ha pasado con la última actualización de un pipeline (si terminó bien o falló) usando la CLI o la API. ¿Qué haces?",
  o: [["Listar las actualizaciones del pipeline (`databricks pipelines list-updates` o `GET /api/2.0/pipelines/{id}/updates`), leer el estado de la última y, si hace falta, sus eventos con `list-pipeline-events`", "Correcta. Los endpoints de updates y events están pensados para esto."],
  ["Usar `jobs list-runs` pasando el pipeline_id", "Los pipelines tienen su propia API de updates."],
  ["Leer `system.billing.usage`", "Solo contiene consumo."],
  ["Consultar `information_schema.tables`", "No guarda estado de ejecución."]] }
],
},
{
kind: "new",
d: 9,
topic: {
t: "Modelado dimensional: estrella, hechos y dimensiones",
s: "dimensional modeling star schema primary key foreign key constraint",
b: [
"Un modelo dimensional organiza los datos para analítica: tablas de hechos (eventos medibles: ventas, clics, pedidos) rodeadas de tablas de dimensiones (el contexto: cliente, producto, fecha, tienda). Dibujado, la hecho está en el centro y las dimensiones alrededor: esquema en estrella.",
"Tabla de hechos: una fila por evento al nivel de detalle elegido; contiene claves foráneas hacia las dimensiones y medidas numéricas (importe, cantidad). Suele ser grande y solo crece. Tabla de dimensión: una fila por entidad, con atributos descriptivos para filtrar y agrupar; suele ser pequeña y cambia despacio.",
"El grano (grain) es lo primero que se decide: qué representa exactamente una fila de la hecho (una línea de pedido, un pedido, una venta diaria por tienda). Todas las medidas y claves deben ser coherentes con ese grano. Mezclar granos en una tabla duplica o infla las sumas.",
"Esquema en copo de nieve: las dimensiones se normalizan en varias tablas (producto > categoría). Ahorra algo de duplicación pero añade joins. En lakehouse se prefiere la estrella: menos joins, más fácil de entender y de optimizar.",
"Claves sustitutas (surrogate keys): una clave artificial para cada fila de dimensión, independiente de la clave del sistema origen (la clave de negocio). En Databricks se pueden generar con una columna identity: `GENERATED ALWAYS AS IDENTITY` o `GENERATED BY DEFAULT AS IDENTITY`. Solo `BIGINT`, valores únicos pero no necesariamente contiguos, no se pueden actualizar, no se puede particionar por ellas y no se pueden definir en un CTAS (se crea la tabla y luego se hace INSERT). Declararla en Delta desactiva por defecto las transacciones concurrentes sobre la tabla.",
"Dimensiones de variación lenta (SCD): tipo 1 sobrescribe el atributo (no guarda historia) y tipo 2 conserva el historial con una fila nueva por cambio y un intervalo de vigencia. En Lakeflow Pipelines se implementan con las APIs AUTO CDC (`stored_as_scd_type` 1 o 2; en el tipo 2 se añaden `__START_AT` y `__END_AT`). En la hecho se enlaza con la fila de dimensión vigente en el momento del evento.",
"Dimensiones conformadas: una misma dimensión (por ejemplo dim_date o dim_customer) compartida por varias tablas de hechos, con las mismas claves y definiciones. Permiten cruzar hechos distintos (ventas y devoluciones por cliente) con resultados comparables.",
"Restricciones en Unity Catalog: `PRIMARY KEY` y `FOREIGN KEY` son informativas: describen relaciones pero Databricks no las hace cumplir. Solo `NOT NULL` y `CHECK` se aplican y hacen fallar la transacción. Las columnas de una clave primaria son `NOT NULL` implícitamente. La clave foránea debe referenciar una clave primaria (o unique) con el mismo número de columnas y tipos de datos compatibles. No se pueden declarar en un CTAS: usa CREATE TABLE o `ALTER TABLE ... ADD CONSTRAINT`.",
"Sintaxis: dentro de `CREATE TABLE` solo se declaran `PRIMARY KEY` y `FOREIGN KEY` (y `NOT NULL` en la columna). Un `CHECK` se añade después con `ALTER TABLE t ADD CONSTRAINT nombre CHECK (expr)`: si lo pones en el `CREATE TABLE`, falla con `ONLY_PRIMARY_KEY_AND_FOREIGN_KEY_CONSTRAINTS_SUPPORTED`. Al añadirlo, las filas existentes deben cumplirlo.",
"`RELY`: `PRIMARY KEY ... RELY` (el valor por defecto es `NORELY`) permite al optimizador aprovechar la restricción para reescribir consultas, bajo tu responsabilidad: si no se cumple, el resultado puede ser incorrecto. Esas optimizaciones requieren warehouses pro o serverless, o cómputo serverless. Además las claves documentan el modelo y las usan herramientas de BI y el Catalog Explorer.",
"Conexión con Databricks: la capa gold de la arquitectura medallion es el sitio natural del modelo dimensional (bronze: crudo, silver: limpio y conformado, gold: estrellas listas para analítica). Una materialized view precalcula de forma incremental agregaciones y joins de la hecho con sus dimensiones (rendimiento). Una metric view define de forma gobernada dimensiones y medidas sobre esa estrella con joins declarados en YAML (consistencia).",
"En una metric view, la fuente es la tabla de hechos y cada dimensión se declara en `joins` con su `source` y una condición `on` (o `using`); los campos usan las columnas de la dimensión (`customer.c_name`). Un join muchos a uno que se rompe (clave duplicada en la dimensión) hace que las medidas devuelvan resultados incorrectos."
],
c: `CREATE OR REPLACE TABLE workspace.default.dim_customer (
  customer_sk BIGINT GENERATED ALWAYS AS IDENTITY,
  customer_id STRING NOT NULL,
  name        STRING,
  segment     STRING,
  CONSTRAINT pk_dim_customer PRIMARY KEY (customer_sk) RELY
);

CREATE OR REPLACE TABLE workspace.default.fact_sales (
  order_id    STRING NOT NULL,
  line_no     INT NOT NULL,
  customer_sk BIGINT NOT NULL,
  order_date  DATE NOT NULL,
  quantity    INT,
  amount      DECIMAL(12,2),
  CONSTRAINT pk_fact_sales PRIMARY KEY (order_id, line_no),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_sk) REFERENCES workspace.default.dim_customer
);
-- CHECK no se declara dentro de CREATE TABLE (ahí solo PRIMARY KEY y FOREIGN KEY): se añade después
ALTER TABLE workspace.default.fact_sales ADD CONSTRAINT amount_pos CHECK (amount >= 0);

-- Metric view sobre la estrella (fuente: hecho, dimensión por join)
CREATE VIEW workspace.default.sales_metrics
WITH METRICS LANGUAGE YAML AS $$
version: 1.1
source: workspace.default.fact_sales
joins:
  - name: customer
    source: workspace.default.dim_customer
    on: source.customer_sk = customer.customer_sk
dimensions:
  - name: segment
    expr: customer.segment
measures:
  - name: revenue
    expr: SUM(amount)
$$;`,
x: [
"Pensar que `PRIMARY KEY` o `FOREIGN KEY` impiden duplicados o huérfanos: son informativas. Solo `NOT NULL` y `CHECK` se aplican.",
"Declarar `RELY` sobre una clave que no es realmente única: el optimizador puede dar resultados incorrectos. La responsabilidad es tuya.",
"Duplicar una fila en la dimensión por cargar dos veces la misma clave de negocio: el join con la hecho multiplica las filas y las sumas se inflan (fan-out).",
"Esperar que una columna identity sea contigua o editable: son únicas pero con huecos, y no se pueden actualizar. Y tampoco se pueden crear en un CTAS.",
"Insertar valores manuales en una columna `GENERATED ALWAYS AS IDENTITY`: solo `BY DEFAULT` lo permite.",
"Confundir SCD tipo 1 (sobrescribe, sin historia) con tipo 2 (fila nueva con vigencia, conserva historia).",
"Elegir metric view para velocidad o MV para consistencia de KPI: la MV da rendimiento, la metric view da definiciones gobernadas y reutilizables. Se combinan."
],
l: [["Restricciones PK y FK", "tables/constraints"], ["Columnas identity", "delta/generated-columns"], ["Metric views", "uc-semantics/metric-views"], ["Materialized views", "sql/mv-st/materialized"], ["Arquitectura medallion", "lakehouse/medallion"]]
},
practice: {
g: [
{ k: "table", t: "Una hecho y una dimensión (grano: línea de pedido)", cols: ["tabla", "customer_sk", "customer_id", "segment", "order_id", "line_no", "amount"], rows: [["dim_customer", "1", "C-77", "RETAIL", "", "", ""], ["dim_customer", "2", "C-90", "B2B", "", "", ""], ["fact_sales", "1", "", "", "A-1", "1", "40.00"], ["fact_sales", "1", "", "", "A-1", "2", "15.00"], ["fact_sales", "2", "", "", "A-2", "1", "300.00"]], hl: [2, 3, 4], note: "La hecho lleva la clave sustituta (FK) y las medidas; la dimensión, los atributos. El grano es (order_id, line_no): una fila por línea de pedido." },
{ k: "flow", t: "Del dato crudo al KPI gobernado", n: [["Bronze", "datos crudos"], ["Silver", "limpio y conformado"], ["Gold: estrella", "fact + dimensiones con PK/FK informativas"], ["Materialized view", "agregados precalculados, incrementales"], ["Metric view", "medidas y dimensiones gobernadas (`MEASURE`)"]], note: "La MV aporta rendimiento y la metric view consistencia entre dashboards, Genie y SQL." },
{ k: "compare", t: "Qué se aplica y qué no", cols: [["Se aplica", ["`NOT NULL`", "`CHECK`", "La transacción falla si se violan"]], ["Informativo", ["`PRIMARY KEY`", "`FOREIGN KEY`", "Duplicados y huérfanos entran sin error"]], ["Con RELY", ["El optimizador puede apoyarse en la clave", "Si no es cierta: resultados incorrectos", "Pro o serverless"]]] }
],
r: [
{ q: "Defines `PRIMARY KEY (customer_sk)` en dim_customer y `FOREIGN KEY (customer_sk)` en fact_sales. Inserta una fila en fact_sales con un customer_sk que no existe en la dimensión. ¿Qué ocurre?",
  o: [["El INSERT funciona: las claves foráneas son informativas y Databricks no las hace cumplir", "Correcta. Solo NOT NULL y CHECK se aplican."],
  ["El INSERT falla por violación de integridad referencial", "Eso ocurriría en bases transaccionales, no en Unity Catalog."],
  ["La fila se inserta pero queda en cuarentena", "No existe tal comportamiento."],
  ["El INSERT falla solo si se declaró `RELY`", "RELY no activa la validación: solo permite al optimizador confiar en la clave."]] },
{ q: "Tras una carga doble, dim_customer tiene dos filas para el mismo cliente. El total de ventas por segmento sale casi el doble. ¿Qué ha pasado?",
  o: [["La dimensión ya no cumple su grano (una fila por cliente): el join muchos a uno se convierte en fan-out y duplica las filas de la hecho", "Correcta. La PK es informativa y no impidió la duplicación."],
  ["La clave primaria lo habría impedido si se hubiera declarado `NOT NULL`", "NOT NULL no controla duplicados."],
  ["La metric view recalcula sumas dos veces por diseño", "Es una consecuencia de los datos, no de la metric view."],
  ["El esquema en estrella siempre duplica las sumas", "Con el grano y las claves correctos no duplica."]] },
{ q: "Necesitas una clave sustituta autogenerada para una dimensión nueva y que nadie pueda fijarla a mano. ¿Qué declaras?",
  code: "CREATE TABLE dim_product (\n  product_sk ???,\n  product_id STRING NOT NULL,\n  name STRING\n);",
  o: [["`BIGINT GENERATED ALWAYS AS IDENTITY`", "Correcta. ALWAYS impide asignar valores manualmente. Solo BIGINT es compatible."],
  ["`INT GENERATED BY DEFAULT AS IDENTITY`", "Solo BIGINT es compatible y BY DEFAULT sí deja insertar valores a mano."],
  ["`BIGINT PRIMARY KEY AUTO_INCREMENT`", "AUTO_INCREMENT no es sintaxis de Databricks."],
  ["`STRING DEFAULT uuid()` con `CHECK` de unicidad", "CHECK no valida unicidad y no es una clave sustituta numérica con identity."]] },
{ q: "Un cliente cambia de segmento (RETAIL a B2B) y el informe de ventas del año pasado debe seguir mostrándolo como RETAIL. ¿Qué diseño usas en la dimensión?",
  o: [["SCD tipo 2: una fila nueva por cambio con intervalo de vigencia, p. ej. con AUTO CDC `stored_as_scd_type = 2`", "Correcta. Conserva la historia y permite enlazar cada venta con la versión vigente en su fecha."],
  ["SCD tipo 1: sobrescribir el segmento", "Pierde la historia: las ventas antiguas pasarían a B2B."],
  ["Borrar el cliente y recrearlo con la misma clave sustituta", "Pierde historia y rompe las claves."],
  ["Añadir una columna `RELY`", "RELY es una opción de restricciones, no gestiona historia."]] },
{ q: "El equipo quiere que `revenue` por segmento sea idéntico en todos los dashboards y consultas Genie, sobre la estrella ya construida en gold. ¿Qué haces?",
  o: [["Definir una metric view con la hecho como fuente, la dimensión en `joins` y la medida `SUM(amount)`; opcionalmente apoyarla en una MV para el rendimiento", "Correcta. La metric view da definición única y gobernada; la MV, velocidad."],
  ["Crear una vista normal con GROUP BY segment", "Fija agrupaciones y no es reutilizable para otras dimensiones."],
  ["Copiar la fórmula en cada dashboard", "Es justo lo que produce KPIs inconsistentes."],
  ["Declarar `RELY` en todas las claves", "RELY no unifica definiciones de KPIs."]] }
],
e: {
code: `-- Free Edition: SQL editor o celda %sql. Catálogo workspace, esquema default.
-- Ejecuta sentencia a sentencia: algunos INSERT deben fallar y un notebook se detendría ahí.
DROP TABLE IF EXISTS workspace.default.fact_sales;   -- primero la hecho (tiene la FK)
DROP TABLE IF EXISTS workspace.default.dim_customer;
CREATE TABLE workspace.default.dim_customer (
  customer_sk BIGINT GENERATED ALWAYS AS IDENTITY,
  customer_id STRING NOT NULL,
  segment     STRING,
  CONSTRAINT pk_dim_customer PRIMARY KEY (customer_sk)
);
CREATE TABLE workspace.default.fact_sales (
  order_id    STRING NOT NULL,
  customer_sk BIGINT NOT NULL,
  amount      DECIMAL(12,2),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_sk) REFERENCES workspace.default.dim_customer
);
-- CHECK no se declara dentro de CREATE TABLE (ahí solo PRIMARY KEY y FOREIGN KEY): se añade después
ALTER TABLE workspace.default.fact_sales ADD CONSTRAINT amount_pos CHECK (amount >= 0);

INSERT INTO workspace.default.dim_customer (customer_id, segment) VALUES ('C-77', 'RETAIL'), ('C-90', 'B2B');
SELECT * FROM workspace.default.dim_customer;

-- 1) PREDICE: ¿qué claves sustituta se asignan? Las hechos buscan la clave en la dimensión (no la supongas)
INSERT INTO workspace.default.fact_sales
SELECT 'A-1', customer_sk, 40.00 FROM workspace.default.dim_customer WHERE customer_id = 'C-77';
INSERT INTO workspace.default.fact_sales
SELECT 'A-2', customer_sk, 300.00 FROM workspace.default.dim_customer WHERE customer_id = 'C-90';

-- 2) PREDICE: ¿falla un hecho huérfano (customer_sk 999)?
INSERT INTO workspace.default.fact_sales VALUES ('A-3', 999, 10.00);

-- 3) PREDICE: ¿falla un importe negativo?
INSERT INTO workspace.default.fact_sales
SELECT 'A-4', customer_sk, -5.00 FROM workspace.default.dim_customer WHERE customer_id = 'C-77';

-- 4) Fan-out: la misma clave de negocio dos veces en la dimensión, unida por customer_id
INSERT INTO workspace.default.dim_customer (customer_id, segment) VALUES ('C-90', 'B2B');
SELECT d.segment, SUM(f.amount) AS total
FROM workspace.default.fact_sales f
JOIN workspace.default.dim_customer c ON f.customer_sk = c.customer_sk
JOIN workspace.default.dim_customer d ON c.customer_id = d.customer_id
GROUP BY d.segment;`,
steps: [
"PREDICE antes de ejecutar: qué valores toma `customer_sk` (mira el `SELECT` de la dimensión: suelen empezar en 1, pero la documentación solo garantiza que son únicos, no contiguos) y cuáles de los INSERT de hechos fallan (A-1/A-2, A-3 huérfano, A-4 negativo).",
"Ejecuta paso a paso. Observa que el huérfano (999) entra sin error, porque la FK es informativa, y que el importe negativo falla por el CHECK (`DELTA_VIOLATE_CONSTRAINT...`), que sí se aplica. Confirma con `SELECT * FROM workspace.default.fact_sales`: deben estar A-1, A-2 y A-3.",
"Rómpelo: intenta `INSERT INTO workspace.default.dim_customer (customer_sk, customer_id) VALUES (50, 'X')`. Observa el error de una columna GENERATED ALWAYS. Luego intenta `UPDATE workspace.default.dim_customer SET customer_sk = 99 WHERE customer_id = 'C-90'` (tampoco se pueden actualizar).",
"PREDICE el paso 4: C-90 está dos veces en la dimensión (con otra clave sustituta cada vez). Cada fila de la hecho de C-90 se empareja con las dos filas de la segunda unión, así que el total de B2B sale 600 en vez de 300 (y RETAIL 40: el huérfano A-3 no casa con nada). Ninguna restricción lo impidió (`customer_id` no tiene unicidad declarada, y aunque la tuviera sería informativa).",
"Comprueba las restricciones declaradas con `DESCRIBE TABLE EXTENDED workspace.default.fact_sales` (sección de restricciones), con `SHOW CREATE TABLE` o en Catalog Explorer, pestaña `Overview` o `Details` de la tabla.",
"Limpia: `DROP TABLE workspace.default.fact_sales;` y después `DROP TABLE workspace.default.dim_customer;` (primero la hecho, que lleva la FK)."
]
}
}
}
];
