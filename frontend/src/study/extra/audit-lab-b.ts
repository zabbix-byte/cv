import type { Extra } from "./types";

// Puntos de teoría que los experimentos de los dominios 5 a 9 necesitan y las lecciones no explicaban.
export const EXTRA_AUDIT_LAB_B: Extra[] = [
  {
    kind: "boost",
    d: 5,
    title: "Liquid Clustering vs. Partitioning / ZORDER",
    b: [
      "Cómo comprobar un clustering: `DESCRIBE DETAIL tabla` devuelve, entre otras, las columnas `clusteringColumns` (las claves actuales) y `numFiles` (ficheros de la versión vigente). `ALTER TABLE ... CLUSTER BY (...)` cambia `clusteringColumns` sin reescribir ficheros, así que `numFiles` no cambia hasta el siguiente `OPTIMIZE`.",
      "El resultado de `OPTIMIZE` trae una fila con la columna `metrics` (`numFilesAdded`, `numFilesRemoved`, tamaños). Si repites `OPTIMIZE` sin datos nuevos, esas cifras son 0: es la señal de que es incremental. `DESCRIBE HISTORY tabla` también lista cada `OPTIMIZE` como una operación.",
      "`CREATE OR REPLACE TABLE` sobre una tabla que ya existe conserva su historial y sube la versión; `DROP TABLE` y `CREATE TABLE` empiezan otra vez en la versión 0. Importa al contar versiones en `DESCRIBE HISTORY`, `VERSION AS OF` o `table_changes`."
    ]
  },
  {
    kind: "boost",
    d: 5,
    title: "Deletion vectors, Predictive Optimization y tablas gestionadas",
    b: [
      "Dónde ver el efecto de un deletion vector: `DESCRIBE HISTORY tabla` y, en la fila del `MERGE`/`DELETE`, la columna `operationMetrics`. `numTargetDeletionVectorsAdded` cuenta los vectores creados; `numTargetFilesRemoved` y `numTargetRowsCopied` son las reescrituras de Parquet (0 con vectores, altos sin ellos).",
      "Predictive Optimization se activa en un catálogo o un esquema, no en una tabla: `ALTER SCHEMA catalogo.esquema ENABLE PREDICTIVE OPTIMIZATION` (o `ALTER CATALOG`). Las tablas gestionadas de Unity Catalog la heredan. En Free Edition no está verificado que se pueda activar a mano."
    ]
  },
  {
    kind: "boost",
    d: 5,
    title: "Delta cache y Change Data Feed",
    b: [
      "`table_changes('tabla', v_inicial)` lee el feed de cambios desde esa versión (también admite versión final). Pedir una versión anterior a la activación de `delta.enableChangeDataFeed` falla porque no se registraron cambios entonces. Una tabla creada con la propiedad ya puesta registra el feed desde la versión 0 (el CREATE).",
      "En cómputo serverless no hay control de la disk cache ni de los workers y no se puede usar `df.cache()` ni `CACHE TABLE`: el contraste entre disk cache y caché de Spark es solo teoría en Free Edition."
    ]
  },
  {
    kind: "boost",
    d: 5,
    title: "Query Profile y diagnóstico de rendimiento",
    b: [
      "Dónde abrir el Query Profile en serverless: en el enlace de rendimiento que aparece bajo la celda del notebook, o en Query History (menú Compute) abriendo la consulta. En el nodo `Scan` de la tabla, las métricas `Files pruned` y `Files read` muestran cuánto data skipping se aplicó. Una consulta repetida puede servirse de la caché de resultados y no tener perfil útil.",
      "Cómo leer un plan: `df.explain()` o `EXPLAIN SELECT ...` imprimen el plan físico. `BroadcastHashJoin` es el join con el lado pequeño difundido; `SortMergeJoin` precedido de nodos `Exchange` (shuffle) en ambos lados es el join sin difundir. La pista `/*+ BROADCAST(t) */` fuerza el primero y `/*+ MERGE(t) */` el segundo.",
      "En serverless no existe la Spark UI y la mayoría de las configuraciones de Spark no se pueden cambiar (solo unas pocas, como `spark.sql.shuffle.partitions` o `spark.sql.ansi.enabled`): por eso no se pueden tocar `autoBroadcastJoinThreshold` ni forzar skew o spill de forma fiable."
    ]
  },
  {
    kind: "boost",
    d: 6,
    title: "ABAC con governed tags, row filters y column masks",
    b: [
      "ANSI mode (`spark.sql.ansi.enabled`) está activado por defecto en serverless y en los SQL warehouses. Con ANSI activado, un row filter o una máscara cuyo parámetro tiene un tipo distinto al de la columna falla con un error de conversión; con ANSI desactivado, los valores no convertibles pasan a `NULL` en silencio (el caso de la lección). En serverless se puede cambiar con `SET spark.sql.ansi.enabled = false`.",
      "Simular a otro usuario con una sola cuenta: en la UDF compara `current_user()` con tu correo, o usa `is_account_group_member` con un grupo de cuenta al que pertenezcas o no. Cambiar la condición de la UDF con `CREATE OR REPLACE FUNCTION` basta para ver los dos resultados. Una máscara o un filtro se aplican también al propietario de la tabla."
    ]
  },
  {
    kind: "boost",
    d: 6,
    title: "Borrado GDPR (derecho al olvido)",
    b: [
      "`VACUUM tabla DRY RUN` lista los ficheros que borraría sin borrarlos: sirve para comprobar qué quedaría fuera con la retención actual.",
      "`VACUUM tabla RETAIN 0 HOURS` falla por la comprobación de retención. La lección la desactiva con `spark.databricks.delta.retentionDurationCheck.enabled = false`, pero en cómputo serverless esa configuración no se puede cambiar (solo unas pocas son modificables). Otra vía, sin verificar aquí, es bajar la retención de la tabla con `ALTER TABLE ... SET TBLPROPERTIES ('delta.deletedFileRetentionDuration' = 'interval 0 hours')`."
    ]
  },
  {
    kind: "boost",
    d: 7,
    title: "Herencia de permisos en Unity Catalog",
    b: [
      "`SHOW GRANTS ON <objeto>` devuelve las columnas `principal`, `actionType`, `objectType` y `objectKey` e incluye lo heredado. Un grant heredado se reconoce porque `objectType` y `objectKey` apuntan al objeto padre (esquema o catálogo) y no a la tabla. En Catalog Explorer, la pestaña `Permissions` del objeto muestra lo mismo y marca lo heredado.",
      "Un `REVOKE` sobre un hijo solo quita lo concedido directamente a ese hijo: no anula lo heredado del padre. Para excluir una tabla se revoca en el padre y se concede en las tablas que sí deben verse."
    ]
  },
  {
    kind: "boost",
    d: 7,
    title: "Tags y comentarios para la descubribilidad",
    b: [
      "Quitar una tag: `ALTER TABLE t UNSET TAGS ('clave')` o, para columna, `ALTER TABLE t ALTER COLUMN c UNSET TAGS ('clave')`. Comentarios y tags se ven en Catalog Explorer: pestaña `Overview` de la tabla y, por columna, en `Columns`."
    ]
  },
  {
    kind: "boost",
    d: 8,
    title: "Job Repair y parameter overrides",
    b: [
      "Parámetros de un job: se definen a nivel de job (`Job parameters`) y cada task de notebook los recibe como un parámetro con valor `{{job.parameters.nombre}}`, que el notebook lee con `dbutils.widgets.get('nombre')`. Para lanzar una ejecución con otro valor se usa la flecha junto a `Run now` > `Run now with different settings`.",
      "En la página de una ejecución fallida, `Repair run` abre un diálogo donde se eligen las tasks a reejecutar y se sobrescriben parámetros; el `Repair history` de la ejecución lista cada intento. Las tasks que dependían de una fallida aparecen como omitidas (`Upstream failed`)."
    ]
  },
  {
    kind: "boost",
    d: 8,
    title: "CI/CD con bundles y Databricks Git folders",
    b: [
      "Para practicar bundles en local: instala la CLI de Databricks, autentícate con `databricks auth login --host <url>` y trabaja en una carpeta con `databricks.yml` y los notebooks. `bundle deploy -t <target>` crea los recursos y `bundle destroy -t <target>` los borra. `bundle run` falla si el recurso aún no se ha desplegado en ese target."
    ]
  },
  {
    kind: "boost",
    d: 9,
    title: "Diseño físico Delta / Iceberg y compactación",
    b: [
      "Los pasos de este tema se pueden repetir con un bucle Python que llame a `spark.sql(f\"INSERT ...\")`. `DESCRIBE DETAIL` devuelve `numFiles` y `clusteringColumns`, y el resultado de `OPTIMIZE` incluye `numFilesAdded` y `numFilesRemoved`. `OPTIMIZE tabla FULL` reagrupa también los ficheros ya escritos con las claves nuevas. Liquid Clustering admite como máximo 4 claves."
    ]
  }
];
