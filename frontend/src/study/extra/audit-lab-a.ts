import type { Extra } from "./types";

// Teaching points needed by the hands-on experiments of domains 1 to 4 (audit of the labs).
export const EXTRA_AUDIT_LAB_A: Extra[] = [
  {
    kind: "boost",
    d: 1,
    title: "UDFs: nativas, Python, Pandas y Unity Catalog",
    b: [
      "Cómo reconocer cada UDF en el plan físico (`df.explain()`): una Pandas UDF aparece como `ArrowEvalPython` y una Python UDF escalar como `BatchEvalPython`; una función nativa no genera ninguno de los dos. Si el tipo de retorno declarado en `@F.udf(\"int\")` no encaja con el valor que devuelve la función (por ejemplo un `float`), no hay error: la columna sale `NULL`.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
    b: [
      "Si la fuente de una Streaming Table recibe un `UPDATE` o un `DELETE`, la actualización falla porque el stream espera solo inserciones. Para recuperarla se lanza un Full refresh solo de esa tabla (en la pestaña Tables del panel inferior se selecciona la tabla y se elige Full refresh selection): borra sus datos y checkpoints y la reprocesa desde el estado actual de la fuente. La Materialized View no tiene este problema: se recalcula contra la fuente actual.",
      "Para ver cómo refrescó una MV: `SELECT timestamp, details:planning_information FROM event_log(TABLE(catalogo.esquema.mv)) WHERE event_type = 'planning_information'`. Indica la técnica elegida (incremental o `COMPLETE_RECOMPUTE`) y el motivo. `event_log()` solo la consulta el usuario con el que se ejecuta el pipeline. En tablas muy pequeñas es normal el recálculo completo.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "Structured Streaming stateful",
    b: [
      "El watermark se calcula al final de cada micro-batch con el máximo `event_time` visto y se aplica en el SIGUIENTE batch. Con `availableNow` y un solo batch, las ventanas pueden no salir en la primera ejecución: al volver a lanzar la consulta con el mismo checkpoint se restaura el watermark y se emiten. Cambiar las claves de agrupación con el mismo checkpoint falla por incompatibilidad con el estado guardado.",
    ],
  },
  {
    kind: "boost",
    d: 2,
    title: "Auto Loader",
    b: [
      "Con JSON o CSV, Auto Loader infiere por defecto todas las columnas como STRING (salvo `cloudFiles.inferColumnTypes = true`); por eso un valor como `12x` no se rescata en una columna `id` inferida. Para fijar un tipo sin declarar todo el esquema se usa `cloudFiles.schemaHints` (por ejemplo `\"id INT\"`): entonces el valor que no encaja va a `_rescued_data` y `id` queda NULL.",
      "En Python, un fallo de un stream (por ejemplo `UnknownFieldException` con `addNewColumns`) llega al notebook como una excepción de la consulta de streaming; su mensaje trae el nombre de la excepción original.",
    ],
  },
  {
    kind: "boost",
    d: 2,
    title: "Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)",
    b: [
      "Equivalente para una tabla Delta como fuente de un stream: `spark.readStream.option(\"startingVersion\", n).table(...)` empieza a leer desde la versión `n` de la tabla (inclusive), como `startingOffsets` en Kafka. Igual que en Kafka, solo cuenta al arrancar sin checkpoint: con checkpoint existente manda el checkpoint.",
    ],
  },
  {
    kind: "boost",
    d: 2,
    title: "OpenSharing, Clean Rooms y Lakehouse Federation",
    b: [
      "Solo los objetos persistentes del catálogo se pueden añadir a un share: tablas (`ALTER SHARE s ADD TABLE`), vistas (`ADD VIEW`), volúmenes, modelos; una vista temporal (`TEMP VIEW`) no es un objeto del catálogo y se rechaza. `DESCRIBE RECIPIENT r` muestra, para un destinatario abierto, un enlace de activación desde el que descarga su credencial; un destinatario D2D se crea con `USING ID` y no tiene ese enlace.",
    ],
  },
  {
    kind: "boost",
    d: 3,
    title: "Expectativas de calidad (warn, drop, fail, cuarentena)",
    b: [
      "Dónde ver las métricas: en el panel inferior del pipeline, pestaña Tables, columna Expectations, enlace View data quality (porcentaje escrito y descartado y recuento de fallos por expectativa). En pipelines solo SQL las métricas pueden no aparecer en la UI y se leen del event log. Con `FAIL UPDATE` no se registran métricas. Una expectativa se evalúa solo sobre los registros que procesa cada actualización: en una streaming table, las filas ya procesadas no se reevalúan al añadir una regla nueva.",
    ],
  },
  {
    kind: "boost",
    d: 4,
    title: "Event log de pipelines",
    b: [
      "Columnas útiles del event log: `timestamp`, `event_type`, `level` (INFO, WARN, ERROR), `message` y `details` (JSON). Los fallos de una actualización se localizan con `WHERE level = 'ERROR'`. Con `ON VIOLATION FAIL UPDATE` no se registran métricas de calidad de esa expectativa; en una MV de pocos datos, un resultado vacío en `data_quality` puede deberse a eso o a que las métricas viajan en otro evento `flow_progress` del mismo update.",
    ],
  },
];
