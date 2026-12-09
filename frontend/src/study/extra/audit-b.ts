import type { Extra } from "./types";

export const EXTRA_AUDIT_B: Extra[] = [
  {
    kind: "boost",
    d: 2,
    title: "Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)",
    b: [
      "Kafka: cómo elegir los topics. Hay tres opciones mutuamente excluyentes y solo se indica una: `subscribe` (lista de nombres exactos separados por comas, p. ej. `orders,payments`), `subscribePattern` (una regex Java para suscribirse a todos los topics que encajen, p. ej. `orders_.*`) y `assign` (un JSON con topics y particiones concretas, p. ej. `{\"orders\":[0,1]}`). `subscribe` no admite comodines: `orders_*` buscaría un topic con ese nombre literal. `kafka.bootstrap.servers` no selecciona topics, es la lista `host:puerto` de brokers.",
    ],
  },
  {
    kind: "boost",
    d: 2,
    title: "Lakeflow Connect (CDC gestionado)",
    b: [
      "Free Edition y Lakeflow Connect: los conectores CDC de base de datos (SQL Server, MySQL, PostgreSQL) no están soportados en Databricks Free Edition. Su ingestion gateway corre en compute clásico y Free Edition solo ofrece compute serverless, así que no puedes probarlos allí. No existe ningún modo alternativo (ni gateway en el driver del notebook ni límite de una tabla): simplemente no están disponibles.",
    ],
  },
  {
    kind: "boost",
    d: 3,
    title: "Funciones de IA (ai_query)",
    b: [
      "Disponibilidad: `ai_query` no está soportada en Databricks SQL Classic (SQL warehouse clásico). Se usa en warehouses pro o serverless, notebooks y pipelines. El tipo de endpoint (externo o propio) y el uso de `responseFormat` no cambian esa restricción.",
      "Límite de `failOnError => false`: solo convierte en `errorMessage` los errores del endpoint por fila (p. ej. una petición rechazada). Si la inferencia falla por otro tipo de error, la consulta entera sigue fallando. No es una red de seguridad universal: poner `failOnError => true` abortaría ante más errores, no menos, y subir el timeout del warehouse no lo arregla.",
    ],
  },
  {
    kind: "boost",
    d: 3,
    title: "Expectativas de calidad (warn, drop, fail, cuarentena)",
    b: [
      "Cuarentena y lógica de tres valores (NULL): si `is_quarantined = NOT (a IS NOT NULL AND b >= 0)` y `b` es NULL, entonces `b >= 0` es NULL, `TRUE AND NULL` es NULL y `NOT NULL` sigue siendo NULL. El flag no es ni `true` ni `false`, y tanto `WHERE is_quarantined = false` como `WHERE is_quarantined = true` descartan los NULL: la fila no llega ni a silver ni a cuarentena y se pierde sin error. Se evita tratando los NULL explícitamente, p. ej. `is_quarantined = NOT (COALESCE(a IS NOT NULL AND b >= 0, false))`, o con `<=>`.",
    ],
  },
  {
    kind: "boost",
    d: 4,
    title: "System tables",
    b: [
      "`system.access.audit` para auditar objetos de Unity Catalog: filtra `service_name = 'unityCatalog'` y `action_name` con la acción concreta (p. ej. `deleteTable` para un `DROP TABLE`), identifica el objeto en `request_params` y lee `user_identity`, `source_ip_address` y `event_time`. Es la fuente cuando la tabla ya no existe (`DESCRIBE HISTORY` no sirve) y cubre cualquier origen (UI, API, jobs), a diferencia de `system.query.history`, que solo ve consultas de SQL warehouses y serverless.",
      "Valores de `result_state` en `system.lakeflow.job_run_timeline`: `SUCCEEDED`, `FAILED`, `SKIPPED`, `CANCELLED`, `TIMED_OUT`, `ERROR` y `BLOCKED`. El éxito es `SUCCEEDED`, no `SUCCESS` (ese es el nombre del SDK y la API REST de Jobs), así que `WHERE result_state = 'SUCCESS'` devuelve siempre 0 filas. La tabla guarda todas las ejecuciones, no solo las fallidas, y `result_state` solo viene informado en la fila final de cada ejecución.",
    ],
  },
  {
    kind: "boost",
    d: 4,
    title: "Event log de pipelines",
    b: [
      "Acceso al event log: por defecto la tabla del event log está oculta y solo puede consultarla con `event_log('<pipeline_id>')` el usuario con el que se ejecuta el pipeline (run-as user); no la ve cualquier usuario del workspace. No depende de las system tables. Para compartirla, publica el event log como tabla de Unity Catalog desde la configuración del pipeline y concede acceso a una vista sobre ella, no al log directamente.",
    ],
  },
  {
    kind: "boost",
    d: 9,
    title: "Diseño físico Delta / Iceberg y compactación",
    b: [
      "Cambiar las claves de Liquid Clustering: `ALTER TABLE t CLUSTER BY (store_key, date_key)` es una operación de metadatos y no reescribe los ficheros existentes; solo los datos nuevos (y los que reescriban `OPTIMIZE`) usan las claves nuevas. Para reagrupar todos los datos ya escritos con las claves nuevas se ejecuta `OPTIMIZE t FULL`. El historial no se pierde y las claves se pueden cambiar en cualquier momento tras crear la tabla.",
    ],
  },
  {
    kind: "boost",
    d: 9,
    title: "Materialized Views + Unity Catalog Metric Views",
    b: [
      "Consultar una metric view: `SELECT *` no está soportado. Hay que listar los campos explícitamente: las dimensiones se seleccionan y agrupan con `GROUP BY` (o `GROUP BY ALL`) y cada medida se envuelve en `MEASURE()`, p. ej. `SELECT region, MEASURE(gross_margin) FROM sales_metrics GROUP BY region`. Usar `SUM(gross_margin)` o `AVG(gross_margin)` sobre una medida tampoco vale: una medida no es una columna normal y se agrega solo con `MEASURE()`.",
    ],
  },
];
