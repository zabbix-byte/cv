import type { DomainPractice } from "./types";

// S2: Data Ingestion & Acquisition.
export const S2: DomainPractice = {
"Auto Loader": {
g:[
{k:"table",t:"Qué hace _rescued_data (modo rescue)",cols:["id","name","_rescued_data"],rows:[["1","ana","NULL"],["2","luis","{\"email\":\"l@x.com\",\"_file_path\":\"/Volumes/.../b.json\"}"]],hl:[1],note:"La tabla se creó con id y name. El fichero b.json trae un campo email que no está en el esquema: no falla, no cambia el esquema y no se pierde. Acaba como JSON en la columna de rescate, junto con la ruta del fichero."},
{k:"table",t:"schemaEvolutionMode: qué pasa cuando aparece una columna nueva",cols:["Modo","Esquema","El stream","Dato nuevo"],rows:[["addNewColumns (por defecto sin esquema)","Evoluciona","Falla con UnknownFieldException; al reiniciar sigue con el esquema nuevo","Columna nueva"],["rescue","Fijo","No falla","_rescued_data"],["failOnNewColumns","Fijo","Falla y no arranca hasta cambiar el esquema o quitar el fichero","Nada hasta arreglarlo"],["none (por defecto con esquema)","Fijo","No falla","Se ignora salvo que definas rescuedDataColumn"]],hl:[1]},
{k:"compare",t:"Cómo descubre ficheros nuevos",cols:[["Directory listing (por defecto)",["Lista el directorio en cada micro-batch","Arranca rápido, sin permisos extra","Con decenas de millones de ficheros el listado domina el tiempo"]],["File notification / file events",["Se entera por eventos de la nube","Más rápido y escalable; recomendado para la mayoría de cargas","Se puede cambiar de modo al reiniciar sin perder exactly-once"]]]}],
q:["Auto Loader: directoryListing vs. fileNotification.","Auto Loader: schemaEvolutionMode y columna _rescued_data."],
r:[
{q:"Un stream de Auto Loader usa el modo por defecto (sin esquema declarado). Un productor añade el campo email a un JSON nuevo. ¿Qué ocurre?",
code:`(spark.readStream.format("cloudFiles")
   .option("cloudFiles.format", "json")
   .option("cloudFiles.schemaLocation", "/Volumes/main/meta/orders_schema")
   .load("/Volumes/main/raw/orders/"))`,
o:[["El stream falla con UnknownFieldException tras registrar la columna nueva; al reiniciar sigue con el esquema evolucionado","Correcta. addNewColumns es el modo por defecto cuando no hay esquema: falla una vez y se recupera al reiniciar (por eso se recomienda ejecutarlo en un Job)."],
["Sigue funcionando y email va a _rescued_data","Eso es el modo rescue, que hay que pedir explícitamente."],
["Ignora el campo en silencio","Ese es el comportamiento de none, no el modo por defecto."],
["Falla y no vuelve a arrancar hasta cambiar el esquema a mano","Eso describe failOnNewColumns. Con addNewColumns el reinicio funciona solo."]]},
{q:"Debes cumplir tres cosas: el stream nunca se para por columnas nuevas, el esquema de la tabla no cambia y no se pierde ningún dato. ¿Qué configuras?",
o:[["cloudFiles.schemaEvolutionMode = rescue","Correcta. En rescue no se evoluciona el esquema, no se falla y lo nuevo se guarda como JSON en _rescued_data."],
["cloudFiles.schemaEvolutionMode = none","none tampoco falla ni evoluciona, pero descarta lo nuevo salvo que definas rescuedDataColumn."],
["cloudFiles.schemaEvolutionMode = failOnNewColumns","Para el stream con cada columna nueva: justo lo que no quieres."],
["cloudFiles.schemaEvolutionMode = addNewColumns","Cambia el esquema de la tabla y además falla una vez."]]},
{q:"El bucket tiene 40 millones de ficheros y llegan 200.000 nuevos por hora. Cada micro-batch tarda casi todo el tiempo en listar. ¿Qué cambio ayuda más?",
o:[["Pasar a file notification (file events) para descubrir ficheros por eventos","Correcta. Evita listar el directorio completo y escala mejor."],
["cloudFiles.maxFilesPerTrigger = 1","Reduce el trabajo por lote pero no el coste del listado."],
["Borrar el checkpoint para que reconstruya su índice","Reprocesaría los 40M de ficheros y no cambia cómo se descubren."],
["Cambiar a spark.read.json cada hora","Pierdes el seguimiento incremental de ficheros ya procesados."]]},
{q:"El esquema dice id INT, pero un fichero trae id con el valor texto 12x y rescue está activo. ¿Qué pasa con ese dato?",
o:[["No tumba el stream: el valor que no encaja se recoge en _rescued_data","Correcta. _rescued_data captura columnas que no están en el esquema, desajustes de tipo y de mayúsculas."],
["El stream falla siempre con un error de cast","Con la columna de rescate habilitada los desajustes de tipo no lanzan error; solo el JSON corrupto sí."],
["Auto Loader cambia el tipo de id a STRING en el esquema","En rescue el esquema no evoluciona."],
["La fila se descarta sin dejar rastro","Se rescata, no se descarta."]]}],
e:{code:`# Free Edition (serverless). CELDA 1: pega hasta la marca de CELDA 2.
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.dp_lab")
base = "/Volumes/workspace/default/dp_lab/al"
dbutils.fs.rm(base, True)
dbutils.fs.put(base + "/in/a.json", '{"id":1,"name":"ana"}', True)

def run(mode):
    q = (spark.readStream.format("cloudFiles")
         .option("cloudFiles.format", "json")
         .option("cloudFiles.schemaLocation", f"{base}/schema_{mode}")
         .option("cloudFiles.schemaEvolutionMode", mode)
         .option("cloudFiles.schemaHints", "id INT")   # sin esto el JSON infiere id como texto
         .load(base + "/in")
         .writeStream.option("checkpointLocation", f"{base}/chk_{mode}")
         .option("mergeSchema", "true")
         .trigger(availableNow=True)
         .toTable(f"workspace.default.al_{mode}"))
    q.awaitTermination()

# 1) Primera carga en dos tablas: una por modo
run("rescue"); run("addNewColumns")

# 2) Llega un fichero con un campo nuevo
dbutils.fs.put(base + "/in/b.json", '{"id":2,"name":"luis","email":"l@x.com"}', True)
run("rescue")

# ---------- CELDA 2 (nueva celda) ----------
# 3) PREDICE: ¿qué hace addNewColumns con el campo nuevo?
run("addNewColumns")

# ---------- CELDA 3 (nueva celda) ----------
# 4) Reinicio: la misma llamada otra vez
run("addNewColumns")
spark.table("workspace.default.al_rescue").show(truncate=False)
spark.table("workspace.default.al_addNewColumns").show(truncate=False)`,
steps:["Antes de ejecutar el paso 3, escribe qué columnas esperas en cada tabla y si algún modo falla.",
"Ejecuta la CELDA 1 y luego la CELDA 2. La CELDA 2 falla a propósito con `UNKNOWN_FIELD_EXCEPTION.NEW_FIELDS_IN_RECORD_WITH_FILE_PATH`: Auto Loader ya ha guardado el esquema con `email`, pero detiene el stream. Ejecuta la CELDA 3 (el mismo `run` otra vez): ahora funciona. Compara: `al_addNewColumns` tiene la columna `email` nueva y `al_rescue` no tiene columna nueva, el email queda dentro de `_rescued_data`.",
"Rómpelo con `failOnNewColumns`: en una celda nueva ejecuta `dbutils.fs.rm(base + \"/in/b.json\")`, luego `run(\"failOnNewColumns\")` (primera carga solo con a.json), vuelve a crear b.json con `dbutils.fs.put(base + \"/in/b.json\", '{\"id\":2,\"name\":\"luis\",\"email\":\"l@x.com\"}', True)` y ejecuta otra vez `run(\"failOnNewColumns\")`: falla. Reinicia sin tocar nada: sigue fallando, a diferencia de `addNewColumns`. Según la documentación solo vuelve a arrancar si actualizas el esquema o quitas el fichero que lo rompe.",
"Prueba un tipo incorrecto: escribe `c.json` en `base + \"/in\"` con `{\"id\":\"12x\",\"name\":\"eva\"}` y ejecuta `run(\"rescue\")`. Consulta `spark.table(\"workspace.default.al_rescue\").show(truncate=False)`: `id` sale NULL y el valor original queda en `_rescued_data`.",
"En serverless el trigger es `availableNow` (no hay `processingTime`). File notification no se prueba en este experimento.",
"Limpia (celda `%sql` o `spark.sql(...)`): `DROP TABLE` de `workspace.default.al_rescue`, `al_addNewColumns` y `al_failOnNewColumns` (una a una) y `DROP VOLUME workspace.default.dp_lab` (borra también ficheros y checkpoints)."]}},

"Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)": {
g:[
{k:"flow",t:"De un mensaje Kafka a columnas útiles",n:[["Topic Kafka","key y value son bytes"],["readStream","format kafka + bootstrap.servers + subscribe"],["CAST(value AS STRING)","bytes a texto JSON"],["from_json / parse_json","texto a STRUCT o VARIANT"],["Tabla Delta","bronze"]],note:"Sin el CAST, value es BINARY: ni se lee ni se parsea."},
{k:"compare",t:"startingOffsets: ¿se respeta?",cols:[["Primera vez (sin checkpoint)",["startingOffsets = earliest: lee todo el histórico","startingOffsets = latest: solo lo nuevo"]],["Reinicio (con checkpoint)",["Manda el offset guardado en el checkpoint","Cambiar a earliest no hace nada","Para backfill: checkpoint nuevo o lectura batch"]]]},
{k:"table",t:"Lo que devuelve la fuente Kafka (columnas relevantes)",cols:["key","value (binary)","CAST(value AS STRING)"],rows:[["0x6131","0x7b226964223a317d","{\"id\":1}"],["0x6132","0x7b226964223a327d","{\"id\":2}"]],note:"Lo que se ve crudo son bytes en hexadecimal; hay que castear a STRING antes de parsear."}],
q:["Ingesta desde Kafka con Structured Streaming y prioridad del checkpoint."],
r:[
{q:"Un stream lee un topic con startingOffsets latest. Para hacer backfill cambias a earliest y reinicias con el mismo checkpoint. No se procesa ningún mensaje antiguo. ¿Por qué?",
code:`(spark.readStream.format("kafka")
   .option("kafka.bootstrap.servers", "broker:9092")
   .option("subscribe", "orders")
   .option("startingOffsets", "earliest")
   .load()
 .writeStream.option("checkpointLocation", "/Volumes/main/chk/orders")
   .toTable("main.bronze.orders"))`,
o:[["startingOffsets solo cuenta al arrancar sin checkpoint; al reiniciar mandan los offsets guardados","Correcta. Para el backfill hace falta un checkpoint nuevo (o una lectura batch)."],
["Kafka borra los mensajes en cuanto un consumidor los lee","La retención depende del topic, no del consumo."],
["Hay que castear value a STRING para que earliest funcione","El CAST afecta al parseo, no a qué offsets se leen."],
["earliest solo existe para Kinesis","earliest es un valor válido de startingOffsets en Kafka."]]},
{q:"Lees Kafka y aplicas from_json directamente sobre la columna value, sin más. ¿Qué ocurre?",
code:`df = spark.readStream.format("kafka") \\
    .option("kafka.bootstrap.servers", "broker:9092") \\
    .option("subscribe", "orders").load()
df.select(F.from_json("value", "id INT").alias("j"))`,
o:[["Falla: value es BINARY y from_json espera un STRING; hay que hacer CAST(value AS STRING)","Correcta. key y value llegan siempre como arrays de bytes."],
["Funciona: Spark decodifica el binario como UTF-8 solo","No lo hace; el docs indica que se deserializan siempre como byte arrays y hay que castearlos."],
["Funciona, pero solo si el topic tiene una partición","El número de particiones no cambia el tipo de value."],
["Falla porque from_json no existe en streaming","from_json funciona igual en streaming y en batch."]]},
{q:"Quieres suscribirte a todos los topics cuyo nombre empieza por orders_. ¿Qué opción de Kafka usas?",
o:[["subscribePattern con una regex Java, por ejemplo orders_.*","Correcta. Hay que indicar una sola de subscribe, subscribePattern o assign."],
["subscribe con el valor orders_*","subscribe es una lista de nombres exactos separados por comas, no un patrón."],
["assign con el nombre del topic","assign recibe un JSON con topics y particiones concretas."],
["kafka.bootstrap.servers con el patrón","Esa opción es la lista host:puerto de los brokers."]]}],
e:{code:`# Kafka no es utilizable en Free Edition (no hay broker). Este experimento reproduce las dos ideas con datos propios:
# value binario y prioridad del checkpoint (aqui con una tabla Delta como fuente).
from pyspark.sql import functions as F
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.dp_lab")
chk = "/Volumes/workspace/default/dp_lab/kchk"
dbutils.fs.rm(chk, True)
spark.sql("DROP TABLE IF EXISTS workspace.default.kdest")
spark.sql("DROP TABLE IF EXISTS workspace.default.kmsgs")   # empezar de cero: las versiones Delta cuentan desde 0

# 1) value como BINARY
spark.sql("""CREATE TABLE workspace.default.kmsgs AS
SELECT CAST('k1' AS BINARY) AS key, CAST('{"id":1}' AS BINARY) AS value""")
d = spark.table("workspace.default.kmsgs")
d.show(truncate=False)
d.select(F.from_json(F.col("value").cast("string"), "id INT").alias("j")).show()

# 2) historia en la fuente y startingVersion
spark.sql("INSERT INTO workspace.default.kmsgs SELECT CAST('k2' AS BINARY), CAST('{\\"id\\":2}' AS BINARY)")
spark.sql("INSERT INTO workspace.default.kmsgs SELECT CAST('k3' AS BINARY), CAST('{\\"id\\":3}' AS BINARY)")

def run(version):
    (spark.readStream.option("startingVersion", version).table("workspace.default.kmsgs")
     .writeStream.option("checkpointLocation", chk).trigger(availableNow=True)
     .toTable("workspace.default.kdest").awaitTermination())

run(2)   # PREDICE cuantas filas habra en kdest
print(spark.table("workspace.default.kdest").count())
run(0)   # reinicio con el mismo checkpoint pidiendo todo el historico
print(spark.table("workspace.default.kdest").count())`,
steps:["Kafka no está disponible en Free Edition: no hay broker al que conectar. Se usa una tabla Delta como fuente: la opción `startingVersion` de una lectura streaming de Delta hace el papel de `startingOffsets` (es la versión de la tabla desde la que se empieza a leer, inclusive) y el checkpoint se comporta igual.",
"Ejecuta el bloque 1. Observa que `value` se imprime como bytes (BINARY) y que `from_json` solo funciona tras `cast(\"string\")`. Prueba a quitar el `cast` y lee el error.",
"Antes de ejecutar `run(2)`, predice el recuento: la tabla tiene la versión 0 (k1), la 1 (k2) y la 2 (k3), así que `startingVersion` 2 lee solo k3 (esperado: 1 fila). Ejecuta y comprueba.",
"Ejecuta `run(0)` con el mismo checkpoint: ¿aumenta el recuento? (esperado: sigue en 1). ¿Qué manda, la opción o el checkpoint?",
"Rómpelo a propósito: borra el checkpoint (`dbutils.fs.rm(chk, True)`), ejecuta `spark.sql(\"DROP TABLE workspace.default.kdest\")` y luego `run(0)`. Ahora sí se lee el histórico entero (esperado: 3 filas).",
"Limpia (`spark.sql(...)` o celda `%sql`): `DROP TABLE workspace.default.kmsgs`, `DROP TABLE workspace.default.kdest` y `DROP VOLUME workspace.default.dp_lab`."]}},

"Lakeflow Connect (CDC gestionado)": {
g:[
{k:"flow",t:"Arquitectura de un conector de base de datos",n:[["Base de datos origen","SQL Server, MySQL, PostgreSQL"],["Ingestion gateway","job continuo que extrae los cambios"],["Staging","almacenamiento intermedio"],["Pipeline de ingesta gestionado","aplica los cambios"],["Streaming tables en Unity Catalog","destino"]],note:"Los conectores de SaaS (Salesforce, Workday) no necesitan gateway ni staging: solo conexión, pipeline y tablas destino."},
{k:"compare",t:"Conector de base de datos vs. conector SaaS",cols:[["Base de datos",["Ingestion gateway + staging","El gateway corre como tarea continua en su propio job","Captura de cambios continua"]],["SaaS",["Conexión + pipeline de ingesta + tablas destino","Sin gateway"]]]}],
q:["Lakeflow Connect: CDC gestionado desde SQL Server, MySQL y PostgreSQL."],
r:[
{q:"Un equipo quiere replicar continuamente inserciones, actualizaciones y borrados de PostgreSQL a Unity Catalog, sin escribir código de CDC propio. ¿Qué elige?",
o:[["Lakeflow Connect con el conector gestionado de PostgreSQL","Correcta. El gateway extrae los cambios y un pipeline de ingesta gestionado los escribe en streaming tables."],
["Un Auto Loader sobre un volcado diario de la base","Solo ve ficheros, no los cambios de la base, y no es CDC continuo."],
["Lakehouse Federation sobre la base","Federation consulta en el sitio sin mover datos; no replica."],
["Un clean room con la base de datos","Los clean rooms son para colaboración con privacidad, no para ingesta."]]},
{q:"¿Qué componente extra tienen los conectores de base de datos que no tienen los de SaaS?",
o:[["Un ingestion gateway con almacenamiento de staging","Correcta. El gateway corre como tarea continua en su propio job y captura los cambios."],
["Un SQL warehouse dedicado","No forma parte de la arquitectura descrita."],
["Un clean room central","No tiene relación con la ingesta."],
["Un foreign catalog","Eso es de Lakehouse Federation, no de Lakeflow Connect."]]},
{q:"Intentas probar un conector CDC de base de datos en Databricks Free Edition. ¿Qué te encuentras?",
o:[["No está soportado: su ingestion gateway corre en compute clásico y Free Edition solo tiene serverless","Correcta. La página de limitaciones de Free Edition lo indica expresamente."],
["Funciona, pero solo con una tabla","No hay tal límite: el conector no se admite."],
["Funciona, pero con el gateway en el driver del notebook","No existe esa opción."],
["Funciona igual que en un workspace de pago","Free Edition tiene solo compute serverless."]]}]},

"OpenSharing, Clean Rooms y Lakehouse Federation": {
g:[
{k:"flow",t:"Compartir una tabla con OpenSharing",n:[["CREATE SHARE","contenedor de activos"],["ALTER SHARE ... ADD TABLE","qué se comparte"],["CREATE RECIPIENT","quién recibe"],["GRANT SELECT ON SHARE","permiso"]],note:"No hay copia de datos: el destinatario lee los datos vivos en modo solo lectura."},
{k:"compare",t:"Databricks-to-Databricks vs. Databricks-to-Open",cols:[["Databricks-to-Databricks (D2D)",["Destinatario con workspace con Unity Catalog","Sin token: se usa su sharing identifier","Admite tablas, vistas, volúmenes, modelos y notebooks"]],["Open sharing",["Destinatario con Spark, pandas, Power BI u otro cliente","Token de larga duración o federación OIDC","Solo tablas (Delta o Iceberg gestionadas) y vistas"]]]},
{k:"compare",t:"Tres formas de colaborar con datos de otros",cols:[["OpenSharing",["Das acceso de lectura a tus datos","El otro ve los datos"]],["Clean Rooms",["Los datos se combinan en una sala central aislada","Nadie ve las tablas del otro","Solo se ejecutan notebooks aprobados por todos","Salen tablas de salida de solo lectura"]],["Lakehouse Federation",["Consultas una base externa en el sitio","CREATE CONNECTION, luego CREATE FOREIGN CATALOG","Solo lectura"]]]}],
q:["OpenSharing: Databricks-to-Open vs. Databricks-to-Databricks.","Clean Rooms para colaboración con preservación de privacidad.","Lakehouse Federation: CREATE CONNECTION, CREATE FOREIGN CATALOG y permisos UC."],
r:[
{q:"Un socio no usa Databricks y quiere leer una tabla tuya con pandas. ¿Cómo creas el destinatario?",
code:`CREATE SHARE partner_share;
ALTER SHARE partner_share ADD TABLE main.sales.orders;
CREATE RECIPIENT logistics_partner;
GRANT SELECT ON SHARE partner_share TO RECIPIENT logistics_partner;`,
o:[["Sin USING ID: es un destinatario de open sharing que se autentica con token o credencial OIDC","Correcta. USING ID con un sharing identifier es para D2D, y requiere Unity Catalog en el otro lado."],
["Hay que pedirle su sharing identifier","Eso es solo para Databricks-to-Databricks."],
["Debe crear primero un workspace de Databricks","Open sharing existe justo para quien no usa Databricks."],
["Hay que copiar la tabla a un bucket del socio","OpenSharing no replica datos."]]},
{q:"Un banco y una aseguradora quieren saber cuántos clientes comparten sin que ninguno vea las tablas del otro. ¿Qué usan?",
o:[["Clean Rooms","Correcta. Cada parte aporta tablas a una sala central aislada, se ejecutan notebooks aprobados y solo salen tablas de salida."],
["OpenSharing con un share por cada lado","Cada parte vería los datos de la otra."],
["Lakehouse Federation entre sus metastores","Federation lee una base externa, no resuelve privacidad entre empresas."],
["Un MERGE entre las dos tablas","Exigiría que una de las partes tuviera acceso completo a la otra."]]},
{q:"Quieres consultar una PostgreSQL de producción desde Databricks, sin copiar datos y con permisos de Unity Catalog. ¿Cuál es la secuencia correcta?",
o:[["CREATE CONNECTION, CREATE FOREIGN CATALOG USING CONNECTION y GRANT sobre el catálogo","Correcta. La conexión guarda la credencial, el foreign catalog expone la base y los GRANTs gobiernan el acceso (solo lectura)."],
["CREATE SHARE y GRANT SELECT ON SHARE","Eso comparte tus datos de Unity Catalog con otros."],
["Auto Loader apuntando al JDBC","Auto Loader lee ficheros en almacenamiento, no bases JDBC."],
["CREATE FOREIGN CATALOG sin conexión","El foreign catalog se crea sobre una conexión existente."]]},
{q:"Intentas escribir una fila en una tabla de un foreign catalog de Lakehouse Federation. ¿Qué pasa?",
o:[["Falla: la federación es de solo lectura","Correcta. La documentación indica que el soporte de escritura es no soportado (read-only)."],
["Funciona y escribe en la base remota","Las consultas federadas son solo lectura."],
["Se escribe en una copia local en Delta","Federation no mantiene copias."],
["Funciona si tienes USE CONNECTION","Ese privilegio no habilita escritura."]]}],
e:{code:`-- Free Edition (probado): se crean shares y se les añaden tablas y vistas, pero no destinatarios.
-- Clean Rooms no está soportado y Federation necesita una base externa.
CREATE TABLE IF NOT EXISTS workspace.default.share_demo AS SELECT 1 AS id, 'a' AS v;
CREATE SHARE IF NOT EXISTS dp_share;
ALTER SHARE dp_share ADD TABLE workspace.default.share_demo;   -- 1) PREDICE: ¿funciona?
GRANT USE CATALOG ON CATALOG workspace TO \`account users\`;
GRANT USE SCHEMA ON SCHEMA workspace.default TO \`account users\`;
ALTER SHARE dp_share ADD TABLE workspace.default.share_demo;   -- 2) y ahora
SHOW ALL IN SHARE dp_share;
CREATE RECIPIENT IF NOT EXISTS dp_recipient;                    -- 3) PREDICE`,
steps:["Ejecuta sentencia a sentencia (SQL editor, o selecciona cada una en una celda `%sql`). Clean Rooms no está soportado en Free Edition y Lakehouse Federation necesita una base externa, así que aquí solo se prueba OpenSharing.",
"Paso 1: el primer `ALTER SHARE ... ADD TABLE` falla con `PERMISSION_DENIED: ... please grant yourself USE_CATALOG / USE_SCHEMA privileges`. Para compartir una tabla, el dueño del share necesita `USE CATALOG` y `USE SCHEMA` concedidos de forma explícita; en Free Edition solo los tienes por un grupo interno del workspace (míralo con `SHOW GRANTS ON CATALOG workspace`).",
"Paso 2: tras los dos `GRANT` el mismo `ALTER SHARE` funciona. En `SHOW ALL IN SHARE` mira las columnas `type` (TABLE), `history_sharing` (ENABLED por defecto en tablas: el destinatario puede usar time travel) y `cdf_shared`.",
"Paso 3: `CREATE RECIPIENT` falla con `External Delta Sharing is not enabled on the metastore`. En Free Edition no puedes crear destinatarios; en un workspace de empresa lo habilita el admin del metastore. Para el examen: un destinatario abierto recibe un enlace de activación con su credencial, y uno Databricks-to-Databricks se crea con `CREATE RECIPIENT r USING ID '<sharing identifier>'`.",
"Rómpelo: ejecuta `CREATE OR REPLACE TEMP VIEW v_tmp AS SELECT 1 AS id` y luego `ALTER SHARE dp_share ADD VIEW v_tmp`: falla con `TABLE_DOES_NOT_EXIST`, porque una vista temporal no está en el catálogo. Con una vista normal (`CREATE VIEW workspace.default.v_share AS SELECT * FROM workspace.default.share_demo`) sí funciona, y avisa de que las vistas compartidas solo admiten parte de las funciones.",
"Limpia: `DROP SHARE IF EXISTS dp_share`, `DROP VIEW IF EXISTS workspace.default.v_share` y `DROP TABLE IF EXISTS workspace.default.share_demo`."]}},
};
