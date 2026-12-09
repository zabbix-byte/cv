import type { DomainPractice } from "./types";

// S1: Developing Code for Data Processing using Python and SQL.
export const S1: DomainPractice = {
"UDFs: nativas, Python, Pandas y Unity Catalog": {
g:[
{k:"flow",t:"Por dónde viajan los datos en una Python UDF",n:[["Executor (JVM)","las filas viven aquí"],["Serializar","fila a fila (pickle)"],["Proceso Python","tu función, una fila cada vez"],["Deserializar","vuelta a la JVM"]],note:"Una Pandas UDF hace el mismo viaje, pero en lotes columnares con Apache Arrow. Una función nativa no sale nunca de la JVM."},
{k:"bars",t:"Coste relativo (cuanto más larga, más lenta)",n:[["Función nativa",10,"Catalyst la optimiza, sin salir de la JVM"],["Pandas UDF",35,"lotes por Arrow, vectorizada"],["Python UDF",100,"fila a fila, caja negra para Catalyst"]],note:"Orientativo: la diferencia real depende de los datos y del cómputo. Mídelo en el experimento."},
{k:"compare",t:"¿Dónde vive cada UDF?",cols:[["spark.udf.register",["Temporal: solo en tu sesión","Sin permisos ni linaje","No existe en un SQL warehouse"]],["Función de Unity Catalog",["`CREATE FUNCTION cat.sch.f`","Se da con `GRANT EXECUTE`","Visible desde warehouses, notebooks y pipelines","Sirve como máscara o filtro de fila"]]]}],
q:["UDFs: Python escalar vs. Pandas UDF (Arrow) vs. funciones nativas.","UDFs gobernadas en Unity Catalog (SQL/Python) frente a UDFs de sesión."],
r:[
{q:"Sobre 10 millones de filas calculas el precio con IVA de tres formas. Ordénalas de más rápida a más lenta.",
code:`from pyspark.sql import functions as F
import pandas as pd

@F.udf("double")
def iva_py(p): return p * 1.21

@F.pandas_udf("double")
def iva_pd(p: pd.Series) -> pd.Series: return p * 1.21

df.withColumn("v", F.col("precio") * 1.21)   # A: nativa
df.withColumn("v", iva_pd("precio"))         # B: Pandas UDF
df.withColumn("v", iva_py("precio"))         # C: Python UDF`,
o:[["A (nativa) > B (Pandas UDF) > C (Python UDF)","Correcta. La nativa se queda en la JVM y Catalyst la optimiza. La Pandas UDF envía lotes por Apache Arrow. La Python UDF serializa fila a fila: es la más lenta."],
["B > A > C","Una Pandas UDF nunca gana a una función nativa: los datos siguen saliendo de la JVM hacia Python."],
["C > B > A","Al revés: la Python UDF escalar es la más lenta por la serialización fila a fila."],
["Las tres tardan igual: Spark las compila todas a la misma JVM","Spark no puede compilar código Python a la JVM. Para Catalyst, una UDF es una caja negra."]]},
{q:"En un notebook registras una función y luego un analista la llama desde un SQL warehouse. ¿Qué pasa?",
code:`# Notebook
spark.udf.register("norm", lambda t: t.replace(" ", ""))

-- SQL warehouse (otra sesión)
SELECT norm(telefono) FROM clientes;`,
o:[["Falla: el warehouse no encuentra la función norm","Correcta. spark.udf.register crea una función temporal que solo existe en la sesión del notebook. Para compartirla tiene que ser una función de Unity Catalog (CREATE FUNCTION)."],
["Funciona, porque Unity Catalog guarda la función automáticamente","register no crea nada en Unity Catalog: es una función temporal de sesión."],
["Funciona, pero más lento porque se ejecuta en el driver","No llega a ejecutarse: en otra sesión la función no existe."],
["Funciona solo si el analista es admin del workspace","No es un problema de permisos: la función simplemente no existe fuera de la sesión."]]},
{q:"Creas la función de Unity Catalog main.util.normalize_phone. El grupo analistas ya tiene USE CATALOG en main y USE SCHEMA en main.util, pero al llamarla recibe PERMISSION_DENIED. ¿Qué falta?",
o:[["GRANT EXECUTE ON FUNCTION main.util.normalize_phone TO analistas","Correcta. Las funciones de Unity Catalog se invocan con el privilegio EXECUTE (además de USE CATALOG y USE SCHEMA en sus padres)."],
["GRANT SELECT ON FUNCTION main.util.normalize_phone TO analistas","SELECT es para tablas y vistas. Una función pide EXECUTE."],
["GRANT USAGE ON SCHEMA main.util TO analistas","USAGE es del metastore Hive heredado. En Unity Catalog es USE SCHEMA, y ya lo tienen."],
["Nada: hay que copiar la función al esquema personal de cada analista","Duplicar la lógica rompe el gobierno centralizado. Basta con dar EXECUTE."]]},
{q:"Esta UDF de máscara se aplica a la columna email. admins es un grupo de cuenta (no local del workspace). ¿Qué ven los miembros de admins?",
code:`CREATE FUNCTION main.sec.mask_email(email STRING)
RETURNS STRING
RETURN CASE WHEN is_member('admins') THEN email ELSE '***' END;

ALTER TABLE main.crm.clientes ALTER COLUMN email SET MASK main.sec.mask_email;`,
o:[["'***', igual que el resto: is_member solo mira grupos locales del workspace","Correcta. Con grupos de cuenta hay que usar is_account_group_member('admins')."],
["El email real, porque son admins","Solo si admins fuera un grupo local del workspace. Con un grupo de cuenta, is_member devuelve false."],
["Un error: las máscaras no pueden llamar a funciones","Las máscaras son UDFs SQL y pueden usar is_member o is_account_group_member."],
["NULL, porque la máscara no tiene ELSE válido","El ELSE devuelve '***': nunca sale NULL por la máscara."]]}],
e:{code:`# Pégalo en un notebook de Databricks Free Edition (serverless). Ejecuta bloque a bloque.
import time
import pandas as pd
from pyspark.sql import functions as F

df = spark.range(10_000_000).withColumn("precio", F.rand() * 100)

@F.udf("double")
def iva_py(p):
    return p * 1.21

@F.pandas_udf("double")
def iva_pd(p: pd.Series) -> pd.Series:
    return p * 1.21

def cronometra(nombre, col):
    t = time.time()
    df.select(F.sum(col)).collect()
    print(f"{nombre:<12} {time.time() - t:6.1f} s")

# 1) PREDICE el orden antes de ejecutar
cronometra("nativa", F.col("precio") * 1.21)
cronometra("pandas_udf", iva_pd("precio"))
cronometra("python_udf", iva_py("precio"))

# 2) Mira el plan: busca ArrowEvalPython y BatchEvalPython
df.select(iva_pd("precio"), iva_py("precio")).explain()

# 3) Función gobernada en Unity Catalog (Free Edition trae el catálogo workspace)
spark.sql("""
CREATE OR REPLACE FUNCTION workspace.default.con_iva(p DOUBLE)
RETURNS DOUBLE
RETURN p * 1.21
""")
spark.sql("SELECT workspace.default.con_iva(100) AS v").show()

# 4) Sesión temporal: esto funciona aquí... pruébalo luego en el SQL editor
spark.udf.register("iva_tmp", lambda p: p * 1.21, "double")
spark.sql("SELECT iva_tmp(100) AS v").show()`,
steps:["Antes de ejecutar el bloque 1, escribe en un comentario qué orden esperas. Luego compáralo con los tres tiempos impresos (el primero incluye el arranque de la sesión: repite el bloque 1 una segunda vez para comparar mejor).",
"En el bloque 2, el plan impreso (`explain()`) es texto: busca en él las líneas `ArrowEvalPython` (Pandas UDF) y `BatchEvalPython` (Python UDF). La función nativa no genera ninguna de las dos.",
"Rómpelo: cambia `@F.udf(\"double\")` por `@F.udf(\"int\")`, vuelve a ejecutar la celda de definición y luego `df.select(iva_py(\"precio\")).show(3)`. No hay error: la columna sale `NULL` porque el valor `float` no encaja en el tipo declarado. Vuelve a poner `\"double\"` al acabar.",
"Abre el SQL editor (barra lateral, SQL Editor, con el SQL warehouse de Free Edition) y ejecuta `SELECT iva_tmp(100)`: falla porque la función solo existe en la sesión del notebook. Luego ejecuta `SELECT workspace.default.con_iva(100)`: funciona. ¿Por qué una sí y la otra no?",
"Limpia al acabar, en una celda `%sql` o con `spark.sql(...)`: `DROP FUNCTION workspace.default.con_iva`. La función `iva_tmp` desaparece con la sesión."]}},

"Declarative Automation Bundles (databricks.yml)": {
g:[
{k:"tree",t:"Anatomía de un databricks.yml",n:[[0,"databricks.yml","raíz del proyecto"],[1,"bundle","nombre del bundle"],[1,"variables","con `default`; se referencian como `${var.nombre}`"],[1,"include / artifacts","otros YAML y wheels a construir"],[1,"resources","jobs, pipelines… definidos UNA sola vez"],[1,"targets","dev, prod…"],[2,"mode","development o production"],[2,"variables","override del valor por entorno"]],note:"Un solo bloque `resources`; lo que cambia entre entornos va en `targets` y en variables."},
{k:"flow",t:"Ciclo de vida con la CLI",n:[["init","plantilla del proyecto"],["validate","comprueba la configuración"],["deploy -t prod","sube recursos al workspace"],["run -t prod job","ejecuta lo YA desplegado"],["destroy","borra lo desplegado"]],note:"`run` no despliega: si cambias el YAML, haz `deploy` antes."},
{k:"table",t:"Quién gana cuando una variable tiene varios valores (de mayor a menor prioridad)",cols:["Prioridad","Origen","Ejemplo"],rows:[["1","opción `--var`","`--var=\"catalog=qa\"`"],["2","variable de entorno","`BUNDLE_VAR_catalog=qa`"],["3","fichero de overrides","`.databricks/bundle/<target>/variable-overrides.json`"],["4","`targets.<t>.variables`","`catalog: prod_sales`"],["5","`default` de la variable","`catalog: dev_sales`"]],hl:[0],note:"La CLI se detiene en el primer origen que encuentra."}],
q:["Declarative Automation Bundles: variables, targets (dev/staging/prod) y overrides por entorno."],
r:[
{q:"Tu bundle declara la variable `catalog` con default `dev_sales` y el target prod la sobrescribe con `prod_sales`. ¿En qué catálogo escribe el job con este comando?",
code:`databricks bundle deploy -t prod --var="catalog=qa_sales"`,
o:[["qa_sales: `--var` tiene más prioridad que el override del target y que el default","Correcta. Orden: `--var`, variables de entorno BUNDLE_VAR_, fichero de overrides, `targets.<t>.variables` y por último el default."],
["prod_sales, porque el target prod manda siempre","El override del target es de prioridad baja: cualquier `--var` lo supera."],
["dev_sales, porque es el default","El default es el último recurso, solo se usa si nada más define la variable."],
["Error: no se puede combinar `-t` con `--var`","Se pueden combinar: `--var` es justo la vía para pasar valores al desplegar."]]},
{q:"Despliegas con `mode: development` un job que tiene un schedule cron activo. ¿Qué encuentras en el workspace?",
code:`targets:
  dev:
    mode: development
resources:
  jobs:
    nightly:
      name: nightly
      schedule: {quartz_cron_expression: "0 0 2 * * ?", timezone_id: UTC}`,
o:[["Un job llamado `[dev tu_usuario] nightly` con el schedule en pausa","Correcta. En development los recursos llevan el prefijo `[dev <usuario>]` y se pausan schedules y triggers (se puede despausar job a job con `pause_status: UNPAUSED`)."],
["Un job `nightly` con el schedule activo, que se ejecuta esta noche","Eso no es development: ahí se pausan schedules y triggers para evitar ejecuciones accidentales."],
["Un error: development no admite schedules","Se admiten, solo que desplegados en pausa."],
["Un job `nightly` sin schedule, porque se elimina","No se elimina: se despliega pausado."]]},
{q:"Editas el YAML de un job para cambiar el cluster y ejecutas solo `databricks bundle run -t dev nightly`. ¿Qué ocurre?",
o:[["Se ejecuta la definición que ya estaba desplegada: el cambio no se aplica hasta hacer `deploy`","Correcta. `bundle run` lanza lo ya desplegado en el workspace; el YAML local no se sube con `run`."],
["Se despliega el cambio y se ejecuta","Para eso hace falta `bundle deploy`. `run` no sube nada."],
["Falla siempre con error de validación","Si el job ya estaba desplegado, simplemente ejecuta la versión antigua."],
["Se ejecuta con la configuración de `prod`","El target lo marca `-t dev`, y aun así no se reaplica el YAML."]]},
{q:"Un bundle con `mode: production` define un pipeline con `development: true`. ¿Qué pasa al desplegar?",
o:[["La validación falla: en production los pipelines deben marcarse `development: false`","Correcta. Además se valida que la rama de Git coincida con la del target (se puede forzar con `--force`) y que no se sobrescriban clusters."],
["Se despliega y el pipeline funciona en modo development","`mode: production` impone reglas de validación; no acepta pipelines en development."],
["Se despliega pero se añade el prefijo `[dev usuario]`","Ese prefijo es de `mode: development`."],
["Se pausan todos los schedules del bundle","La pausa de schedules es comportamiento de development, no de production."]]}],
},

"Dependencias: PyPI, wheels y serverless": {
g:[
{k:"compare",t:"Dónde se declaran las dependencias",cols:[["Cómputo clásico",["`libraries:` en la tarea","Librerías de clúster","Init scripts disponibles"]],["Serverless",["`environments` a nivel de job","`spec.dependencies` con PyPI, wheels, `/Volumes/` o `/Workspace/`","La tarea lo usa con `environment_key`","Sin init scripts ni compute policies"]]],note:"Las tareas Python script y Python wheel en serverless requieren un entorno."},
{k:"tree",t:"Un job serverless con wheel local en el bundle",n:[[0,"resources.jobs.mi_job"],[1,"environments"],[2,"environment_key: default"],[3,"spec","environment_version fijada + dependencies"],[3,"dependencies","`./dist/*.whl`, `requests==2.32.3`"],[1,"tasks"],[2,"task_key: run_etl","python_wheel_task"],[3,"environment_key: default","enlaza la tarea con el entorno"]]},
{k:"flow",t:"Cuándo se resuelven las dependencias",n:[["Defines el entorno","spec.dependencies"],["Se resuelven","ANTES de ejecutar tu código"],["Arranca la tarea","ya con los paquetes"]],note:"Tu código no puede cambiar cómo se descargan; por eso van declaradas, no instaladas dentro del script."}],
q:["Gestión de dependencias en serverless: environments, environment_key y wheels locales en bundles."],
r:[
{q:"Esta tarea serverless falla con ModuleNotFoundError aunque el wheel existe en `dist/`. ¿Por qué?",
code:`tasks:
  - task_key: run_etl
    python_wheel_task:
      package_name: sales_etl
      entry_point: main
    libraries:
      - whl: ./dist/*.whl`,
o:[["En serverless las dependencias van en un `environment` (`spec.dependencies`) enlazado con `environment_key`, no en `libraries`","Correcta. `libraries` es de cómputo clásico."],
["El glob `*.whl` no está permitido en bundles","El glob es válido; el problema es el lugar donde se declara."],
["Falta un init script que haga pip install","Serverless no soporta init scripts."],
["El wheel debe subirse como librería de clúster","No hay clúster del usuario al que adjuntar librerías en serverless."]]},
{q:"Tu equipo quiere ejecutar un script de init para instalar una librería nativa en un job serverless. ¿Qué respondes?",
o:[["No es posible: serverless no admite init scripts; declara la dependencia en el environment","Correcta. Serverless no soporta compute policies ni init scripts."],
["Se configura en la compute policy del job","Serverless no soporta compute policies."],
["Se configura como `init_scripts` en el task","Ese campo es de cómputo clásico."],
["Funciona si el script está en un Volume","El origen del script no cambia la limitación."]]},
{q:"Creas un job serverless SIN fijar `environment_version`. Un mes después sale una versión nueva del entorno. ¿Con qué versión se ejecutan las siguientes ejecuciones programadas del job?",
o:[["Con la que había cuando se creó el job: se mantiene en las ejecuciones posteriores","Correcta. En cambio, una ejecución puntual (`runs/submit`) usa la última versión disponible en cada ejecución. Para repetibilidad, fija la versión."],
["Siempre con la última versión disponible","Eso ocurre solo en ejecuciones puntuales, no en las de un job ya creado."],
["Falla hasta que actualices el entorno","No falla: la versión se conserva."],
["Con la versión 1, que es la mínima","No hay versión mínima por defecto: se usa la última disponible al crear el job."]]},
{q:"Compilas un wheel con extensiones nativas en tu portátil x86 y falla a veces en serverless. ¿Qué es lo más robusto?",
o:[["Usar un wheel puro Python (`py3-none-any`) o incluir las variantes de ambas arquitecturas con un marcador `platform_machine`","Correcta. La arquitectura (`aarch64` o `x86_64`) no está garantizada y puede cambiar entre ejecuciones."],
["Fijar la arquitectura x86 en el entorno","La arquitectura no se garantiza ni se fija desde el entorno."],
["Instalar PySpark en el entorno para que compile","No se debe instalar PySpark ni librerías que lo instalen en serverless."],
["Renombrar el wheel quitando la versión","El nombre no afecta a la arquitectura."]]}],
e:{code:`# Serverless notebook en Free Edition. Ejecuta, cambia el entorno, ejecuta otra vez.
try:
    import requests
    print("requests", requests.__version__)
except ModuleNotFoundError as e:
    print("No instalado:", e)`,
steps:["PREDICE: ¿qué versión de requests verás? Ejecuta la celda y anótala.",
"Abre el panel Environment (barra lateral del notebook), añade en Dependencies `requests==2.31.0` y pulsa Apply. El proceso Python se reinicia.",
"Vuelve a ejecutar la celda. ¿Cambió la versión?",
"Rómpelo: quita la dependencia anterior, añade una inexistente, por ejemplo `paquete-que-no-existe-xyz`, y pulsa Apply. Abre `pip logs` (parte inferior del panel Environment): el fallo ocurre al resolver el entorno, antes de ejecutar tu código.",
"Rómpelo otra vez: quita la dependencia inexistente, añade `pyspark` y pulsa Apply. Observa el error de sesión en `pip logs`: no se debe instalar PySpark en serverless.",
"Limpia: quita todas las dependencias añadidas o pulsa Reset to defaults (la flecha junto a Apply).",
"Nota: este experimento usa el entorno del notebook; el despliegue de bundles y los jobs con `python_wheel_task` no están verificados en Free Edition."]}},

"Lakeflow Pipelines: Streaming Tables vs. Materialized Views": {
g:[
{k:"compare",t:"Streaming Table vs Materialized View",cols:[["Streaming Table",["Cada registro se procesa UNA vez","Fuente append-only","Ingesta, bronze/silver","Admite flujos Append y AUTO CDC"]],["Materialized View",["Resultado recalculado para reflejar la fuente actual","Refresco incremental si es posible (requiere serverless)","Agregados, joins, gold","Admite fuentes con updates y deletes"]]]},
{k:"flow",t:"Cómo elegir el tipo de dataset",n:[["¿La fuente solo recibe inserciones?","sí: Streaming Table"],["¿Debe reflejar updates o deletes?","sí: Materialized View"],["¿Es un paso intermedio?","View: no se publica en el catálogo"]],note:"Una View solo se puede usar dentro del mismo pipeline."},
{k:"table",t:"Ejemplo: la fuente corrige el importe del pedido 2 y borra el 3",cols:["Fuente (pedido, importe)","Streaming Table (ya procesó la fila)","MV con SUM(importe), tras refrescar"],rows:[["1, 10","1, 10","SUM = 10 + 25"],["2, 20 pasa a 25","2, 20 (ya procesada una vez)","(refleja el 25)"],["3, 5 borrado","3, 5","(ya no cuenta)"]],hl:[1],note:"Idea del modelo mental; en el experimento compruebas qué hace cada una de verdad."}],
q:["Streaming Tables vs. Materialized Views según latencia, coste y patrón de refresco."],
r:[
{q:"2.000 millones de eventos al día, append-only, llegan a cloud storage y los analistas los quieren en minutos al menor coste. ¿Qué dataset defines para bronze?",
o:[["Una Streaming Table (con Auto Loader), que procesa cada registro nuevo una sola vez","Correcta. Es el patrón de ingesta incremental append-only."],
["Una Materialized View sobre `read_files()`","Está pensada para resultados que reflejen cambios de la fuente (agregados, joins), no para ingesta pura."],
["Una View, porque no tiene coste de almacenamiento","Una View no se publica en el catálogo: los analistas no podrían consultarla."],
["Una MV refrescada cada minuto","Refrescar cada minuto sobre un volumen así no es la opción de menor coste."]]},
{q:"Un agregado diario debe reflejar las correcciones tardías que la fuente aplica a días anteriores. ¿Qué dataset usas?",
o:[["Una Materialized View: recalcula el resultado para coincidir con el estado actual de la fuente","Correcta. Una Streaming Table procesa cada registro una sola vez y no revisaría los días ya procesados."],
["Una Streaming Table con más memoria","Los recursos no cambian la semántica de procesar cada registro una vez."],
["Una Streaming Table con `outputMode(\"complete\")`","El modo de salida es de Structured Streaming imperativo, no cambia la semántica de una Streaming Table."],
["Una View, para que siempre esté al día","Una View no se persiste ni se publica fuera del pipeline."]]},
{q:"Defines una View en tu pipeline para un paso intermedio. Un analista intenta hacer `SELECT` sobre ella desde un SQL warehouse. ¿Qué pasa?",
o:[["No la encuentra: una View solo existe dentro del pipeline y no se publica en el catálogo","Correcta. Para consultarla desde fuera hay que publicar el resultado como Streaming Table o Materialized View."],
["Funciona, y ahorra almacenamiento","Ese ahorro existe, pero precisamente porque no se publica nada."],
["Funciona solo si el analista es owner del pipeline","No es cuestión de permisos."],
["Funciona, pero devuelve datos de ayer","No se persiste ningún dato para consultar."]]},
{q:"Tu Materialized View se refresca en un pipeline sobre cómputo no serverless. ¿Qué limitación esperas según la documentación?",
o:[["El refresco incremental requiere serverless: sin él no puedes contar con procesar solo lo nuevo","Correcta. La documentación indica que el refresco incremental de MVs requiere cómputo serverless."],
["Ninguna: las MVs siempre se refrescan de forma incremental","Es incremental cuando es posible, y necesita serverless."],
["Las MVs solo funcionan en serverless; en otro cómputo no se pueden crear","No dice eso: lo que requiere serverless es el refresco incremental."],
["Las MVs no admiten agregaciones","Las agregaciones son su caso de uso principal."]]}],
e:{code:`-- 1) En un notebook SQL (Free Edition, serverless): tabla fuente
CREATE OR REPLACE TABLE workspace.default.pedidos_src (id INT, importe INT);
INSERT INTO workspace.default.pedidos_src VALUES (1, 10), (2, 20), (3, 5);

-- 2) Crea un pipeline (Jobs & Pipelines > ETL pipeline) y pega esto en su fichero SQL.
CREATE OR REFRESH STREAMING TABLE pedidos_st
AS SELECT * FROM STREAM(workspace.default.pedidos_src);

CREATE OR REFRESH MATERIALIZED VIEW total_mv
AS SELECT SUM(importe) AS total FROM workspace.default.pedidos_src;

-- 3) Después del primer Run, vuelve al notebook y cambia la fuente
INSERT INTO workspace.default.pedidos_src VALUES (4, 7);
-- Run del pipeline y consulta: SELECT * FROM pedidos_st; SELECT * FROM total_mv;
-- UPDATE workspace.default.pedidos_src SET importe = 50 WHERE id = 2;
-- DELETE FROM workspace.default.pedidos_src WHERE id = 3;

-- 4) Para ver cómo se refrescó la MV (tras ejecutar el pipeline, con el mismo usuario que lo creó)
-- SELECT timestamp, details:planning_information
-- FROM event_log(TABLE(workspace.default.total_mv))
-- WHERE event_type = 'planning_information' ORDER BY timestamp DESC;`,
steps:["Free Edition permite un pipeline activo por tipo: si ya tienes uno de otro experimento, bórralo antes. Ejecuta los bloques 1 y 2 (bloque 1 en una celda `%sql` de un notebook).",
"Crea el pipeline: Jobs & Pipelines > Create > ETL pipeline, elige como catálogo por defecto `workspace` y como esquema por defecto `default` (así los datasets se publican ahí), crea un fichero SQL y pega el bloque 2. Pulsa Run pipeline (primer update).",
"PREDICE: tras insertar el pedido 4 (bloque 3, en el notebook) y ejecutar el pipeline otra vez, ¿qué filas tendrá `pedidos_st` y cuánto valdrá `total_mv`? Ejecuta y comprueba con `SELECT * FROM workspace.default.pedidos_st` y `SELECT * FROM workspace.default.total_mv` (esperado: 4 filas y total 42).",
"Rómpelo: ejecuta en el notebook el `UPDATE` y el `DELETE` comentados y vuelve a lanzar el pipeline. Predice antes: la Streaming Table solo admite inserciones. Resultado esperado: el update falla en `pedidos_st` con un error de que la fuente tiene cambios (updates o deletes) que un stream no admite. Léelo en el panel inferior del pipeline (Event log o el detalle del error).",
"Arréglalo: en la lista de datasets (pestaña Tables del panel inferior) selecciona `pedidos_st` y lanza un Full refresh de esa tabla (Run pipeline con Full refresh selection, o el menú junto al botón Run). Reprocesa la fuente actual: `pedidos_st` queda con los pedidos 1, 2 (importe 50) y 4. Comprueba también `total_mv` (esperado 67): la MV recalcula siempre contra el estado actual de la fuente.",
"Abre la consulta del bloque 4 (`event_log`, event_type `planning_information`) y busca en `details` cómo se refrescó la MV (por ejemplo una técnica incremental o `COMPLETE_RECOMPUTE` con el motivo). En una tabla tan pequeña es normal que elija recálculo completo.",
"Limpia: borra el pipeline (Jobs & Pipelines, menú del pipeline, Delete: borra sus datasets) y ejecuta `DROP TABLE workspace.default.pedidos_src`."]}},

"AUTO CDC APIs (SCD Tipo 1 y Tipo 2)": {
g:[
{k:"table",t:"Eventos de entrada (llegan en este orden; seq = sequence_by)",cols:["userId","name","city","operation","seq"],rows:[["124","Raul","Oaxaca","INSERT","1"],["123","Isabel","Monterrey","INSERT","1"],["125","Mercedes","Tijuana","INSERT","2"],["123","null","null","DELETE","6"],["125","Mercedes","Guadalajara","UPDATE","6"],["125","Mercedes","Mexicali","UPDATE","5"],["123","Isabel","Chihuahua","UPDATE","5"]],hl:[4,5],note:"Fíjate en el 125: el update con seq 6 llega ANTES que el de seq 5. Ejemplo de la documentación de AUTO CDC (extracto)."},
{k:"table",t:"SCD Tipo 1: solo el estado actual",cols:["userId","name","city"],rows:[["124","Raul","Oaxaca"],["125","Mercedes","Guadalajara"],["126","Lily","Cancun"]],hl:[1],note:"El 125 conserva el seq 6 aunque el 5 llegó después. El 123 desaparece (DELETE)."},
{k:"table",t:"SCD Tipo 2: una fila por versión",cols:["userId","name","city","__START_AT","__END_AT"],rows:[["123","Isabel","Monterrey","1","5"],["123","Isabel","Chihuahua","5","6"],["124","Raul","Oaxaca","1","null"],["125","Mercedes","Tijuana","2","5"],["125","Mercedes","Mexicali","5","6"],["125","Mercedes","Guadalajara","6","null"],["126","Lily","Cancun","2","null"]],hl:[0,1,5],note:"`__END_AT` NULL = versión vigente. El DELETE del 123 cierra su versión con `__END_AT` = 6. Con `track_history_except_column_list=[\"city\"]` los cambios de city sobrescriben la fila vigente en lugar de crear versión."}],
q:["AUTO CDC APIs con SCD Tipo 2: track_history_column_list, __START_AT/__END_AT.","AUTO CDC: keys, sequence_by y tratamiento de eventos desordenados (SCD1)."],
r:[
{q:"Una clave recibe un UPDATE con `sequence_by` = 6 y, después, otro UPDATE con `sequence_by` = 5. Con SCD Tipo 1, ¿qué estado queda?",
o:[["El del UPDATE con secuencia 6: manda el orden de `sequence_by`, no el de llegada","Correcta. El de secuencia 5 se descarta aunque llegara después."],
["El del último que llegó (secuencia 5)","Eso sería ordenar por llegada; AUTO CDC ordena por `sequence_by`."],
["Los dos como filas separadas","SCD1 guarda una sola fila por clave."],
["Un error por evento fuera de orden","Resolver eventos desordenados es justo para lo que sirve `sequence_by`."]]},
{q:"Con SCD Tipo 2 llega un DELETE con secuencia 6 para una clave cuya versión vigente empezó en 5. ¿Cómo queda esa fila?",
o:[["`__START_AT` = 5 y `__END_AT` = 6: la versión se cierra con la secuencia del delete","Correcta. En Tipo 1 en cambio la clave se elimina del destino."],
["La fila se borra del destino","Eso es Tipo 1. En Tipo 2 se conserva el historial."],
["`__END_AT` queda NULL y se añade una columna `deleted`","`__END_AT` NULL significaría versión vigente, y no se añade esa columna."],
["Falla, porque Tipo 2 no admite `apply_as_deletes`","Lo admite: cierra la versión con `__END_AT`."]]},
{q:"En SCD Tipo 2 no quieres versiones nuevas por cambios de `last_login`, pero sí por `address` y `segment`. ¿Qué configuras?",
o:[["`track_history_column_list=[\"address\", \"segment\"]` (o `track_history_except_column_list=[\"last_login\"]`)","Correcta. Los cambios en columnas no rastreadas sobrescriben la versión vigente en lugar de crear una nueva."],
["`stored_as_scd_type=1`","Tipo 1 pierde todo el historial, también el de address y segment."],
["`sequence_by=col(\"last_login\")`","`sequence_by` ordena los eventos, no decide qué columnas generan historial."],
["`except_column_list=[\"last_login\"]` y nada más","`except_column_list` excluye columnas del destino; no es la opción que decide qué cambios crean versión (eso es `track_history_*`)."]]},
{q:"Intentas escribir con un flujo `append` normal en una Streaming Table que ya es destino de AUTO CDC. ¿Qué pasa?",
o:[["No está permitido: una tabla destino de AUTO CDC solo admite otros flujos AUTO CDC","Correcta. Las Streaming Tables aceptan flujos Append o AUTO CDC, pero el destino de AUTO CDC solo recibe AUTO CDC."],
["Funciona: los dos flujos se combinan","No se pueden mezclar flujos append con AUTO CDC en ese destino."],
["Funciona solo con SCD Tipo 1","El tipo de SCD no cambia la restricción."],
["Funciona si usas `sequence_by` también en el append","`sequence_by` no existe en un flujo append."]]}],
e:{code:`# Notebook Free Edition: crea la fuente CDC (desordenada a propósito)
spark.sql("""
CREATE OR REPLACE TABLE workspace.default.cdc_src
(userId INT, name STRING, city STRING, operation STRING, seq INT)""")
spark.sql("""
INSERT INTO workspace.default.cdc_src VALUES
 (124,'Raul','Oaxaca','INSERT',1),
 (123,'Isabel','Monterrey','INSERT',1),
 (125,'Mercedes','Tijuana','INSERT',2),
 (123,NULL,NULL,'DELETE',6),
 (125,'Mercedes','Guadalajara','UPDATE',6),
 (125,'Mercedes','Mexicali','UPDATE',5),
 (123,'Isabel','Chihuahua','UPDATE',5),
 (126,'Lily','Cancun','INSERT',2)""")

# --- Fichero Python del pipeline (Jobs & Pipelines > ETL pipeline) ---
# from pyspark import pipelines as dp
# from pyspark.sql.functions import col, expr
#
# @dp.temporary_view
# def cdc_feed():
#     return spark.readStream.table("workspace.default.cdc_src")
#
# dp.create_streaming_table("usuarios_scd2")
# dp.create_auto_cdc_flow(
#     target="usuarios_scd2", source="cdc_feed", keys=["userId"],
#     sequence_by=col("seq"),
#     apply_as_deletes=expr("operation = 'DELETE'"),
#     except_column_list=["operation", "seq"],
#     stored_as_scd_type=2)`,
steps:["Free Edition permite un pipeline activo por tipo: si ya tienes uno de otro experimento, bórralo antes. Ejecuta primero el bloque del notebook (crea `cdc_src` con 8 eventos: son los del diagrama más el alta del 126).",
"PREDICE el contenido final de `usuarios_scd2` (cuántas filas del 125 y qué `__START_AT`/`__END_AT`). Usa la tabla SCD Tipo 2 del diagrama.",
"Crea el pipeline: Jobs & Pipelines > Create > ETL pipeline, con catálogo por defecto `workspace` y esquema por defecto `default`, y un fichero Python. Pega el bloque comentado sin los `#` y pulsa Run pipeline. Compara con `SELECT * FROM workspace.default.usuarios_scd2 ORDER BY userId, __START_AT` (en el notebook o en el SQL editor).",
"Rómpelo 1: no cambies la tabla existente. Añade al fichero una segunda tabla y un segundo flujo, copiando el bloque con `usuarios_scd1` en lugar de `usuarios_scd2` y `stored_as_scd_type=1`, y ejecuta. ¿Qué filas desaparecen respecto a la versión SCD2 (la 123 y las versiones antiguas)?",
"Rómpelo 2: añade otra tabla `usuarios_scd2_city` (mismo flujo, `stored_as_scd_type=2`) con `track_history_except_column_list=[\"city\"]`. ¿Cuántas filas tiene ahora el 125 y qué `__START_AT` tiene?",
"Rómpelo 3: crea `usuarios_mal` con `sequence_by=col(\"userId\")`. Todos los eventos de una misma clave quedan con la misma secuencia, así que el orden ya no es el de los cambios: observa qué ciudad conserva el 125 y qué pasa con el DELETE del 123.",
"Nota: la vista temporal (`@dp.temporary_view`) hace de `source`; así lo hacen los ejemplos de la documentación de AUTO CDC.",
"Limpia: borra el pipeline (Delete: elimina sus tablas) y ejecuta `DROP TABLE workspace.default.cdc_src`."]}},

"Structured Streaming stateful": {
g:[
{k:"table",t:"Watermark de 15 min y ventanas de 10 min en modo append (ejemplo ilustrativo)",cols:["Ventana","Fin de ventana","Watermark actual (max event_time 10:42 menos 15 min = 10:27)","¿Se emite?"],rows:[["10:10 a 10:20","10:20","10:27 supera 10:20","sí, una sola vez"],["10:20 a 10:30","10:30","10:27 no supera 10:30","no todavía"],["10:30 a 10:40","10:40","10:27 no supera 10:40","no todavía"]],hl:[0],note:"En append, la ventana se escribe cuando el watermark pasa su final. Por eso hay un retraso de unos 15 minutos tras cerrar cada ventana."},
{k:"compare",t:"Modos de salida con watermark en agregaciones con ventana",cols:[["append",["Escribe tras pasar el umbral: todo se retrasa","Una vez por ventana","Descarta el estado viejo"]],["update",["Escribe según se calcula","Las filas pueden sobrescribirse","Descarta el estado tras el umbral"]],["complete",["Reescribe el resultado entero en cada trigger","NUNCA descarta estado","Solo para agregaciones"]]]},
{k:"flow",t:"foreachBatch idempotente",n:[["Llega el batch N","batch_df, batch_id"],["Escribes con txnAppId estable + txnVersion = batch_id","en cada tabla Delta"],["Fallo y reinicio","se repite el batch N"],["Delta ve el par ya registrado","y omite la escritura duplicada"]],note:"Si borras el checkpoint, batch_id vuelve a 0: usa un txnAppId distinto o Delta saltará batches."}],
q:["Semántica stateful: watermarks, modos de salida (append/update/complete) y emisión de ventanas.","foreachBatch idempotente con txnAppId/txnVersion y garantías exactly-once.","Checkpoints: qué cambios de consulta son compatibles con un checkpoint existente."],
r:[
{q:"Conteos por ventana de 10 minutos, `withWatermark(\"event_time\", \"15 minutes\")` y `outputMode(\"append\")`. Llegan eventos sin parar pero durante ~25 minutos no sale ninguna fila. ¿Por qué?",
o:[["En append cada ventana se emite solo cuando el watermark supera su final, unos 15 minutos después de cerrarse","Correcta. Todas las escrituras se retrasan hasta pasar el umbral."],
["El watermark descarta todos los eventos hasta que existe el checkpoint","El watermark solo descarta eventos más tardíos que el umbral."],
["Append no admite agregaciones con ventana","Las admite cuando hay watermark."],
["El trigger por defecto es de 25 minutos","No existe ese valor por defecto."]]},
{q:"Para ver resultados enseguida cambias a `complete` y mantienes el watermark. Con el tiempo el estado del job crece sin parar. ¿Por qué?",
o:[["En `complete` el estado nunca se descarta: se reescribe todo el resultado en cada trigger","Correcta. Append y update sí descartan el estado viejo tras pasar el umbral."],
["Porque `complete` desactiva los checkpoints","Los checkpoints siguen funcionando."],
["Porque el watermark solo funciona con `update`","Funciona con append y update."],
["Porque `complete` duplica filas","No: reescribe el resultado completo, no lo duplica."]]},
{q:"Tienes una agregación por `store_id` en producción. Añades `region` a las claves y reinicias con el MISMO checkpoint. ¿Qué ocurre y cómo se arregla?",
o:[["Falla al arrancar por incompatibilidad con el estado guardado; hay que usar un checkpoint nuevo y reprocesar el histórico necesario","Correcta. Cambiar claves o agregados de una operación stateful no está permitido con el checkpoint existente."],
["Arranca bien y el estado se migra solo","Cualquier cambio en las operaciones stateful requiere checkpoint nuevo."],
["Se arregla borrando solo la carpeta `offsets`","Rompe la coherencia entre offsets, commits y estado, y el estado sigue incompatible."],
["Se arregla subiendo `spark.sql.shuffle.partitions`","No resuelve un cambio de esquema de estado."]]},
{q:"Tu `foreachBatch` usa `txnAppId` y `txnVersion = batch_id`. Borras el checkpoint y relanzas la consulta con el mismo `txnAppId`. ¿Qué pasa?",
o:[["El batch_id vuelve a 0 y Delta omite batches que ya vio con ese `txnAppId`: pierdes datos nuevos; usa otro `txnAppId`","Correcta. La documentación avisa de que hay que cambiar el `txnAppId` al empezar de cero."],
["Todo se escribe otra vez, duplicado","Al contrario: Delta ignora los pares ya vistos."],
["Falla con error de checkpoint inexistente","Un checkpoint nuevo simplemente empieza de cero."],
["Nada: el batch_id continúa donde se quedó","Sin checkpoint no hay memoria del batch_id."]]}],
e:{code:`# Serverless notebook en Free Edition. Ejecuta bloque a bloque.
from pyspark.sql import functions as F
spark.sql("CREATE VOLUME IF NOT EXISTS workspace.default.chk")
spark.sql("""CREATE OR REPLACE TABLE workspace.default.ventas
             (store_id INT, region STRING, event_time TIMESTAMP, v INT)""")
spark.sql("""INSERT INTO workspace.default.ventas VALUES
 (1,'N','2025-01-01 10:01:00',1),(1,'N','2025-01-01 10:12:00',1),
 (2,'S','2025-01-01 10:25:00',1),(2,'S','2025-01-01 10:42:00',1)""")

CHK = "/Volumes/workspace/default/chk/agg1"
def arranca(claves, destino, chk=CHK, modo="append"):
    q = (spark.readStream.table("workspace.default.ventas")
         .withWatermark("event_time", "15 minutes")
         .groupBy(F.window("event_time", "10 minutes"), *claves).count()
         .writeStream.outputMode(modo)
         .option("checkpointLocation", chk)
         .trigger(availableNow=True)
         .toTable(destino))
    q.awaitTermination()

# 1) PREDICE qué ventanas aparecerán en modo append
arranca(["store_id"], "workspace.default.agg_store")
spark.table("workspace.default.agg_store").orderBy("window").show(truncate=False)

# 2) Rómpelo: mismas ventanas pero con region como clave y EL MISMO checkpoint
# arranca(["store_id", "region"], "workspace.default.agg_store")`,
steps:["PREDICE antes de ejecutar el bloque 1: ¿qué ventanas verás en `agg_store`? Pista: el evento más reciente es 10:42, el watermark es de 15 minutos (10:27) y las ventanas son de 10 minutos, así que solo se emiten las que terminan antes de 10:27.",
"Ejecuta y compara. Tu predicción debe coincidir con la regla: la ventana sale cuando el watermark pasa su final (esperado: las ventanas 10:00 a 10:10 y 10:10 a 10:20; la de 10:20 a 10:30 y la de 10:40 a 10:50 no). Si la tabla sale vacía es normal: el watermark se calcula al final del batch y se aplica en el siguiente. Vuelve a llamar a `arranca([\"store_id\"], \"workspace.default.agg_store\")` con el mismo checkpoint y vuelve a mostrar la tabla.",
"Modo update: llama a `arranca([\"store_id\"], \"workspace.default.agg_upd\", chk=\"/Volumes/workspace/default/chk/agg_upd\", modo=\"update\")` y muestra `agg_upd`. ¿Qué diferencia ves con `agg_store`? (esperado: salen las cuatro ventanas, también las que aún no han cerrado.)",
"Rómpelo: descomenta la llamada con `region` en las claves (destino `agg_store` y checkpoint por defecto). Debe fallar por incompatibilidad con el estado guardado (o con el esquema de la tabla destino). Lee el mensaje de error completo.",
"Arréglalo: repite la llamada con `region` pero con un destino nuevo (`workspace.default.agg_region`) y un checkpoint nuevo (`chk=\"/Volumes/workspace/default/chk/agg2\"`).",
"Nota: en serverless solo se admiten los triggers `availableNow` y once; un `processingTime` daría error de trigger no soportado.",
"Limpia: `DROP TABLE` (con `spark.sql(...)` o en una celda `%sql`) de `ventas`, `agg_store`, `agg_upd` y `agg_region`, y `DROP VOLUME workspace.default.chk` (borra también los checkpoints)."]}},

"Lakeflow Jobs: If/else, For each, task values y cómputo": {
g:[
{k:"flow",t:"Un job con condición y bucle",n:[["get_regions","taskValues.set(\"regions\", [...])"],["For each","inputs = `{{tasks.get_regions.values.regions}}`, concurrency N"],["tarea anidada","recibe cada elemento con `{{input}}`"],["validate","taskValues.set(\"row_count\", n)"],["If/else","`{{tasks.validate.values.row_count}}` > 0"],["publish (true) / notify_empty (false)","dependen de la rama"]],note:"La tarea If/else no ejecuta código: compara dos operandos."},
{k:"table",t:"If/else: cómo compara cada operador",cols:["Expresión","Cómo compara","Resultado"],rows:[["`12.0 == 12`","como texto","false"],["`12.0 >= 12`","numéricamente","true"],["`10.0 >= 12`","numéricamente","false"],["valor booleano","se serializa a \"true\" o \"false\"","se compara como texto"]],hl:[0],note:"Solo se admiten task values numéricos, texto o booleanos."},
{k:"compare",t:"Dónde puede fallar un reintento",cols:[["Tarea idempotente",["Reintentos automáticos: seguros","Útil con fallos transitorios"]],["Tarea NO idempotente (pago externo)",["Reintento = doble cobro","`max_retries: 0`","Desactiva también los reintentos de la auto-optimización serverless"]]]}],
q:["Lakeflow Jobs: tarea If/else y dbutils.jobs.taskValues.","Lakeflow Jobs: For each con inputs dinámicos, concurrencia y {{input}}.","Configuración de cómputo serverless: auto-optimización, desactivar reintentos (retries = 0)."],
r:[
{q:"La tarea `validate` hace `dbutils.jobs.taskValues.set(key=\"row_count\", value=n)`. ¿Qué operando izquierdo pones en la tarea If/else?",
o:[["`{{tasks.validate.values.row_count}}` con operador `>` y operando derecho 0","Correcta. Así se referencia un task value; publish cuelga de la rama true y notify_empty de la false."],
["`{{tasks.validate.output.row_count}}`","Esa referencia no existe: es `.values`."],
["`{{job.parameters.row_count}}`","Los job parameters son entradas del job, no valores que produce una tarea."],
["`dbutils.widgets.get(\"row_count\")`","If/else no ejecuta código, compara referencias."]]},
{q:"Un For each itera sobre 48 regiones, pero no configuras `concurrency`. ¿Cómo se ejecutan las iteraciones?",
o:[["De una en una: el valor por defecto de `concurrency` es 1","Correcta. Para paralelizar hay que subir `concurrency` (por ejemplo a 8)."],
["Las 48 en paralelo","No: el valor por defecto es 1."],
["En paralelo hasta 8, que es el máximo por defecto","No existe ese valor por defecto."],
["Falla: `concurrency` es obligatorio","Es opcional."]]},
{q:"Dentro de un For each quieres otro For each anidado (regiones y, dentro, tiendas). ¿Qué ocurre?",
o:[["No se puede: la tarea anidada puede ser cualquier tipo de tarea salvo otro For each","Correcta. Una solución es que la tarea anidada ejecute un job que contenga su propio For each."],
["Funciona con un máximo de 2 niveles","No se admite ningún nivel adicional."],
["Funciona si `concurrency` es 1","La concurrencia no cambia la restricción."],
["Funciona pero se ignora el nivel interior","No se admite, no se ignora."]]},
{q:"Una tarea llama a una API de cobros que NO es idempotente. Tras un fallo transitorio la plataforma la reintentó y se cobró dos veces. ¿Qué configuras?",
o:[["Reintentos desactivados (`max_retries: 0`, incluidos los de la auto-optimización serverless) y gestión explícita de la recuperación","Correcta. Un reintento automático repite la operación."],
["Un intervalo de reintento de 30 minutos","Sigue reintentando, solo más tarde."],
["Un clúster clásico con más memoria","El problema no es de memoria."],
["Modo performance-optimized","Afecta al arranque y a la ejecución, no a la política de reintentos."]]}],
e:{code:`# Notebook 1 (tarea "get_regions"): pega esto en un notebook
regiones = ["norte", "sur", "este", "oeste"]
dbutils.jobs.taskValues.set(key="regions", value=regiones)
dbutils.jobs.taskValues.set(key="row_count", value=len(regiones))

# Notebook 2 (tarea anidada "procesa"): crea un widget "region" y recibe {{input}}
# region = dbutils.widgets.get("region")
# print("Procesando", region)`,
steps:["En Jobs & Pipelines crea un job con la tarea 1 (`get_regions`, notebook 1, cómputo serverless).",
"Añade una tarea If/else `hay_filas` que dependa de `get_regions`: operando izquierdo `{{tasks.get_regions.values.row_count}}`, operador `>`, derecho `0`. PREDICE por qué rama irá.",
"Añade un For each `por_region` que dependa de `hay_filas (true)`: Inputs `{{tasks.get_regions.values.regions}}`, tarea anidada = notebook 2 con parámetro `region` = `{{input}}`, concurrency 1.",
"Ejecuta y mira la tabla de iteraciones. Luego sube concurrency a 4 y compara. En Free Edition el máximo es 5 tareas concurrentes por cuenta.",
"Rómpelo: cambia el operando derecho de la condición a `100` y ejecuta. La rama true no se ejecutará: en la vista Graph de la ejecución, `hay_filas` muestra el resultado de la comparación (false) y `por_region` aparece como no ejecutada (excluida).",
"Vuelve a poner `0`. Rómpelo 2: pon `{{tasks.get_regions.output.regions}}` en Inputs y ejecuta: la referencia no existe y la ejecución falla; abre la tarea y lee el error.",
"Limpia: borra el job (Jobs & Pipelines, menú del job, Delete) y los dos notebooks."]}},

"Testing: transform, assertDataFrameEqual, assertSchemaEqual": {
g:[
{k:"flow",t:"Una prueba unitaria de transformación",n:[["Input pequeño","createDataFrame con 1 a 3 filas"],["Ejecutas","actual = input_df.transform(add_tax, 0.21)"],["Esperado","expected = createDataFrame(...)"],["Comparas","assertDataFrameEqual(actual, expected)"]],note:"`DataFrame.transform(f, *args)` pasa los argumentos extra a tu función."},
{k:"compare",t:"Qué comprueba cada herramienta",cols:[["assertDataFrameEqual",["Recibe dos DataFrames","Compara esquema y datos","Ignora el orden de filas por defecto (`checkRowOrder=False`)","Tolerancias `rtol`/`atol` para floats"]],["assertSchemaEqual",["Recibe dos `StructType` (`df.schema`), no DataFrames","Solo valida el esquema","No comprueba el cálculo"]],["collect() == collect()",["Depende del orden de filas","Sensible a la precisión de floats","No es la herramienta prevista"]]]},
{k:"tree",t:"Proyecto con tests",n:[[0,"proyecto/"],[1,"src/","funciones puras DataFrame a DataFrame"],[1,"tests/","ficheros test_*.py con pytest"],[2,"test_add_tax.py","crea su propia Spark session si no es un notebook"],[1,"databricks.yml","los tests corren en CI antes del deploy"]]}],
q:["Testing: DataFrame.transform, assertDataFrameEqual y assertSchemaEqual."],
r:[
{q:"Tu transformación devuelve las mismas filas que `expected` pero en otro orden. ¿Qué hace `assertDataFrameEqual(actual, expected)` con los valores por defecto?",
o:[["Pasa: ignora el orden de filas por defecto (`checkRowOrder=False`)","Correcta. Con `checkRowOrder=True` sí lo exigiría."],
["Falla: las filas deben estar en el mismo orden","Solo si activas `checkRowOrder=True`."],
["Lanza un warning pero no falla","No es un warning: pasa."],
["Falla porque no se puede comparar sin `orderBy`","No hace falta ordenar antes."]]},
{q:"Llamas a `assertSchemaEqual(actual_df, expected_df)` pasando los DataFrames. ¿Qué esperas?",
o:[["Un error: espera `StructType` (`df.schema`), no DataFrames","Correcta. Y aun bien llamada, solo valida esquema, no valores."],
["Compara datos y esquema, igual que assertDataFrameEqual","assertSchemaEqual solo mira esquemas."],
["Pasa siempre si los nombres de columna coinciden","Con DataFrames como argumento no es la llamada prevista."],
["Ordena las columnas y las compara","No hace eso con DataFrames."]]},
{q:"En producción usas `orders.transform(add_tax, 0.21)`. ¿Cómo pruebas la misma llamada en un test unitario?",
o:[["`actual = input_df.transform(add_tax, 0.21)` y `assertDataFrameEqual(actual, expected)` con DataFrames pequeños construidos en el test","Correcta. Prueba la lógica con datos controlados."],
["Ejecutar `add_tax` sobre la tabla de producción y comprobar `count() > 0`","Depende de datos reales y no valida el cálculo."],
["`assertSchemaEqual(actual, expected)` con los DataFrames","No valida valores y se llama con esquemas."],
["`actual.collect() == expected.collect()`","Sensible al orden y a la precisión de floats."]]},
{q:"Tu fichero `tests/test_tax.py` se ejecuta con pytest fuera de un notebook y falla porque `spark` no existe. ¿Qué es lo correcto?",
o:[["Crear la Spark session en el propio fichero (o un fixture): fuera de un notebook no viene creada","Correcta. La documentación indica que, al no ser un notebook, hay que crear la Spark session."],
["Renombrar el fichero a `tax_test.py`","pytest busca por defecto ficheros que empiezan por `test_`; renombrarlo así lo rompería."],
["Usar `dbutils.notebook.run` para cada test","No es la forma de ejecutar pytest."],
["Probar contra datos de producción para evitar crear la sesión","Se recomienda probar con datos ficticios parecidos a los reales."]]}],
e:{code:`# Serverless notebook en Free Edition
from pyspark.sql import DataFrame
from pyspark.testing import assertDataFrameEqual, assertSchemaEqual

def add_tax(df: DataFrame, rate: float) -> DataFrame:
    return df.withColumn("total", df.amount * (1 + rate))

df = spark.createDataFrame([(1, 100.0), (2, 50.0)], "id INT, amount DOUBLE")
actual = df.transform(add_tax, 0.21)

expected = spark.createDataFrame(
    [(2, 50.0, 60.5), (1, 100.0, 121.0)], "id INT, amount DOUBLE, total DOUBLE")   # otro orden

# 1) PREDICE: pasa o falla?
assertDataFrameEqual(actual, expected)
print("ok 1")

# 2) Rómpelo: cambia 121.0 por 120.0 y ejecuta
# 3) Rómpelo: pasa DataFrames a assertSchemaEqual
# assertSchemaEqual(actual, expected)
# 4) Ahora bien llamada
assertSchemaEqual(actual.schema, expected.schema)
print("ok 4")`,
steps:["PREDICE antes del bloque 1: el orden de las filas es distinto, ¿pasa o falla?",
"Ejecuta. Luego prueba `assertDataFrameEqual(actual, expected, checkRowOrder=True)` y observa el mensaje.",
"Rómpelo: cambia 121.0 por 120.0. Lee cómo muestra la diferencia el error.",
"Rómpelo: descomenta `assertSchemaEqual(actual, expected)` con DataFrames. Anota el error y compáralo con la llamada correcta del paso 4.",
"Rómpelo: en `expected` cambia `total DOUBLE` por `total INT` y los valores `60.5` y `121.0` por `60` y `121` (si dejas decimales, `createDataFrame` falla antes de llegar al assert). Ejecuta los dos asserts: ¿cuál lo detecta y qué muestra el mensaje sobre el esquema?",
"Limpia: no hay nada que borrar, todo vive en el notebook."]}},
};
