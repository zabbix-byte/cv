import type { Extra } from "./types";

export const EXTRA_AUDIT_C: Extra[] = [
  {
    kind: "boost",
    d: 5,
    title: "Delta cache y Change Data Feed",
    b: [
      "El CDF solo registra los cambios ocurridos después de activar `delta.enableChangeDataFeed = true`. No reconstruye el histórico anterior: pedir con `table_changes('t', 5, 10)` versiones previas a la activación falla con error, y `OPTIMIZE` no crea feed retroactivo. Si necesitas cambios históricos, tienes que haber activado el CDF antes.",
      "Leer el CDF en streaming con `spark.readStream.option(\"readChangeFeed\", \"true\").table(...)`: en la primera ejecución el stream devuelve la instantánea actual de la tabla como filas `insert` y a partir de ahí los cambios posteriores (`update_preimage`, `update_postimage`, `delete`, etc.). `startingVersion` es opcional: sin él se arranca con esa instantánea.",
    ],
  },
  {
    kind: "boost",
    d: 5,
    title: "Query Profile y diagnóstico de rendimiento",
    b: [
      "El data skipping solo descarta un fichero si su rango min/max de la columna del filtro no puede contener el valor buscado. Si los datos se cargaron mezclados y cada fichero abarca todo el rango (por ejemplo todas las fechas), ningún fichero se puede descartar aunque el filtro sea un rango directo y `files pruned` sea 0. La solución es agrupar físicamente los datos por esa columna (`CLUSTER BY (event_date)` y `OPTIMIZE`) para que los ficheros tengan rangos disjuntos. Para un filtro directo, `files pruned = 0` tiene dos causas: función sobre la columna o ficheros con rangos solapados.",
    ],
  },
  {
    kind: "boost",
    d: 7,
    title: "Herencia de permisos en Unity Catalog",
    b: [
      "La propiedad (`OWNER`) no se hereda: si Marta crea una tabla en un esquema cuyo owner es Pedro, la owner de la tabla es Marta, no Pedro. El owner de un objeto padre (catálogo o esquema) puede gestionar todos los objetos hijos: en la práctica equivale a tener `MANAGE` sobre ellos, aunque Databricks no se lo concede de forma explícita. Puede dar permisos o transferir la propiedad, pero para leer datos sigue necesitando `USE CATALOG`, `USE SCHEMA` y `SELECT`. En resumen: owner solo del objeto que creaste o te transfirieron, `MANAGE` por herencia desde el padre.",
    ],
  },
  {
    kind: "boost",
    d: 7,
    title: "Tags y comentarios para la descubribilidad",
    b: [
      "Las vistas de `information_schema` (`column_tags`, `table_tags`...) y `system.information_schema` muestran el estado actual de las tags, no quién las cambió ni cuándo. Para el historial de asignaciones o cambios de tags (auditoría de acciones) se consultan las audit logs de la cuenta, en la system table `system.access.audit`. `DESCRIBE HISTORY` solo recoge operaciones Delta de la tabla y `SHOW TBLPROPERTIES` no muestra tags de Unity Catalog. Regla: estado actual = `information_schema`; historial de cambios = `system.access.audit`.",
    ],
  },
  {
    kind: "boost",
    d: 6,
    title: "ABAC con governed tags, row filters y column masks",
    b: [
      "Los tipos deben coincidir: el tipo del parámetro de la UDF de un row filter o column mask tiene que ser el de la columna. Con ANSI mode desactivado, si no coincide (por ejemplo la UDF recibe `dept INT` y la columna es STRING con 'exec'), el valor se convierte en silencio a `NULL` y la función se evalúa con NULL. Con `RETURN dept IS NULL` devolvería true para todas las filas y `SELECT *` devolvería TODAS las filas en vez de solo las NULL. Con ANSI mode activado el cast fallaría con error. Un filtro que devuelve true deja pasar la fila, así que un fallo de tipos puede exponer más datos de los previstos.",
    ],
  },
  {
    kind: "boost",
    d: 6,
    title: "Borrado GDPR (derecho al olvido)",
    b: [
      "Un stream que lee una tabla Delta (`readStream.table('bronze.users')`) asume que el origen solo recibe appends. Un `DELETE` o `UPDATE` en el origen genera un commit que modifica datos existentes y el stream falla en la siguiente ejecución. Con la opción `skipChangeCommits` el stream ignora esos commits, pero entonces el borrado NO se propaga: hay que borrar manualmente en la tabla derivada (streaming table, silver...). Es parte del flujo GDPR más allá de bronze.",
    ],
  },
  {
    kind: "boost",
    d: 8,
    title: "Job Repair y parameter overrides",
    b: [
      "Repair run no hace idempotentes las tasks: al reejecutar una task fallida, esta empieza desde el principio, así que si ya había escrito datos parciales antes de fallar (por ejemplo un `INSERT INTO`), esas filas pueden duplicarse. No hay rollback automático de lo escrito. Diseña las tasks para que repetirlas sea seguro: `INSERT OVERWRITE`, `replaceWhere`, `MERGE` por clave o escrituras con `txnAppId`/`txnVersion`, en lugar de `INSERT` simple. VACUUM y CDF no resuelven duplicados.",
    ],
  },
  {
    kind: "boost",
    d: 8,
    title: "CI/CD con bundles y Databricks Git folders",
    b: [
      "Variables de bundle en `databricks.yml`: se declaran en `variables:` con un `default`, se referencian como `${var.nombre}` en los recursos y se sobrescriben por entorno bajo `targets.<t>.variables`. Así hay una sola definición de recursos y un valor por target. Ejemplo: `variables: {catalog: {default: dev_sales}}`, `targets: {prod: {variables: {catalog: prod_sales}}}`, recurso con `catalog: ${var.catalog}`, y `databricks bundle deploy -t prod` resuelve `prod_sales`.",
      "Precedencia de una variable de bundle, de mayor a menor: 1) la opción `--var=\"catalog=x\"` del comando; 2) la variable de entorno `BUNDLE_VAR_catalog`; 3) el fichero `.databricks/bundle/<target>/variable-overrides.json`; 4) el valor en `targets.<t>.variables` (override del target); 5) el `default` declarado en `variables:` del nivel superior (o un `lookup`). Gana siempre la fuente más específica o más cercana al momento del despliegue. Si ninguna da valor y no hay default, el despliegue falla. No existe un flag `--catalog` ad hoc: los valores se pasan con `--var`. Otras alternativas como duplicar recursos o editar notebooks a mano rompen la fuente única.",
    ],
  },
];
