import type { DomainPractice } from "./types";

// S8: Debugging and Deploying.
export const S8: DomainPractice = {
"Diagnóstico: Spark UI, logs, system tables y Query Profile": {
g:[
{k:"tree",t:"Spark UI: de lo grueso a lo fino",n:[[0,"Job","una acción (collect, write...)"],[1,"Stage","separado por shuffles"],[2,"Task","una por partición"],[2,"Task (la lenta)","max muy por encima de la mediana: skew"],[3,"Métricas de la tarea","shuffle read, spill (memoria y disco), GC"]],note:"En la pestaña Stages, la tabla de métricas resumen compara mínimo, mediana y máximo de las tareas."},
{k:"table",t:"Síntoma, dónde mirar, causa probable",cols:["Síntoma","Dónde mirarlo","Causa probable"],rows:[["java.lang.OutOfMemoryError tras toPandas()","Driver logs (stderr / log4j)","Se trajo todo al driver"],["Executor lost, exit code 137","Pestaña Executors, logs","Contenedor sin memoria"],["Una tarea mucho más lenta","Stages: max vs. mediana","Skew"],["Spill a disco","Stages: columnas de spill","Poca memoria por partición"],["Más lento esta semana que la pasada","system.lakeflow.job_run_timeline","Tendencia entre ejecuciones"]],hl:[0]}],
q:["Diagnóstico con driver logs: OOM en el driver por collect/toPandas.","Spark UI: métricas por tarea para diagnosticar skew y spill."],
r:[
{q:"Un task falla a los 40 minutos. El driver log muestra `java.lang.OutOfMemoryError: Java heap space` justo después de esta línea y los executors no tienen errores. ¿Qué haces?",
code:`result = spark.table("gold.sales").toPandas()`,
o:[["Evitar traer toda la tabla al driver: seguir distribuido y escribir el resultado, o agregar/limitar antes de convertir","Correcta. toPandas() y collect() centralizan todos los datos en el driver."],
["Añadir más workers","El fallo está en el driver: más workers no le dan memoria."],
["Subir `spark.sql.shuffle.partitions`","No hay problema de shuffle."],
["Activar la disk cache","No reduce lo que recibe el driver."]]},
{q:"Una etapa que tardaba 5 minutos tarda ahora 50. ¿Qué información de la Spark UI ayuda más a saber si es skew?",
o:[["Las métricas resumen de tareas de la etapa: duración y shuffle read en máximo frente a mediana, y las columnas de spill","Correcta. Una gran distancia entre máximo y mediana es la firma del skew."],
["La pestaña Environment con la configuración de Spark","Muestra configuración, no el reparto del trabajo."],
["El número total de jobs de la pestaña Jobs","No revela desequilibrio entre tareas."],
["Las versiones de JVM de los executors","Irrelevante para el skew."]]},
{q:"Ves `Executor lost` con exit code 137 en un job que hace un join pesado. ¿Qué interpretación y solución es la más razonable?",
o:[["El contenedor se quedó sin memoria y fue terminado: usar nodos con más memoria o particiones más pequeñas","Correcta. El exit code 137 indica que el proceso fue matado por falta de memoria."],
["Un fallo de red transitorio: basta reintentar sin cambiar nada","Si es memoria se repetirá."],
["El driver ha caído: sube la memoria del driver","El mensaje es sobre un executor."],
["La tabla Delta está corrupta: ejecuta VACUUM","VACUUM no repara problemas de memoria."]]},
{q:"Un job nocturno empieza a tardar el doble y quieres saber si es un fallo puntual o una tendencia de varias semanas. ¿Qué usas?",
o:[["Las system tables, por ejemplo `job_run_timeline` agregando por run_id, para comparar duraciones entre ejecuciones","Correcta. Las system tables conservan histórico por cuenta (395 días por defecto) y sirven para tendencias."],
["La pestaña Executors de la Spark UI de la última ejecución","Solo ve esa ejecución, y la UI de un clúster efímero no guarda el histórico."],
["El stdout del driver de la última ejecución","Una sola ejecución."],
["El Query Profile de una sola consulta","Sirve para una consulta, no para la tendencia del job."]]}],
e:{code:`# Notebook de Free Edition (serverless).
# La documentación de serverless indica: "The Spark UI is not available" y "Spark logs are not available".
# Aquí se practica la parte que sí existe: Query Profile y diagnóstico de datos.
from pyspark.sql import functions as F

# Datos sesgados: la clave 0 concentra el 90% de las filas
big = spark.range(5_000_000).withColumn("k", F.when(F.rand() < 0.9, F.lit(0)).otherwise((F.rand() * 1000).cast("int")))
big.write.mode("overwrite").saveAsTable("workspace.default.hechos_skew")
spark.range(1000).withColumnRenamed("id", "k").write.mode("overwrite").saveAsTable("workspace.default.dim_skew")

# 1) Mira la distribución: ¿cuál es la clave caliente?
spark.table("workspace.default.hechos_skew").groupBy("k").count().orderBy(F.desc("count")).show(5)

# 2) Join + agregación, y abre su Query Profile
spark.sql("""
  SELECT d.k, count(*) c FROM workspace.default.hechos_skew f
  JOIN workspace.default.dim_skew d ON f.k = d.k GROUP BY d.k ORDER BY c DESC
""").show(3)

# 3) Antipatrón: traer 5 M filas al driver
# pdf = spark.table("workspace.default.hechos_skew").toPandas()   # <- descomenta bajo tu propio riesgo`,
steps:["PREDICE: ¿qué clave sale primero en el paso 1 y con qué proporción? Debería ser la 0 con unos 4,5 millones de las 5 millones de filas (el 90% más las que caen en 0 al azar). Verifica.",
"Abre el Query Profile de la consulta del paso 2 (enlace `See performance` bajo la celda o Query History en el menú Compute; el nombre exacto del enlace puede variar) y localiza el nodo que más tiempo consume. Como `dim_skew` es diminuta, Databricks la difundirá (broadcast) y el skew casi no se notará: eso es lo que pasa en la práctica y no un fallo del experimento. Compara con la distribución del paso 1.",
"Busca la pestaña Stages de la Spark UI: según la documentación no estará en serverless (tampoco los logs de Spark). Anótalo, porque en el examen sí se describe la Spark UI.",
"Opcional: lee tu propio histórico con `spark.sql(\"SELECT * FROM system.query.history ORDER BY start_time DESC LIMIT 5\").show()`. No está verificado que tu usuario de Free Edition pueda leer las system tables; si falla, anótalo.",
"Rómpelo (con cuidado): descomenta el `toPandas()` del paso 3. Son 5 millones de filas y 2 columnas, unos 80 MB: lo normal es que funcione y no reproduzcas el OOM, que necesita volúmenes mucho mayores que el driver. El patrón peligroso es el mismo; compara con `.limit(1000).toPandas()` y piensa cuándo dejaría de caber.",
"Limpia con una celda Python: `spark.sql(\"DROP TABLE workspace.default.hechos_skew\")` y `spark.sql(\"DROP TABLE workspace.default.dim_skew\")`."]}},
"Job Repair y parameter overrides": {
g:[
{k:"flow",t:"Un job de 6 tasks y su reparación",n:[["Tasks 1 a 3","SUCCESS (2 h de trabajo), se reutilizan"],["Task 4","FAILED: `run_date` mal puesto"],["Tasks 5 y 6","omitidas por depender de la 4"],["Repair run","con `run_date` corregido"],["Se reejecutan","4, 5 y 6 desde el principio de cada task"]],note:"Una reparación reejecuta las tasks fallidas o canceladas y sus dependientes. Las que tuvieron éxito no se tocan."},
{k:"compare",t:"Run now frente a Repair run",cols:[["Run now (ejecución nueva)",["Repite todas las tasks","Pierdes las 2 h ya hechas","Es la única opción en jobs de una sola task"]],["Repair run",["Solo tasks fallidas y dependientes","Admite sobrescribir parámetros","Solo en jobs con 2 o más tasks","Usa la configuración actual del job y de la task"]]]}],
q:["Job Repairs con parameter overrides."],
r:[
{q:"Un job nocturno de 6 tasks: las tasks 1 a 3 terminaron (2 horas), la 4 falló porque el parámetro `run_date` era erróneo y las 5 y 6 se omitieron. ¿Cómo recuperas lo más eficientemente?",
o:[["Repair run sobrescribiendo `run_date`: solo se reejecutan la task 4 y sus dependientes (5 y 6)","Correcta. Repair reutiliza las tasks exitosas y permite sobrescribir parámetros."],
["Lanzar una ejecución completa nueva con el parámetro corregido","Repite 2 horas de trabajo ya hecho."],
["Editar el job para quitar las tasks 1 a 3 y ejecutarlo","Altera la definición de producción y es propenso a errores."],
["Ejecutar a mano el notebook de la task 4 y marcar el job como correcto","Pierdes trazabilidad y no ejecutas las dependientes dentro del job."]]},
{q:"Antes de reparar, corriges el notebook de la task 4 (había un bug). ¿Qué código se ejecutará en la reparación?",
o:[["El corregido: las tasks no exitosas se reejecutan con la configuración actual del job y de la task","Correcta. La reparación usa la definición vigente, no la de la ejecución original."],
["El antiguo, porque la reparación reproduce la ejecución original","No: usa la configuración actual."],
["Ninguno: hay que borrar la ejecución fallida antes","No hace falta borrar nada."],
["Se reejecuta solo la parte del notebook que falló","Cada task se reejecuta desde el principio."]]},
{q:"Tienes un job de una sola task que falló. Quieres usar Repair run. ¿Qué pasa?",
o:[["No es aplicable: Repair solo se admite en jobs que orquestan 2 o más tasks. Usa Run now","Correcta. Es una limitación documentada."],
["Funciona igual que en un job multi-task","Hay una restricción de al menos 2 tasks."],
["Funciona pero solo desde la API, no desde la UI","La limitación afecta a todas las vías."],
["Funciona si el job usa un clúster serverless","No depende del tipo de cómputo."]]},
{q:"La task 4 hacía un INSERT que escribió datos parciales antes de fallar. Tras la reparación aparecen filas duplicadas. ¿Qué principio aplica?",
o:[["La reparación no hace las tasks idempotentes: conviene usar operaciones como overwrite o MERGE para que repetir no duplique","Correcta. La documentación advierte de que las escrituras parciales pueden duplicarse."],
["Repair deshace automáticamente las escrituras de la task fallida","No hay rollback automático."],
["Es un bug de Delta que se arregla con VACUUM","Es consecuencia de reejecutar una escritura no idempotente."],
["Hay que habilitar CDF para evitar duplicados","El CDF no impide duplicados."]]}],
e:{code:`# Pensado para Free Edition. Crea un job de 3 tasks desde la UI (Jobs & Pipelines > Create job > Job), todas con cómputo serverless:
#
# task_a (notebook)  ->  task_b (notebook, depende de a)  ->  task_c (notebook, depende de b)
# Parámetro del job (pestaña lateral Job parameters): fecha = 2026-01-01
# Parámetro de CADA task de notebook: clave fecha, valor {{job.parameters.fecha}}
#
# Notebook de task_b:
dbutils.widgets.text("fecha", "")
fecha = dbutils.widgets.get("fecha")
print("procesando", fecha)
assert fecha != "mala", "fecha invalida"   # falla si el parámetro vale "mala"
#
# Notebooks de task_a y task_c: basta una celda con print("a") y print("c").`,
steps:["Crea los tres notebooks y el job como indica el código. Ejecútalo primero con `fecha = 2026-01-01` (Run now): las tres tasks deben pasar.",
"Ahora lánzalo con `fecha = mala`: en la lista de runs usa la flecha junto a Run now, `Run now with different settings`, y cambia `fecha`. PREDICE el estado de cada task antes de mirar el resultado (`task_a` correcta, `task_b` fallida, `task_c` omitida por dependencia fallida).",
"Antes de reparar, edita el notebook de `task_b` y cambia el `print` a `print(\"v2\", fecha)`. Así podrás comprobar qué versión del código se ejecuta en la reparación.",
"En la página de esa ejecución pulsa `Repair run`, cambia el parámetro `fecha` a `2026-01-02` y confirma.",
"Observa en la vista de matriz qué tasks se reejecutan (`task_b` y `task_c`) y cuáles no (`task_a`). Mira el `Repair history` de la run y la salida de `task_b`: ¿aparece `v2`? Debe aparecer, porque la reparación usa la configuración y el código actuales.",
"Rómpelo: crea un segundo job con una sola task que falle y comprueba que `Repair run` no está disponible (la documentación dice que solo para 2 o más tasks): ahí solo queda `Run now`.",
"Free Edition permite hasta 5 tasks concurrentes por cuenta: este experimento (3 tasks en cadena) cabe sin problema.",
"Opcional: consulta `system.lakeflow.job_run_timeline` para ver tus ejecuciones. No está verificado que Free Edition permita leer las system tables.",
"Limpia: elimina los dos jobs (menú de tres puntos del job, `Delete job`) y los notebooks creados."]}},
"CI/CD con bundles y Databricks Git folders": {
g:[
{k:"flow",t:"Pipeline de CI/CD con bundles",n:[["Merge a main","dispara CI"],["Tests","unitarios y de integración"],["`bundle validate -t prod`","detecta errores de configuración"],["`bundle deploy -t prod`","crea o actualiza recursos del target"],["`bundle run`","smoke test (opcional)"]],note:"Autenticación como service principal con OAuth, no con un token personal. `run` ejecuta lo ya desplegado."},
{k:"compare",t:"Modos de target",cols:[["mode: development",["Prefija los recursos por usuario (`[dev usuario]`)","Pausa schedules y triggers","Varios desarrolladores no se pisan en el mismo workspace"]],["mode: production",["Para desplegar a producción","No aísla por usuario","Exige configuración de producción (p. ej. identidad de ejecución clara)"]]],note:"Un databricks.yml, un target por entorno, `-t` elige cuál."},
{k:"flow",t:"Alternativa sin bundles: Git folder de producción",n:[["PR revisada","merge a main"],["CI como service principal","API/CLI de Git folders"],["Git folder de prod","actualizada al último main"],["Jobs","referencian los notebooks de esa carpeta"]],note:"Nadie edita en producción: solo se actualiza desde main."}],
q:["Despliegue con Declarative Automation Bundles: validate / deploy / run y CI/CD.","Modos de target de bundles: development vs. production.","CI/CD con Databricks Git folders.","Declarative Automation Bundles: variables, targets (dev/staging/prod) y overrides por entorno."],
r:[
{q:"Tras mergear a main, CI debe desplegar un bundle en el workspace de producción de forma reproducible y auditable. ¿Qué pipeline es el adecuado?",
o:[["Autenticar como service principal (OAuth), `databricks bundle validate -t prod`, `databricks bundle deploy -t prod` y opcionalmente `databricks bundle run` como smoke test","Correcta. validate detecta errores, deploy aplica el target y una identidad de servicio evita depender de usuarios."],
["Token personal de un desarrollador y `bundle deploy -t dev`","Identidad personal y target equivocado."],
["`bundle run -t prod` antes de desplegar, para probar el job","run ejecuta lo ya desplegado: primero hay que desplegar."],
["Exportar los notebooks con la CLI e importarlos en producción","No despliega jobs, pipelines ni configuración declarativa."]]},
{q:"Varios desarrolladores despliegan el mismo bundle en el workspace compartido de dev. Sus jobs se pisan y los schedules arrancan en dev. ¿Qué ajuste de target resuelve ambos problemas?",
o:[["`mode: development` en el target dev: prefija los recursos por usuario y pausa schedules y triggers","Correcta. Aísla los recursos y evita ejecuciones programadas no deseadas."],
["`mode: production` en el target dev","Production no aísla por usuario."],
["Un databricks.yml distinto por desarrollador","Duplica la configuración y rompe la fuente única."],
["Desplegar con `--force-lock`","Solo fuerza el bloqueo de despliegue."]]},
{q:"Un equipo sin bundles guarda notebooks en Git. Producción debe ejecutar siempre el código revisado de main y nadie debe editar en producción. ¿Qué flujo encaja?",
o:[["Tras cada merge, CI actualiza (como service principal, por API/CLI) una Git folder de producción al último main, y los jobs usan los notebooks de esa carpeta","Correcta. Solo se ejecuta código revisado y no se edita en producción."],
["Hacer commit directamente desde la Git folder de producción","Permite editar en producción y salta la revisión."],
["Copiar notebooks a mano desde la carpeta de un desarrollador","Manual, sin trazabilidad."],
["Apuntar los jobs de producción a las Git folders personales","Ejecutaría código sin revisar y dependiente de usuarios."]]},
{q:"Quieres el mismo job en dev y prod, escribiendo en `dev_sales` y `prod_sales` respectivamente, sin duplicar el recurso. ¿Qué diseño usas en databricks.yml?",
code:`variables:
  catalog:
    default: dev_sales

targets:
  dev:
    mode: development
    default: true
  prod:
    variables:
      catalog: prod_sales`,
o:[["Una variable `catalog` con valor por defecto y override por target; el recurso la usa como `\${var.catalog}` y se despliega con `-t prod`","Correcta. Una definición de recurso y un override por entorno."],
["Dos ficheros databricks.yml, uno por entorno, con los recursos duplicados","Duplica y se desincroniza."],
["Escribir el nombre del catálogo fijo en el notebook y cambiarlo a mano antes de cada despliegue","Manual y propenso a errores."],
["Crear un solo target y cambiar el catálogo con una variable de entorno del clúster","Pierde la trazabilidad por target."]]}],
e:{code:`# NO es una celda de notebook: los bundles exigen la CLI de Databricks, que no puedes instalar en serverless.
# El flujo real se practica en tu máquina local con 'databricks bundle ...' contra tu workspace (no está verificado que
# Free Edition permita la autenticación por CLI: prueba 'databricks auth login --host https://<tu-workspace>').
# En una carpeta local crea hola.py con dos líneas: '# Databricks notebook source' y 'print("hola")', y este databricks.yml:
#
# bundle:
#   name: demo_bundle
# variables:
#   schema:
#     default: default
# resources:
#   jobs:
#     hola:
#       name: hola_\${var.schema}
#       tasks:
#         - task_key: t1
#           notebook_task:
#             notebook_path: ./hola.py
# targets:
#   dev:
#     mode: development
#     default: true
#     workspace:
#       host: https://<tu-workspace>
#   prod:
#     variables:
#       schema: prod
#     workspace:
#       host: https://<tu-workspace>
#
# Comandos:
#   databricks auth login --host https://<tu-workspace>
#   databricks bundle validate
#   databricks bundle deploy -t dev
#   databricks bundle run hola -t dev
#   databricks bundle destroy -t dev`,
steps:["PREDICE: tras `deploy -t dev`, ¿cómo se llama el job en el workspace? Compruébalo en Jobs & Pipelines: debería llevar el prefijo `[dev tu_usuario]` y, si hubiera schedule, estar pausado.",
"Rómpelo: ejecuta `databricks bundle run hola -t prod` antes de desplegar prod. Observa el error: el recurso aún no está desplegado en ese target. Despliega con `databricks bundle deploy -t prod` y repite: ahora corre. Mira que en prod el nombre usa `hola_prod` y no lleva prefijo.",
"Introduce un error de YAML (por ejemplo, dos `task_key` iguales o una clave mal escrita) y lanza `databricks bundle validate`: observa que lo detecta sin desplegar nada.",
"Si no puedes autenticarte con la CLI en Free Edition, anótalo: no está verificado en la documentación. La alternativa es crear un job a mano y practicar `Repair run` (tema anterior); la parte de bundles quedaría como teoría.",
"Limpia: `databricks bundle destroy -t dev` y `databricks bundle destroy -t prod` (si desplegaste prod)."]}},
};
