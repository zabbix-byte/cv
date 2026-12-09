import type { BankFile } from "./types";

// Domain 1, topics 0 to 4 (bundles, dependencies, UDFs, ST vs MV, AUTO CDC). 28 questions.
export const BANK_S1A: BankFile = {
  questions: [
    // medium
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A team deploys the bundle below to prod. All three override sources are present on the machine that runs the command. Which warehouse_id does the deployment use?",
      es: "Un equipo despliega el bundle de abajo en prod. Las tres fuentes de override existen en la máquina que ejecuta el comando. ¿Qué warehouse_id usa el despliegue?",
      code: `# databricks.yml
variables:
  warehouse_id:
    default: wh_default
targets:
  prod:
    variables:
      warehouse_id: wh_prod

# .databricks/bundle/prod/variable-overrides.json
{ "warehouse_id": "wh_file" }

# shell
export BUNDLE_VAR_warehouse_id=wh_env
databricks bundle deploy -t prod`,
      o: [
        ["wh_env, because the BUNDLE_VAR_ environment variable outranks the overrides file and the target value", "Correcta. Orden: `--var`, variable de entorno `BUNDLE_VAR_`, fichero `variable-overrides.json`, `targets.<t>.variables` y `default`. Sin `--var`, manda la variable de entorno."],
        ["wh_file, because the variable-overrides.json file is the most specific source for a target", "El fichero de overrides es la tercera fuente: lo superan `--var` y la variable de entorno."],
        ["wh_prod, because values declared under targets.prod always apply when deploying with -t prod", "El override del target es la cuarta fuente: cualquier variable de entorno o fichero de overrides lo supera."],
        ["wh_default, because variable defaults are resolved first and cannot be replaced after validation", "El `default` es la última fuente, solo se usa si nada más define la variable."],
      ],
      k: "Bundles: prioridad de variables (BUNDLE_VAR_ y overrides)" },
    // hard
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A release job must deploy a hotfix from the branch hotfix-12 to a target defined with mode: production and git.branch: main. Validation fails because the current branch does not match the target. The team lead approves a one-off exception that must not require editing databricks.yml. What should the engineer do?",
      es: "Un job de release debe desplegar un hotfix desde la rama hotfix-12 a un target definido con mode: production y git.branch: main. La validación falla porque la rama actual no coincide con la del target. El responsable aprueba una excepción puntual que no debe exigir editar databricks.yml. ¿Qué debe hacer el ingeniero?",
      o: [
        ["Run databricks bundle deploy -t prod --force to override the Git branch validation for this deployment", "Correcta. En `mode: production` se valida que la rama actual coincida con `git.branch`, y `--force` anula esa comprobación."],
        ["Run databricks bundle deploy -t prod --force-lock to bypass the branch check while keeping production mode", "`--force-lock` fuerza la adquisición del bloqueo de despliegue; no afecta a la validación de la rama Git."],
        ["Run databricks bundle deploy -t prod --auto-approve so the branch mismatch is accepted without prompting", "`--auto-approve` omite las confirmaciones interactivas (por ejemplo, al borrar recursos); no relaja la validación de producción."],
        ["Temporarily switch the prod target to mode: development, deploy the hotfix and switch it back afterwards", "Exige editar `databricks.yml` (lo que se quería evitar) y development añade prefijos y pausa schedules, rompiendo producción."],
      ],
      k: "Bundles: mode production, validación de rama y --force" },
    // medium
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A bundle lives in the folder pipelines/. The jobs run notebooks from ../shared_notebooks, which sits outside the bundle root, and those notebooks must be uploaded to the workspace on every deploy. Which configuration achieves this?",
      es: "Un bundle vive en la carpeta pipelines/. Los jobs ejecutan notebooks de ../shared_notebooks, que está fuera de la raíz del bundle, y esos notebooks deben subirse al workspace en cada despliegue. ¿Qué configuración lo logra?",
      o: [
        ["Add ../shared_notebooks to the sync.paths list of databricks.yml", "Correcta. `sync.paths` sincroniza carpetas adicionales, incluso fuera de la raíz del bundle."],
        ["Add ../shared_notebooks/*.py to the top-level include list of databricks.yml", "`include` carga ficheros YAML de configuración adicionales; no sube notebooks ni código al workspace."],
        ["Add ../shared_notebooks to sync.include so the folder is added to the files that get uploaded", "`sync.include` añade patrones de ficheros del propio árbol del bundle que se excluirían por defecto; para carpetas externas se usa `sync.paths`."],
        ["Declare the folder as an artifacts entry with type: whl and build it during deploy", "`artifacts` compila paquetes (wheels), pero eso solo aplica si los notebooks se empaquetan; no sincroniza una carpeta de notebooks."],
      ],
      k: "Bundles: sync.paths para carpetas fuera de la raíz" },
    // easy
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A data engineer runs databricks bundle validate on the configuration below and it reports an error about the targets section. What is wrong?",
      es: "Un ingeniero ejecuta databricks bundle validate sobre la configuración de abajo y obtiene un error en la sección targets. ¿Qué falla?",
      code: `targets:
  dev:
    mode: development
    default: true
  staging:
    default: true
  prod:
    mode: production`,
      o: [
        ["Two targets are marked default: true, and only one target can be the default", "Correcta. La documentación indica que solo un target puede tener `default: true`."],
        ["The staging target has no mode, and every target must declare development or production", "`mode` es opcional: un target sin modo es válido."],
        ["The prod target must also be marked default: true so deployments to production are explicit", "Marcar más targets como default es justo el error; el default es solo una comodidad al omitir `-t`."],
        ["Each target must repeat its own resources block, otherwise nothing is deployed for it", "Lo que un target no sobrescribe cae al valor de nivel superior, así que no hace falta repetir `resources`."],
      ],
      k: "Bundles: un solo target default" },
    // easy
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A CI/CD pipeline runs on every merge to main. It must deploy the bundle to the prod target only when the Python package tests pass and the bundle configuration is valid. Which sequence of steps is correct?",
      es: "Un pipeline de CI/CD se ejecuta en cada merge a main. Debe desplegar el bundle en el target prod solo si pasan los tests del paquete Python y la configuración del bundle es válida. ¿Qué secuencia de pasos es correcta?",
      o: [
        ["pytest, then databricks bundle validate -t prod, then databricks bundle deploy -t prod", "Correcta. Se prueba el código, se valida la configuración y solo entonces se despliega; `run` iría después si hace falta."],
        ["databricks bundle deploy -t prod, then pytest, then databricks bundle validate -t prod", "Despliega antes de probar y validar: un fallo llegaría a producción."],
        ["databricks bundle validate -t prod, then databricks bundle run -t prod, then databricks bundle deploy -t prod", "`run` ejecuta lo ya desplegado, así que lanzarlo antes de `deploy` ejecuta la versión anterior (o falla si no existe)."],
        ["databricks bundle validate -t prod, then databricks bundle deploy -t prod, then pytest against the deployed workspace files", "Los tests unitarios de `tests/` se ejecutan en CI antes de desplegar, no sobre el workspace después."],
      ],
      k: "Bundles: orden de pasos en CI/CD" },
    // hard
    { d: 1, t: "Declarative Automation Bundles (databricks.yml)",
      q: "A platform team wants every job in a bundle to get timeout_seconds: 7200 when none is set. Some jobs are written in YAML and others are generated in Python with load_resources. The rule must be applied centrally, without editing each definition. Which feature should they use?",
      es: "Un equipo de plataforma quiere que cada job de un bundle reciba timeout_seconds: 7200 cuando no tenga ninguno. Unos jobs están en YAML y otros se generan en Python con load_resources. La regla debe aplicarse de forma central, sin editar cada definición. ¿Qué funcionalidad deben usar?",
      o: [
        ["A @job_mutator registered under python.mutators, which can modify YAML and Python jobs", "Correcta. Los mutators modifican recursos existentes, tanto YAML como Python, y abortan el despliegue si lanzan una excepción."],
        ["A load_resources function that adds the timeout to the jobs it generates in its loop", "`load_resources` crea recursos Python nuevos; no modifica los jobs ya definidos en YAML."],
        ["A bundle variable timeout_seconds declared once and overridden in each target's variables", "Una variable solo sustituye valores donde se referencia con `${var.x}`; no inyecta un campo en jobs que no lo declaran."],
        ["A shared YAML file with the default timeout, referenced from the top-level include list", "`include` solo carga más ficheros de configuración; no aplica valores por defecto a recursos ya definidos."],
      ],
      k: "Bundles: mutators vs load_resources" },
    // medium
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "A bundle contains a Python package described by pyproject.toml. The source files of a serverless Lakeflow pipeline in the same bundle import this package. How should the engineer make the package available to the pipeline?",
      es: "Un bundle contiene un paquete Python descrito por pyproject.toml. Los ficheros fuente de un pipeline Lakeflow serverless del mismo bundle importan ese paquete. ¿Cómo debe el ingeniero poner el paquete a disposición del pipeline?",
      o: [
        ["Add environment.dependencies to the pipeline with the entry --editable ${workspace.file_path}", "Correcta. El entorno del pipeline instala el proyecto con `pyproject.toml` desde los ficheros del bundle y sirve a todos los ficheros fuente."],
        ["Add a libraries entry of type whl to the pipeline resource and point it at the dist folder", "En un pipeline, `libraries` declara los ficheros fuente (notebooks o ficheros); las dependencias van en el entorno del pipeline."],
        ["Add an init script to the pipeline that runs pip install on the bundle folder", "Los pipelines serverless no admiten init scripts."],
        ["Start the first pipeline source file with %pip install and call dbutils.library.restartPython()", "Los pipelines no soportan `dbutils.library.restartPython()`: las dependencias se declaran en el entorno."],
      ],
      k: "Dependencias: paquete local en el entorno de un pipeline" },
    // easy
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "A data engineer adds three libraries to a serverless notebook environment and clicks Apply. The session fails to start with a dependency resolution error. Where can the engineer see which requirement conflicts, and what is the right fix?",
      es: "Un ingeniero añade tres librerías al entorno de un notebook serverless y pulsa Apply. La sesión no arranca con un error de resolución de dependencias. ¿Dónde puede ver qué requisito entra en conflicto y cuál es el arreglo correcto?",
      o: [
        ["In the pip logs of the Environment panel; then pin compatible exact versions", "Correcta. El panel Environment muestra el log de instalación y el arreglo habitual es fijar versiones exactas compatibles."],
        ["In the driver logs of the cluster; then restart the cluster so the libraries are reinstalled", "Serverless no tiene un clúster del usuario que reiniciar ni logs de driver para esto."],
        ["In the Spark UI Environment tab; then add an init script that runs pip install --force-reinstall", "Serverless no admite init scripts, y la Spark UI no muestra el log de resolución del entorno."],
        ["In the notebook cell output; then install each library with pip install --no-deps to skip the resolver", "El fallo ocurre al resolver el entorno, antes de ejecutar ninguna celda, y `--no-deps` solo oculta el conflicto."],
      ],
      k: "Dependencias: conflictos y pip logs en serverless" },
    // hard
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "A serverless job defines a job-level environment with pandas==2.1.4. One task runs a notebook that calls dbutils.notebook.run on a child notebook. The child notebook has its own Environment panel configured with pandas==2.2.2. Which pandas version does the child notebook use when run through this job?",
      es: "Un job serverless define un entorno a nivel de job con pandas==2.1.4. Una tarea ejecuta un notebook que llama a dbutils.notebook.run sobre un notebook hijo. El hijo tiene su propio panel Environment configurado con pandas==2.2.2. ¿Qué versión de pandas usa el notebook hijo al ejecutarse desde este job?",
      o: [
        ["2.1.4, because the job-level environment replaces the environments of notebooks called with dbutils.notebook.run", "Correcta. Los notebooks llamados con `dbutils.notebook.run()` usan el entorno del job en lugar del suyo."],
        ["2.2.2, because the child notebook keeps its own Environment panel and the more specific setting wins", "Es al revés: el entorno a nivel de job anula el del notebook hijo, no hay regla de \"más específico gana\"."],
        ["Both versions are installed side by side and Python imports whichever sits first on the path", "Un entorno tiene una sola versión resuelta de cada paquete; no se instalan versiones en paralelo."],
        ["The call fails with a version conflict error because the two environments declare different pandas versions", "No hay comprobación de conflicto entre ambos: simplemente se aplica el entorno del job."],
      ],
      k: "Dependencias: entorno de job vs notebooks hijos" },
    // medium
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "The shared code of a team is a Python project folder (it contains a pyproject.toml) stored in a Unity Catalog volume. An engineer needs it in a serverless notebook without building anything. What is a supported way to do it?",
      es: "El código compartido de un equipo es una carpeta de proyecto Python (con un pyproject.toml) guardada en un volumen de Unity Catalog. Un ingeniero lo necesita en un notebook serverless sin construir nada. ¿Qué forma está soportada?",
      o: [
        ["Add the project path under /Volumes/<catalog>/<schema>/<volume> in the Environment panel", "Correcta. El entorno serverless acepta proyectos Python (carpeta con `pyproject.toml` o `setup.py`) en volúmenes o en `/Workspace`."],
        ["Attach the folder as a cluster library from the Compute page so it is installed on every node", "En serverless no hay clúster del usuario al que adjuntar librerías."],
        ["Reference the folder with an init script that adds it to PYTHONPATH when the session starts", "Serverless no admite init scripts."],
        ["Register the folder as a Maven coordinate so the environment resolves it as a JVM library", "Maven es para librerías JVM y no es la vía de un proyecto Python en el entorno serverless."],
      ],
      k: "Dependencias: proyecto Python en un volumen (serverless)" },
    // easy
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "A job in a bundle runs a task on a job cluster (classic compute, not serverless). The task needs requests==2.32.3 from PyPI installed for that task. Which bundle configuration is correct?",
      es: "Un job de un bundle ejecuta una tarea en un job cluster (cómputo clásico, no serverless). La tarea necesita requests==2.32.3 de PyPI instalado para esa tarea. ¿Qué configuración de bundle es correcta?",
      o: [
        ["Add a libraries list to the task with an entry pypi whose package is requests==2.32.3", "Correcta. En cómputo clásico las dependencias de una tarea se declaran en `libraries` (`whl`, `jar`, `pypi`, `maven`, `requirements`)."],
        ["Add an environment_key to the task and an environments block whose spec.dependencies lists requests==2.32.3", "`environments` con `environment_key` es el mecanismo de serverless, no de un job cluster clásico."],
        ["Add a dependencies list directly under the new_cluster definition of the task", "`new_cluster` no tiene un campo `dependencies`: las librerías se declaran en la tarea con `libraries`."],
        ["Add a libraries list to the task with a pip key whose value is requests==2.32.3", "Casi correcto, pero la clave válida para PyPI es `pypi` (con `package`), no `pip`."],
      ],
      k: "Dependencias: libraries en cómputo clásico" },
    // medium
    { d: 1, t: "Dependencias: PyPI, wheels y serverless",
      q: "A bundle defines the serverless job below. The notebook task fails with ModuleNotFoundError: No module named 'simplejson', although the dependency is listed in the environment. What is the fix?",
      es: "Un bundle define el job serverless de abajo. La tarea de notebook falla con ModuleNotFoundError: No module named 'simplejson', aunque la dependencia figura en el entorno. ¿Cuál es el arreglo?",
      code: `resources:
  jobs:
    ingest:
      name: ingest
      environments:
        - environment_key: default
          spec:
            environment_version: "5"
            dependencies:
              - simplejson==3.19.2
      tasks:
        - task_key: pull_api
          notebook_task:
            notebook_path: ../src/pull_api`,
      o: [
        ["Add environment_key: default to the task so that it uses the environment", "Correcta. Definir el entorno no basta: la tarea debe enlazarlo con `environment_key`."],
        ["Move simplejson==3.19.2 to a libraries list on the task", "`libraries` en la tarea es de cómputo clásico y en serverless lleva justo a este error."],
        ["Add an init script that runs pip install simplejson before the notebook starts", "Serverless no admite init scripts."],
        ["Raise environment_version to the latest value so the package is preinstalled", "La versión del entorno fija el runtime base, no instala por sí sola paquetes de terceros que no vienen incluidos."],
      ],
      k: "Dependencias: falta environment_key en la tarea" },
    // easy
    { d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
      q: "A Lakeflow SQL pipeline must remove every non-digit character from a phone column with 2 billion rows. Which implementation is the most efficient?",
      es: "Un pipeline SQL de Lakeflow debe quitar todos los caracteres que no sean dígitos de una columna de teléfono con 2.000 millones de filas. ¿Qué implementación es la más eficiente?",
      o: [
        ["The built-in function regexp_replace(phone, '[^0-9]', '') in the query", "Correcta. Una función nativa se queda en la JVM y Catalyst la optimiza: es siempre la primera opción si existe."],
        ["A Pandas UDF that applies Series.str.replace with a regular expression", "La Pandas UDF es vectorizada, pero los datos aún salen de la JVM por Arrow; una función nativa es más rápida."],
        ["A Unity Catalog Python function that calls re.sub on each phone value", "Aporta gobierno, pero ejecuta Python fila a fila: innecesario cuando hay una función nativa."],
        ["A Python UDF registered with @udf that calls re.sub on each value", "La Python UDF escalar serializa fila a fila y es una caja negra para Catalyst: la opción más lenta."],
      ],
      k: "UDFs: preferir funciones nativas" },
    // medium
    { d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
      q: "A team needs a Python function that SQL warehouses, notebooks and pipelines can all call, governed in Unity Catalog with permissions. Which statement creates it?",
      es: "Un equipo necesita una función Python que puedan llamar SQL warehouses, notebooks y pipelines, gobernada en Unity Catalog con permisos. ¿Qué sentencia la crea?",
      o: [
        ["CREATE FUNCTION main.util.clean_name(s STRING) RETURNS STRING LANGUAGE PYTHON AS $$ return s.strip().title() $$", "Correcta. Una función Python de Unity Catalog usa `LANGUAGE PYTHON` y el cuerpo en Python entre `$$`; luego se da `GRANT EXECUTE`."],
        ["CREATE FUNCTION main.util.clean_name(s STRING) RETURNS STRING LANGUAGE PYTHON RETURN s.strip().title()", "Sintaxis casi correcta: `RETURN <expresión>` es del cuerpo de una función SQL; el cuerpo Python va entre `$$` con `AS`."],
        ["spark.udf.register(\"clean_name\", lambda s: s.strip().title())", "Crea una función temporal de la sesión: sin gobierno y no visible desde un SQL warehouse."],
        ["CREATE TEMPORARY FUNCTION clean_name AS 'util.CleanName' USING JAR '/Volumes/main/libs/util.jar'", "Una función temporal vive solo en la sesión, y un JAR es una clase JVM, no una función Python gobernada."],
      ],
      k: "UDFs: sintaxis de función Python en Unity Catalog" },
    // medium
    { d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
      q: "A data engineer defines the UDF below without a return type. What is the data type of the column gross in df2?",
      es: "Un ingeniero define la UDF de abajo sin tipo de retorno. ¿Qué tipo de dato tiene la columna gross en df2?",
      code: `from pyspark.sql import functions as F

@F.udf
def with_vat(p):
    return p * 1.21

df2 = df.select(with_vat("price").alias("gross"))`,
      o: [
        ["string, because a Python UDF without a declared return type defaults to StringType", "Correcta. `@udf` a secas devuelve `StringType`; hay que declarar `@F.udf(\"double\")` para obtener un número."],
        ["double, because Spark infers the type from the Python expression p * 1.21 at planning time", "Spark no infiere el tipo del cuerpo de una Python UDF: es una caja negra y el tipo por defecto es string."],
        ["The same type as price, because UDFs keep the type of their input column", "El tipo de salida no depende de la columna de entrada, sino del `returnType` declarado."],
        ["No type: the query fails at analysis time because returnType is mandatory", "`returnType` es opcional en `@udf`: si falta, se asume `StringType`, sin error."],
      ],
      k: "UDFs: tipo de retorno por defecto de una Python UDF" },
    // medium
    { d: 1, t: "UDFs: nativas, Python, Pandas y Unity Catalog",
      q: "The Pandas UDF below is applied to a column amount. A batch contains some negative values. What happens when the query runs?",
      es: "La Pandas UDF de abajo se aplica a una columna amount. Un lote contiene algunos valores negativos. ¿Qué ocurre al ejecutar la consulta?",
      code: `import pandas as pd
from pyspark.sql import functions as F

@F.pandas_udf("double")
def positive_only(x: pd.Series) -> pd.Series:
    return x[x > 0]

df.select(positive_only("amount"))`,
      o: [
        ["The task fails because the returned Series is shorter than the input batch", "Correcta. Una Pandas UDF escalar debe devolver una Series de la misma longitud que la entrada; para anular valores se usa `x.where(x > 0)`."],
        ["The rows with negative amounts are removed from the result of the query", "Una UDF no filtra filas: transforma valores uno a uno y no puede cambiar el número de filas."],
        ["The negative amounts become NULL and the rest of the values are returned unchanged", "Eso lo haría `x.where(x > 0)`; con el filtro booleano se devuelven menos elementos y Spark no rellena huecos."],
        ["The query is rejected at analysis time because Series-to-Series UDFs cannot contain conditions", "Spark no analiza el cuerpo de la función Python: el error aparece en ejecución, no al analizar, y no por usar condiciones."],
      ],
      k: "UDFs: una Pandas UDF debe devolver la misma longitud" },
    // hard
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "A gold report shows revenue per customer segment. Orders is a large append-only table, while the segment attribute of the customers dimension is corrected in place at the source. The report must show every order under the customer's current segment and refresh hourly on serverless, without recomputing everything from scratch when avoidable. What should the engineer define?",
      es: "Un informe gold muestra los ingresos por segmento de cliente. Orders es una tabla grande append-only, mientras que el atributo segmento de la dimensión clientes se corrige en el sitio en el origen. El informe debe mostrar cada pedido bajo el segmento actual del cliente y refrescarse cada hora en serverless, sin recalcular todo desde cero cuando se pueda evitar. ¿Qué debe definir el ingeniero?",
      o: [
        ["A materialized view that joins orders with customers and aggregates revenue by segment", "Correcta. Una MV refleja el estado actual de las fuentes, incluidas correcciones de la dimensión, y se refresca de forma incremental en serverless cuando es posible."],
        ["A streaming table that reads orders as a stream and joins the customers table to each new order", "Cada pedido se procesa una sola vez con el segmento de ese momento: las correcciones posteriores no se reflejan."],
        ["A streaming table that is fully refreshed after every correction of the customers dimension", "Podría dar el resultado, pero reprocesa todo el histórico en cada corrección: justo lo que se quería evitar."],
        ["A view in the pipeline that joins and aggregates the two tables each time it is queried", "Una View no se publica en el catálogo: el informe externo no podría consultarla."],
      ],
      k: "ST vs MV: reflejar correcciones de una dimensión" },
    // easy
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "A developer must define a materialized view in Python in a Lakeflow pipeline. It aggregates the table silver_orders by day. Which implementation is correct?",
      es: "Un desarrollador debe definir una materialized view en Python en un pipeline Lakeflow. Agrega la tabla silver_orders por día. ¿Qué implementación es correcta?",
      o: [
        ["Decorate a function with @dp.materialized_view that returns a batch query over silver_orders", "Correcta. `@dp.materialized_view` define una MV a partir de una consulta por lotes sobre la fuente."],
        ["Decorate a function with @dp.table that returns spark.readStream.table(\"silver_orders\") with the aggregation", "Una lectura en streaming bajo `@dp.table` define una streaming table, que procesa cada registro una sola vez."],
        ["Call dp.create_streaming_table(\"daily_revenue\") and pass the aggregation query as an argument", "`create_streaming_table` crea el destino de una streaming table (por ejemplo para AUTO CDC), no define una MV."],
        ["Run the aggregation in a cell and save it with df.write.mode(\"overwrite\").saveAsTable(\"daily_revenue\")", "Una escritura imperativa queda fuera del grafo declarativo: el pipeline no gestiona su refresco ni sus dependencias."],
      ],
      k: "Pipelines: definir una MV en Python" },
    // medium
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "A medallion design has three layers. Bronze ingests append-only JSON files with Auto Loader. Silver cleans and filters each new record. Gold shows monthly revenue per customer and must reflect late corrections to past months. Which dataset types fit best, in order bronze, silver, gold?",
      es: "Un diseño medallion tiene tres capas. Bronze ingiere ficheros JSON append-only con Auto Loader. Silver limpia y filtra cada registro nuevo. Gold muestra los ingresos mensuales por cliente y debe reflejar correcciones tardías de meses pasados. ¿Qué tipos de dataset encajan mejor, en orden bronze, silver, gold?",
      o: [
        ["Streaming table, streaming table, materialized view", "Correcta. Bronze y silver procesan cada registro una vez; gold agrega y debe reflejar cambios en la fuente, lo que hace una MV."],
        ["Materialized view, materialized view, materialized view", "Las MV son más caras que una ingesta incremental append-only en bronze y silver, donde cada registro se procesa una vez."],
        ["Streaming table, streaming table, streaming table", "Una streaming table en gold procesaría cada registro una vez y no reflejaría las correcciones de meses ya agregados."],
        ["Materialized view, streaming table, materialized view", "Una MV en bronze recalcularía la lectura de ficheros en lugar de ingerir solo los nuevos; la ingesta es de streaming table."],
      ],
      k: "ST vs MV: elegir el tipo por capa medallion" },
    // medium
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "A materialized view in a pipeline on classic compute recomputes its full result at every refresh and takes 40 minutes, although only a small share of the source changes each hour. Which change reduces cost and refresh time the most while keeping the same semantics?",
      es: "Una materialized view de un pipeline en cómputo clásico recalcula todo su resultado en cada refresco y tarda 40 minutos, aunque solo cambia una pequeña parte de la fuente cada hora. ¿Qué cambio reduce más el coste y el tiempo de refresco manteniendo la misma semántica?",
      o: [
        ["Run the pipeline on serverless compute so the materialized view can refresh incrementally", "Correcta. El refresco incremental de las MV requiere cómputo serverless; en clásico se recalcula completo."],
        ["Convert the materialized view into a streaming table so only new rows are processed", "Cambia la semántica: una streaming table procesa cada registro una vez y no refleja updates ni deletes de la fuente."],
        ["Double the worker count of the classic cluster so the full recomputation finishes sooner", "Más cómputo acelera algo, pero sigue siendo un recálculo completo y sube el coste."],
        ["Schedule the refresh every five minutes so each run has less new data to recompute", "En clásico cada refresco recalcula todo el resultado, así que refrescar más a menudo multiplica el coste."],
      ],
      k: "MV: el refresco incremental requiere serverless" },
    // easy
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "In a Lakeflow pipeline, a cleaned dataset feeds two downstream tables. Nobody outside the pipeline needs to query it, and the team does not want to publish or store an extra table in the catalog. Which dataset type should it be?",
      es: "En un pipeline Lakeflow, un dataset limpio alimenta dos tablas posteriores. Nadie fuera del pipeline necesita consultarlo y el equipo no quiere publicar ni almacenar una tabla extra en el catálogo. ¿Qué tipo de dataset debe ser?",
      o: [
        ["A view, which exists only inside the pipeline and is not published to the catalog", "Correcta. Una View es un paso intermedio que solo se puede usar dentro del mismo pipeline."],
        ["A materialized view, which is stored and refreshed as a table in the catalog", "Una MV se persiste y se publica en el catálogo, justo lo que el equipo quiere evitar."],
        ["A streaming table, which stores each record once for the two downstream tables", "Una streaming table también se persiste y se publica en el catálogo."],
        ["A streaming table created with dp.create_streaming_table and filled by an append flow", "Sigue siendo una tabla persistida en el catálogo, solo que con un flujo explícito."],
      ],
      k: "Pipelines: View para pasos intermedios no publicados" },
    // hard
    { d: 1, t: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views",
      q: "A materialized view in a pipeline applies a Python UDF that calls a third-party library. After the library version is upgraded in the pipeline environment, the UDF returns different values for some inputs. The next refresh runs incrementally and rows already computed keep their old results. What should the engineer do?",
      es: "Una materialized view de un pipeline aplica una UDF de Python que llama a una librería de terceros. Tras actualizar la versión de la librería en el entorno del pipeline, la UDF devuelve valores distintos para algunas entradas. El siguiente refresco es incremental y las filas ya calculadas conservan sus resultados antiguos. ¿Qué debe hacer el ingeniero?",
      o: [
        ["Run a full refresh of the materialized view, since detection of UDF changes can miss library upgrades", "Correcta. Databricks intenta detectar cambios en una UDF, pero puede no verlos si la UDF llama a otras librerías; entonces el full refresh es responsabilidad del ingeniero."],
        ["Nothing, because Databricks always detects library changes and recomputes the affected rows", "La detección es un intento, no una garantía: con librerías externas puede fallar."],
        ["Convert the materialized view into a streaming table so every row is processed with the new version", "Una streaming table tampoco reprocesa filas ya procesadas, y cambia la semántica de la MV."],
        ["Re-register the UDF with a new name in the pipeline code so that the query plan changes", "Cambiar el nombre no recalcula las filas ya materializadas: hace falta el refresco completo."],
      ],
      k: "MV: full refresh si cambia la librería de una UDF" },
    // hard
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "A CDC feed also emits TRUNCATE events that must empty the whole target dimension. The flow below was configured to handle them, but the team learns that this combination is not supported. The business agrees that only the current state of the dimension is needed. What should the engineer change?",
      es: "Un feed CDC emite también eventos TRUNCATE que deben vaciar toda la dimensión destino. El flujo de abajo se configuró para tratarlos, pero el equipo descubre que esa combinación no está soportada. El negocio acepta que solo hace falta el estado actual de la dimensión. ¿Qué debe cambiar el ingeniero?",
      code: `dp.create_auto_cdc_flow(
    target="dim_store",
    source="stores_cdc",
    keys=["store_id"],
    sequence_by=col("op_ts"),
    apply_as_truncates=expr("op = 'TRUNCATE'"),
    stored_as_scd_type=2)`,
      o: [
        ["Set stored_as_scd_type=1 and keep apply_as_truncates, which works only with SCD type 1", "Correcta. `apply_as_truncates` solo funciona con SCD tipo 1; SCD tipo 2 no soporta operaciones truncate."],
        ["Replace apply_as_truncates with apply_as_deletes using the same condition, keeping SCD type 2", "`apply_as_deletes` borra o cierra las claves de eventos concretos, no vacía toda la tabla."],
        ["Add track_history_except_column_list=[\"op\"] so the TRUNCATE events do not create versions", "`track_history_*` decide qué columnas crean versiones; no habilita el tratamiento de truncates en SCD tipo 2."],
        ["Add ignore_null_updates=True so the truncate rows with null columns are skipped", "`ignore_null_updates` conserva valores existentes ante nulos en updates; no cambia la compatibilidad de truncate."],
      ],
      k: "AUTO CDC: apply_as_truncates solo con SCD tipo 1" },
    // medium
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "The source only sends the columns that changed; the other columns arrive as NULL. The flow below uses SCD type 1 with ignore_null_updates=True. Two events for key 1 are processed. What does the target hold for key 1 afterwards?",
      es: "El origen solo envía las columnas que cambiaron; las demás llegan como NULL. El flujo de abajo usa SCD tipo 1 con ignore_null_updates=True. Se procesan dos eventos de la clave 1. ¿Qué contiene el destino para la clave 1 después?",
      code: `dp.create_streaming_table("dim_user")
dp.create_auto_cdc_flow(
    target="dim_user",
    source="users_cdc",
    keys=["id"],
    sequence_by=col("seq"),
    ignore_null_updates=True,
    stored_as_scd_type=1)

-- events: (id, name, city, seq)
-- (1, 'Ana', 'Madrid', 1)
-- (1, NULL,  'Lisbon', 2)`,
      o: [
        ["One row: (1, 'Ana', 'Lisbon'), since the NULL name does not overwrite the existing value", "Correcta. Con `ignore_null_updates=True` los nulos de un update conservan el valor del destino; la ciudad sí cambia."],
        ["One row: (1, NULL, 'Lisbon'), since the latest event replaces the whole row, nulls included", "Eso ocurre con el valor por defecto `False`; con `True` los nulos se ignoran."],
        ["One row: (1, 'Ana', 'Madrid'), since an event containing a NULL is discarded entirely", "No se descarta el evento: solo se ignoran sus columnas nulas, y las demás (city) se aplican."],
        ["Two rows, (1, 'Ana', 'Madrid') and (1, NULL, 'Lisbon'), one per event", "SCD tipo 1 guarda una sola fila por clave; el historial por versión es de SCD tipo 2."],
      ],
      k: "AUTO CDC: ignore_null_updates en SCD tipo 1" },
    // hard
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "Two changes to the same key come from one database transaction and carry the same commit_ts. The column log_pos shows their real order. Events can arrive out of order. How should sequence_by be set so the later change always wins?",
      es: "Dos cambios de la misma clave vienen de una misma transacción y llevan el mismo commit_ts. La columna log_pos indica su orden real. Los eventos pueden llegar desordenados. ¿Cómo debe definirse sequence_by para que gane siempre el cambio posterior?",
      o: [
        ["sequence_by=struct(col(\"commit_ts\"), col(\"log_pos\")), which orders by commit_ts and breaks ties with log_pos", "Correcta. Con `struct()` se ordena por el primer campo y los siguientes desempatan."],
        ["sequence_by=col(\"commit_ts\"), because equal timestamps keep the order in which events arrived", "Con empate, el resultado no queda definido por `log_pos`, y los eventos pueden llegar desordenados."],
        ["sequence_by=concat(col(\"commit_ts\"), col(\"log_pos\")), which turns both columns into one sortable string", "Una cadena se ordena lexicográficamente: posiciones de distinta longitud (10 frente a 9) se ordenan mal."],
        ["Keep sequence_by on commit_ts and add log_pos to keys so each change is kept as its own row", "`keys` identifica la fila lógica: añadir `log_pos` crearía claves distintas y se perdería la noción de estado actual por clave."],
      ],
      k: "AUTO CDC: sequence_by con struct para desempatar" },
    // medium
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "The flow below builds an SCD type 2 table that tracks all columns. Three events for key 1 arrive in this order: (Madrid, seq 1), (Lisbon, seq 4), (Sevilla, seq 2). What does the target contain once all three are processed?",
      es: "El flujo de abajo construye una tabla SCD tipo 2 que rastrea todas las columnas. Tres eventos de la clave 1 llegan en este orden: (Madrid, seq 1), (Lisbon, seq 4), (Sevilla, seq 2). ¿Qué contiene el destino cuando se han procesado los tres?",
      code: `dp.create_streaming_table("dim_user")
dp.create_auto_cdc_flow(
    target="dim_user",
    source="users_cdc",
    keys=["id"],
    sequence_by=col("seq"),
    stored_as_scd_type=2)`,
      o: [
        ["Three rows: Madrid (__START_AT 1, __END_AT 2), Sevilla (2, 4) and Lisbon (4, NULL)", "Correcta. Las versiones se ordenan por `sequence_by`, no por llegada: cada una se cierra donde empieza la siguiente y la vigente queda con `__END_AT` NULL."],
        ["Three rows in arrival order: Madrid (1, 4), Lisbon (4, 2) and Sevilla (2, NULL)", "Ordenar por llegada daría intervalos incoherentes (fin anterior al inicio); AUTO CDC ordena por `sequence_by`."],
        ["Two rows: Madrid (1, 4) and Lisbon (4, NULL), because the late Sevilla event is discarded", "En SCD tipo 2 el evento tardío se inserta en su posición del historial; descartarlo es comportamiento de tipo 1."],
        ["One row: Lisbon (4, NULL), because SCD type 2 keeps only the event with the highest sequence", "Eso es SCD tipo 1: el tipo 2 conserva una fila por versión."],
      ],
      k: "AUTO CDC: SCD2 con eventos desordenados" },
    // medium
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "A source system cannot provide a change feed. It only publishes a full copy of its customer table as a Delta table every night. The team needs an SCD type 2 history of customers in a Lakeflow pipeline, including customers that disappear from the copy. What is the best approach?",
      es: "Un sistema origen no puede ofrecer un feed de cambios. Solo publica cada noche una copia completa de su tabla de clientes como tabla Delta. El equipo necesita un historial SCD tipo 2 de clientes en un pipeline Lakeflow, incluidos los clientes que desaparecen de la copia. ¿Cuál es el mejor enfoque?",
      o: [
        ["Use dp.create_auto_cdc_from_snapshot_flow with stored_as_scd_type=2 over the snapshot table", "Correcta. La variante from snapshot compara snapshots sucesivos, genera las versiones SCD2 y detecta las claves que desaparecen."],
        ["Use dp.create_auto_cdc_flow with sequence_by=current_timestamp() and read every snapshot row as an upsert", "Cada fila entra como upsert, pero un cliente que desaparece de la copia no genera ningún evento y nunca se cierra."],
        ["Append each nightly copy to a streaming table with Auto Loader and keep every row as history", "Acumula copias completas duplicadas, sin versiones con `__START_AT` y `__END_AT` ni detección de cambios."],
        ["Define a materialized view over the snapshot table so it always holds the latest copy", "Una MV refleja solo el estado actual: no conserva las versiones anteriores, así que no hay historial."],
      ],
      k: "AUTO CDC: AUTO CDC FROM SNAPSHOT para snapshots completos" },
    // easy
    { d: 1, t: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
      q: "A pipeline update fails because the target of the flow below does not exist. What is the fix?",
      es: "Una actualización del pipeline falla porque el destino del flujo de abajo no existe. ¿Cuál es el arreglo?",
      code: `from pyspark import pipelines as dp
from pyspark.sql.functions import col

dp.create_auto_cdc_flow(
    target="dim_customer",
    source="customers_cdc",
    keys=["customer_id"],
    sequence_by=col("op_ts"),
    stored_as_scd_type=1)`,
      o: [
        ["Call dp.create_streaming_table(\"dim_customer\") before the flow to create the target", "Correcta. El destino de AUTO CDC debe crearse antes como streaming table con `dp.create_streaming_table(...)`."],
        ["Define dim_customer with @dp.table on a function that returns an empty DataFrame", "Un `@dp.table` con consulta propia define un flujo propio sobre ese destino, que no puede mezclarse con AUTO CDC."],
        ["Change stored_as_scd_type to 2, since a target is created automatically only for SCD type 2", "El tipo de SCD no cambia la regla: en ambos casos el destino se crea antes."],
        ["Replace create_auto_cdc_flow with the legacy apply_changes call, which creates its target implicitly", "`apply_changes` es el nombre antiguo de la misma funcionalidad y tiene la misma regla del destino."],
      ],
      k: "AUTO CDC: crear antes el destino con create_streaming_table" },
  ],
  extras: [
    { kind: "boost", d: 1, title: "UDFs: nativas, Python, Pandas y Unity Catalog", b: [
      "Una Python UDF sin tipo de retorno declarado (`@udf` a secas) devuelve `StringType`: Spark no infiere el tipo del cuerpo de la función. Ejemplo: `@F.udf` sobre `p * 1.21` da una columna `string`; declara `@F.udf(\"double\")` para obtener un número.",
      "Una Pandas UDF escalar (`pd.Series -> pd.Series`) debe devolver una Series con la MISMA longitud que la entrada. Filtrar con `x[x > 0]` devuelve menos elementos y falla en ejecución; para anular valores usa `x.where(x > 0)`.",
    ] },
    { kind: "boost", d: 1, title: "Lakeflow Pipelines: Streaming Tables vs. Materialized Views", b: [
      "Si una Materialized View usa una UDF, Databricks intenta detectar los cambios en su comportamiento y hace un refresh completo, pero puede no detectarlos si la UDF llama a otras librerías (por ejemplo tras actualizar una). En ese caso eres tú quien debe lanzar un full refresh de la MV.",
      "En Python, `@dp.materialized_view` es el decorador recomendado para una MV: devuelve una consulta por lotes, por ejemplo `spark.read.table(\"silver_orders\")` con una agregación. Una streaming table se define con `@dp.table` sobre una lectura en streaming (`spark.readStream`).",
    ] },
    { kind: "boost", d: 1, title: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)", b: [
      "`apply_as_truncates` (por ejemplo `expr(\"op = 'TRUNCATE'\")`) vacía todo el destino ante un evento truncate y solo se soporta con SCD tipo 1: SCD tipo 2 no soporta truncates.",
      "`ignore_null_updates=True` (por defecto `False`): los NULL de un update no sobrescriben el valor existente del destino, útil si el origen solo envía las columnas que cambian. Ejemplo: tras `(1, 'Ana', 'Madrid')`, el evento `(1, NULL, 'Lisbon')` deja `(1, 'Ana', 'Lisbon')`.",
      "`sequence_by` acepta una columna o un `struct()`: se ordena por el primer campo y los siguientes desempatan (por ejemplo `struct(col(\"commit_ts\"), col(\"log_pos\"))`). La columna debe ser ordenable y no admite valores NULL.",
      "Si el origen no tiene feed de cambios sino copias completas periódicas, usa `dp.create_auto_cdc_from_snapshot_flow(target=..., source=..., keys=[...], stored_as_scd_type=2)` (en SQL, AUTO CDC FROM SNAPSHOT): compara snapshots sucesivos, genera versiones y detecta las claves que desaparecen. El destino también se crea antes con `dp.create_streaming_table`.",
    ] },
  ],
};
