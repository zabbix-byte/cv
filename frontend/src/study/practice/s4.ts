import type { DomainPractice } from "./types";

// S4: Monitoring and Alerting.
export const S4: DomainPractice = {
"System tables": {
g:[
{k:"table",t:"Por qué el JOIN con list_prices multiplica el coste",cols:["job_id","sku_name","usage_quantity","price_start_time","price_end_time","pricing.default"],rows:[["J1","JOBS_COMPUTE","10","2024-01-01","2025-06-01","0.10"],["J1","JOBS_COMPUTE","10","2025-06-01","NULL (vigente)","0.15"]],hl:[0],note:"Un único uso (10 DBU) casa con las dos filas de precio si solo unes por sku_name: coste duplicado. La fila 0 es el precio que ya no estaba vigente. Hay que acotar por la ventana de validez."},
{k:"table",t:"job_run_timeline: una ejecución larga, varias filas",cols:["job_id","run_id","period_start_time","period_end_time","result_state"],rows:[["7","900","10:20","11:00","NULL"],["7","900","11:00","12:00","NULL"],["7","900","12:00","12:35","SUCCEEDED"]],hl:[2],note:"Cada fila cubre como mucho una hora. Duración real = MAX(period_end_time) - MIN(period_start_time) por job_id y run_id. result_state solo viene informado en la fila final."},
{k:"compare",t:"¿Qué system table para qué pregunta?",cols:[["Quién / cuándo",["`system.access.audit`","`user_identity`, `source_ip_address`, `action_name`, `request_params`","Ejemplo: quién borró una tabla"]],["Cuánto / cuesta",["`system.billing.usage` + `list_prices`","Unir por SKU y ventana de precio","Ejemplo: coste por job"]],["Qué se ejecutó",["`system.lakeflow.job_run_timeline` y `job_task_run_timeline`","`system.query.history` (warehouses y serverless)","Ejemplo: duración y fallos"]]]}],
q:["System tables: system.billing.usage + system.billing.list_prices para atribución de costes.","System tables: system.access.audit para auditoría y seguridad.","System tables: system.lakeflow.job_run_timeline y su granularidad por intervalos."],
r:[
{q:"El coste por job calculado con este query sale varias veces superior al de la factura. ¿Cuál es la causa más probable?",
code:`SELECT u.usage_metadata.job_id,
       SUM(u.usage_quantity * p.pricing.default) AS cost
FROM system.billing.usage u
JOIN system.billing.list_prices p
  ON u.sku_name = p.sku_name
WHERE u.usage_date >= current_date() - INTERVAL 30 DAYS
GROUP BY 1`,
o:[["Falta acotar el JOIN por la ventana de precio (`price_start_time` / `price_end_time`): cada uso se multiplica por todos los precios históricos del SKU","Correcta. list_prices guarda el histórico de precios, así que cada fila de uso casa con varias filas de precio."],
["`usage_quantity` está en segundos y hay que dividir entre 3600","usage_quantity ya viene en la unidad de facturación del SKU (normalmente DBU), no en segundos."],
["Falta un GROUP BY por `workspace_id`","Agrupar por otra columna no corrige la duplicación de filas en el JOIN."],
["`system.billing.usage` cuenta dos veces el cómputo serverless","No: el problema es el JOIN, que se reproduce con cualquier tipo de cómputo."]]},
{q:"Seguridad debe saber quién eliminó una tabla de Unity Catalog ayer, desde qué IP y a qué hora. Ya no se puede hacer DESCRIBE HISTORY porque la tabla no existe. ¿Qué consultas?",
o:[["`system.access.audit` filtrando `service_name = 'unityCatalog'` y la acción de borrado de tabla, leyendo `user_identity`, `source_ip_address` y `event_time`","Correcta. La tabla de auditoría registra las acciones sobre objetos de Unity Catalog, con identidad, IP y momento."],
["`system.query.history` buscando `DROP TABLE` en el texto de la sentencia","Solo recoge consultas de SQL warehouses y serverless. El borrado pudo venir de la API, de la UI o de otro cómputo."],
["`system.lakeflow.job_run_timeline`","Registra ejecuciones de jobs, no acciones sobre objetos."],
["`system.billing.usage` del día anterior","Solo informa de consumo, no de acciones."]]},
{q:"Un job de 3 horas aparece en `system.lakeflow.job_run_timeline` con 3 filas del mismo `run_id`. Quieres su duración y su resultado final. ¿Cómo lo calculas?",
code:`SELECT job_id, run_id, ???
FROM system.lakeflow.job_run_timeline
GROUP BY job_id, run_id`,
o:[["`MAX(period_end_time) - MIN(period_start_time)` y el `result_state` de la fila final (el único no nulo)","Correcta. Las ejecuciones se trocean en filas de hasta una hora y result_state solo se informa en la fila donde termina la ejecución."],
["`SUM(period_end_time - period_start_time)` filtrando `result_state IS NULL`","Filtrar los NULL descarta justo la fila final con el resultado."],
["`DISTINCT run_id`: las filas repetidas son un bug de ingesta","No es un bug: es el diseño de la tabla. DISTINCT además pierde las fechas."],
["Usar `usage_quantity` de billing como duración","usage_quantity es consumo (DBU), no tiempo."]]},
{q:"Sobre la misma tabla anterior, el equipo calcula el resultado de una ejecución con `WHERE result_state = 'SUCCESS'` y siempre obtiene 0 filas. ¿Por qué?",
o:[["Los valores de la columna son `SUCCEEDED`, `FAILED`, `SKIPPED`, `CANCELLED`, `TIMED_OUT`, `ERROR` o `BLOCKED`. `SUCCESS` no existe en la system table","Correcta. En la system table el éxito se llama SUCCEEDED. No lo confundas con result_state del SDK, que usa SUCCESS."],
["Porque las system tables solo guardan ejecuciones fallidas","Guardan todas las ejecuciones."],
["Porque hay que consultarla con `event_log()`","event_log() es para pipelines declarativos, no para system tables de jobs."],
["Porque `result_state` solo se rellena para jobs de un solo task","Se rellena también en ejecuciones multi-task, en la fila final de cada ejecución."]]}],
e:{code:`-- Free Edition, SQL editor o notebook. Parte 1: reproduce el bug del JOIN sin tocar system tables.
CREATE OR REPLACE TABLE workspace.default.precios (sku STRING, ini DATE, fin DATE, precio DOUBLE);
INSERT INTO workspace.default.precios VALUES
  ('JOBS', DATE'2024-01-01', DATE'2025-06-01', 0.10),
  ('JOBS', DATE'2025-06-01', NULL,             0.15);

CREATE OR REPLACE TABLE workspace.default.uso (job_id INT, sku STRING, dia DATE, dbu DOUBLE);
INSERT INTO workspace.default.uso VALUES (1, 'JOBS', DATE'2025-09-01', 10);

-- 1) PREDICE: ¿cuánto sale?
SELECT u.job_id, SUM(u.dbu * p.precio) AS coste
FROM workspace.default.uso u JOIN workspace.default.precios p ON u.sku = p.sku
GROUP BY 1;

-- 2) Corregido con la ventana de validez
SELECT u.job_id, SUM(u.dbu * p.precio) AS coste
FROM workspace.default.uso u JOIN workspace.default.precios p
  ON u.sku = p.sku AND u.dia >= p.ini AND (p.fin IS NULL OR u.dia < p.fin)
GROUP BY 1;

-- Parte 2: system tables reales (comprueba si tu workspace las expone)
SHOW SCHEMAS IN system;
SELECT * FROM system.access.audit ORDER BY event_time DESC LIMIT 20;
SELECT * FROM system.lakeflow.job_run_timeline LIMIT 20;`,
steps:["Antes de ejecutar la consulta 1, escribe cuánto esperas (10 DBU, ¿a qué precio?). Deberían salir 2.5 en vez de 1.5. Comprueba por qué.",
"Rómpelo: en la consulta 2 quita `AND (p.fin IS NULL OR ...)`. ¿Qué precio pierdes? ¿Qué pasa con la fila de precio vigente cuya fecha de fin es NULL?",
"Parte 2: la documentación de system tables no menciona Free Edition, así que no está garantizado que estén disponibles ni que tengas permisos. Si `SHOW SCHEMAS IN system` o los SELECT fallan, ese es el resultado: apúntalo y sigue con la parte 1.",
"Si sí las ves: crea y borra una tabla (`CREATE TABLE workspace.default.t_borrame (a INT); DROP TABLE workspace.default.t_borrame;`) y busca la acción en `system.access.audit`. Las system tables no son en tiempo real, así que puede tardar en aparecer.",
"Si ves job_run_timeline: lanza un job y comprueba que `result_state` es NULL en las filas intermedias y `SUCCEEDED` (no SUCCESS) en la última.",
"Limpia: DROP TABLE workspace.default.precios; DROP TABLE workspace.default.uso."]}},
"Event log de pipelines": {
g:[
{k:"table",t:"Filas del event log (simplificado)",cols:["timestamp","event_type","details (resumen)"],rows:[["10:00:01","create_update","arranca la actualización"],["10:00:05","flow_progress","state: RUNNING"],["10:00:40","flow_progress","expectations: [{name: valid_id, dataset: silver_orders, passed_records: 980, failed_records: 20}]"],["10:00:41","update_progress","state: COMPLETED"]],hl:[2],note:"La calidad de datos vive en `details:flow_progress.data_quality.expectations`, en eventos flow_progress."},
{k:"flow",t:"Cómo llegar a las métricas de calidad",n:[["Pipeline","actualización"],["Event log","`event_log(TABLE(cat.sch.tabla))`"],["Filtrar","`event_type = 'flow_progress'`"],["Extraer","`details:flow_progress.data_quality.expectations`"],["Tendencia","passed_records / failed_records por update"]],note:"También puedes publicar el event log como tabla de Unity Catalog desde la configuración avanzada del pipeline."}],
q:["Pipeline event logs: flow_progress y métricas de data quality."],
r:[
{q:"Necesitas los registros que han fallado cada expectativa en cada actualización de un pipeline durante los últimos 7 días. ¿Dónde está?",
o:[["En el event log del pipeline: eventos `flow_progress`, campo `details:flow_progress.data_quality.expectations`","Correcta. Cada expectativa trae name, dataset, passed_records y failed_records."],
["En `DESCRIBE HISTORY` de la tabla silver","El historial Delta registra operaciones y métricas de escritura, no resultados de expectativas."],
["En `system.billing.usage` filtrando por pipeline","Solo contiene consumo y coste."],
["En la pestaña SQL de la Spark UI del pipeline","Es efímera y no conserva métricas de expectativas por actualización."]]},
{q:"Un compañero ejecuta esta consulta y obtiene muchas filas pero ninguna con datos de expectativas. ¿Qué falta?",
code:`SELECT timestamp, details:flow_progress.data_quality.expectations
FROM event_log(TABLE(main.sales.silver_orders));`,
o:[["Filtrar por `event_type = 'flow_progress'`: el event log mezcla tipos de evento y solo ese lleva las métricas de calidad","Correcta. create_update, update_progress, user_action, etc. no traen data_quality, así que salen NULL."],
["Cambiar `event_log(TABLE(...))` por `SELECT * FROM silver_orders`","La tabla de datos no contiene el log de eventos."],
["Activar `delta.enableChangeDataFeed` en silver_orders","El CDF registra cambios de filas, no métricas de calidad."],
["Ejecutar un VACUUM sobre el event log","VACUUM no genera eventos."]]},
{q:"Quieres leer el event log de un pipeline con `event_log('<pipeline_id>')`. ¿Qué tienes que saber sobre el acceso por defecto?",
o:[["Por defecto solo puede consultarlo el usuario con el que se ejecuta el pipeline (run-as). Para compartirlo, publícalo en una tabla y crea una vista","Correcta. La tabla del event log está oculta y por defecto restringida. La documentación recomienda compartir una vista, no el log directamente."],
["Cualquier usuario del workspace puede consultarlo por defecto","No: por defecto solo el run-as user."],
["Solo se puede ver en la UI del pipeline, nunca con SQL","Se puede consultar con SQL mediante event_log()."],
["Hay que habilitar system tables antes de poder consultarlo","event_log() no depende de system tables."]]}],
e:{code:`-- Fuente de un pipeline (crea uno en Jobs & Pipelines > ETL pipeline y pega este SQL como fichero fuente).
-- Free Edition permite un pipeline activo por tipo.
CREATE OR REFRESH MATERIALIZED VIEW workspace.default.pedidos_silver (
  CONSTRAINT id_valido EXPECT (id IS NOT NULL),
  CONSTRAINT importe_pos EXPECT (importe > 0) ON VIOLATION DROP ROW
) AS
SELECT * FROM VALUES (1, 10.0), (2, -5.0), (CAST(NULL AS INT), 7.0), (4, 3.0) AS t(id, importe);

-- Después de ejecutar el pipeline, en un notebook o el SQL editor:
SELECT timestamp, event_type, details:flow_progress.data_quality.expectations AS exp
FROM event_log(TABLE(workspace.default.pedidos_silver))
WHERE event_type = 'flow_progress'
ORDER BY timestamp DESC;`,
steps:["PREDICE antes de ejecutar: cuántos registros fallan id_valido y cuántos importe_pos (cuidado: una fila puede fallar solo una de las dos).",
"Ejecuta el pipeline y consulta el event log. Compara failed_records con tu predicción.",
"Rómpelo: quita el filtro `event_type = 'flow_progress'` y mira qué tipos de evento aparecen y cuáles tienen la columna exp vacía.",
"Cambia `ON VIOLATION DROP ROW` a `ON VIOLATION FAIL UPDATE`, ejecuta de nuevo y localiza el fallo en el event log (nivel ERROR).",
"Limpia: borra el pipeline desde la UI y luego DROP la vista materializada si sigue existiendo."]}},
"Alertas y monitorización programática": {
g:[
{k:"flow",t:"Alerta de Databricks SQL",n:[["Consulta programada","p. ej. sobre `system.billing.usage`"],["Condición","`ratio > 1.4`"],["Estado","OK, TRIGGERED o ERROR"],["Notificación","email, Slack, webhook..."]],note:"La consulta es propia de la alerta y se evalúa con la programación. La notificación se envía en función de los cambios de estado."},
{k:"flow",t:"CI que lanza un job y falla si no va bien",n:[["Deploy","bundle deploy"],["run_now_and_wait","el SDK espera al final"],["Leer estado","`run.state.result_state`"],["Decidir","exit 1 si no es SUCCESS"]],note:"En el SDK el éxito se llama `SUCCESS`; en las system tables se llama `SUCCEEDED`."},
{k:"compare",t:"Tres vías programáticas",cols:[["REST API",["`/api/2.2/jobs/runs/list`","Cualquier lenguaje","Tú gestionas auth y paginación"]],["CLI",["`databricks jobs list-runs`","Ideal en scripts de shell y CI"]],["SDK de Python",["`WorkspaceClient().jobs`","`run_now_and_wait` bloquea hasta terminar","Tipos y reintentos incluidos"]]]}],
q:["Lakehouse Alerts sobre system tables: coste, anomalías y notificaciones.","Monitorización programática: REST API, CLI y SDK de Python para Lakeflow Jobs."],
r:[
{q:"El equipo de guardia debe enterarse automáticamente cuando el gasto diario en DBU supere en más de un 40% la media de 30 días, sin construir un servicio propio. ¿Qué configuras?",
o:[["Una alerta de Databricks SQL sobre una consulta a `system.billing.usage` que calcule el ratio, con condición `> 1.4`, programación y destino de notificación","Correcta. Las alertas evalúan una consulta programada y notifican según su estado."],
["Un notebook con `while True` que consulta la facturación y envía correos","Servicio propio, frágil y con cómputo encendido permanentemente."],
["Un Spark listener en cada clúster","No ve el gasto agregado ni el consumo serverless."],
["Un export mensual de la consola de facturación","No es automático ni diario."]]},
{q:"Una build de CI debe lanzar un job existente, esperar y fallar si no terminó bien. ¿Cuál de estas implementaciones es correcta?",
code:`# A
w.jobs.run_now(job_id=ID)

# B
run = w.jobs.run_now_and_wait(job_id=ID)
if run.state.result_state.value != "SUCCESS":
    raise SystemExit(1)

# C
# consultar system.lakeflow.job_run_timeline cada segundo`,
o:[["B: `run_now_and_wait` espera a que termine y la build decide con `result_state`","Correcta."],
["A: `run_now` ya devuelve el resultado final","run_now solo lanza la ejecución y vuelve. No espera ni valida."],
["C: las system tables son la forma síncrona estándar","Tienen latencia de ingesta y no sirven para control síncrono en CI."],
["Ninguna: la Jobs API no permite conocer el resultado de una ejecución","Sí lo permite: runs/get y el SDK exponen el estado."]]},
{q:"En CI comparas el estado de la ejecución con el texto `SUCCEEDED` y la build falla siempre, aunque el job termina bien. ¿Qué ocurre?",
code:`run = w.jobs.run_now_and_wait(job_id=ID)
if run.state.result_state.value != "SUCCEEDED":
    raise SystemExit(1)`,
o:[["El SDK devuelve `SUCCESS` en `result_state`. `SUCCEEDED` es el nombre que usa la system table `job_run_timeline`","Correcta. Dos APIs, dos nomenclaturas: mézclalas y la comparación nunca es verdadera."],
["`run_now_and_wait` devuelve siempre un estado `PENDING`","Espera hasta que la ejecución termina."],
["`result_state` solo existe en la CLI","Está disponible en el SDK y en la API REST."],
["El job realmente ha fallado y el SDK lo oculta","El job terminó bien. El fallo está en la comparación de texto."]]}],
e:{code:`# Notebook de Free Edition (serverless). Requiere un job ya creado desde la UI (Jobs & Pipelines > Create job,
# una tarea de notebook trivial). Copia su job_id desde la página del job.
from databricks.sdk import WorkspaceClient
w = WorkspaceClient()

JOB_ID = 0  # <-- pon aquí el id de tu job

# 1) Lista ejecuciones recientes
for r in w.jobs.list_runs(job_id=JOB_ID, limit=5):
    print(r.run_id, r.state.life_cycle_state, r.state.result_state)

# 2) Lanza, espera y decide
run = w.jobs.run_now_and_wait(job_id=JOB_ID)
print("resultado:", run.state.result_state)
if run.state.result_state.value != "SUCCESS":
    raise SystemExit(1)`,
steps:["PREDICE qué imprime el paso 1 si el job nunca se ha ejecutado.",
"Ejecuta el paso 2 y mira el valor exacto de result_state: ¿es SUCCESS o SUCCEEDED?",
"Rómpelo: añade `raise Exception('boom')` en el notebook del job y vuelve a ejecutar. ¿Lanza excepción el SDK o devuelve un estado distinto de SUCCESS? Observa cuál de las dos cosas ocurre en tu caso.",
"Si falla la autenticación o el SDK no está disponible en tu serverless, anótalo: no está verificado que Free Edition permita todo el acceso por API.",
"Crea una alerta de SQL sobre cualquier consulta (por ejemplo `SELECT count(*) FROM workspace.default.uso`) con condición sencilla. Si tu workspace no ofrece alertas o destinos de notificación, anótalo.",
"Limpia: borra el job y la alerta."]}},
};
