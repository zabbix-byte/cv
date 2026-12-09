import type { Extra } from "./types";

// Contenido verificado contra docs.databricks.com (data classification, filters and masks, ABAC,
// pipelines en Unity Catalog, permisos de objetos del workspace, Iceberg, UniForm, federation, sharing).
export const EXTRA_S2S6: Extra[] = [
  // ---------------------------------------------------------------- S6: NUEVO
  {
    kind: "new",
    d: 6,
    topic: {
      t: "Detección de PII y pipelines conformes (batch y streaming)",
      s: "data classification unity catalog class tags ABAC streaming table column mask",
      b: [
        "Detectar PII a mano no escala. Databricks Data Classification es una función de Unity Catalog que usa un sistema agéntico de IA (un LLM) para clasificar y etiquetar datos sensibles en las columnas de tus tablas. Cuando una columna se detecta con confianza alta, recibe una tag del sistema.",
        "Se habilita por catálogo (opcionalmente solo en algunos esquemas): en la pestaña Details del catálogo, junto a Data Classification, pulsa Enable y elige el alcance de esquemas (por defecto 'All selected and future schemas'). Hace falta ser propietario del catálogo o tener `MANAGE` sobre él. Habilitar 'todos' los catálogos no habilita los futuros.",
        "Requiere cómputo serverless (activo por defecto en workspaces con Unity Catalog). Para ver resultados necesitas un SQL warehouse serverless. El análisis es incremental: tablas y columnas nuevas se escanean normalmente en menos de 24 horas, y existe 'Trigger full scan' para reevaluar todo (con un coste parecido al del primer escaneo). Los fallos se reintentan al día siguiente.",
        "El resultado son tags del espacio de nombres `class.*`, por ejemplo `class.email_address`, `class.name`, `class.phone_number`, `class.credit_card`, `class.date_of_birth`, `class.ip_address`, `class.us_ssn` o `class.es_dni`. Son governed tags del sistema, agrupadas en tags globales y regionales (las regionales dependen de la región del workspace) y asociadas a marcos como PII, PCI DSS, GDPR, HIPAA, GLBA o PIPEDA.",
        "Permisos: por defecto solo los administradores de la cuenta tienen `MANAGE` y `ASSIGN` sobre las governed tags del sistema, y pueden concederlos por tag. Para el etiquetado automático hacen falta `USE CATALOG` y `APPLY TAG` sobre el catálogo más `ASSIGN` sobre la tag.",
        "Etiquetado automático (auto-tagging): se activa a nivel de metastore y se puede sobrescribir por catálogo con tres estados (Default heredado, Active, Inactive; manda el catálogo). Las detecciones previas se etiquetan en el siguiente escaneo y las nuevas, de inmediato. Desactivarlo detiene las tags futuras pero NO elimina las existentes.",
        "Los resultados se revisan en la página de resultados (filtro por marco de cumplimiento): columnas detectadas, estado del auto-tagging y 'Unmasked user access (last 7d)'. El panel Review tiene la pestaña Detected Columns (con valores de muestra) y User Access. Los falsos positivos se descartan con el icono Exclude (Beta): quita la tag y evita que se vuelva a aplicar (requiere `APPLY TAG` sobre la tabla).",
        "Los resultados también viven en la system table `system.data_classification.results` (solo accesible con cómputo serverless; por defecto solo la ve el admin de la cuenta). Contiene valores de muestra, así que compártela solo con quien deba verlos. El coste se mide en `system.billing.usage` con `billing_origin_product = 'DATA_CLASSIFICATION'`.",
        "Detección + ABAC = control automático: una política ABAC en el catálogo usa `has_tag('class.email_address')` en `MATCH COLUMNS` y aplica una UDF de máscara. En la UI, desde Review de una tag, pestaña User Access, 'New policy' abre el formulario ya rellenado para enmascarar las columnas con esa tag. Para varias tags se usa una condición con OR, por ejemplo `has_tag('class.name') OR has_tag('class.email_address')`.",
        "Streaming también cuenta. Las máscaras y los row filters de Unity Catalog se pueden definir en streaming tables y materialized views de pipelines: en SQL con `col TIPO MASK catalogo.esquema.fn` y `WITH ROW FILTER fn ON (col)` dentro de `CREATE OR REFRESH STREAMING TABLE`; en Python con `schema=` (con `MASK ...`) y `row_filter=` en `@dp.table` o `dp.create_streaming_table`. En streaming tables no se usa `ALTER TABLE`: se añaden, cambian o quitan con `CREATE OR REFRESH`.",
        "Quién evalúa qué: durante el refresh del pipeline las funciones de máscara y filtro se ejecutan con los derechos del propietario del pipeline, y `CURRENT_USER` e `IS_MEMBER` se evalúan con su contexto. Al consultar la tabla se evalúan con el contexto del usuario que consulta. Así cada lector ve lo suyo aunque el dato se haya cargado con otra identidad.",
        "Pipeline conforme de extremo a extremo: bronze restringido, detección activada en el catálogo, tags `class.*` en las columnas, política ABAC en el catálogo (cubre tablas actuales y futuras) o máscara explícita en la streaming table, `GRANT SELECT` solo a grupos que lo necesiten, y auditoría con `DESCRIBE EXTENDED`, `INFORMATION_SCHEMA` y las columnas de acceso sin máscara de la página de resultados."
      ],
      c: `-- 1) Revisar lo detectado (serverless): columnas y tags aplicadas
SELECT * FROM system.data_classification.results LIMIT 20;

-- 2) Política ABAC en el catálogo: enmascara todo lo detectado como email
CREATE OR REPLACE POLICY mask_detected_email ON CATALOG main
  COLUMN MASK sec.mask_email
  TO \`account users\` EXCEPT privacy_officers
  FOR TABLES
  MATCH COLUMNS has_tag('class.email_address') AS c
  ON COLUMN c;

-- 3) Streaming table con máscara y row filter (pipeline SQL)
CREATE OR REFRESH STREAMING TABLE main.silver.customers_st (
  id INT,
  email STRING MASK sec.mask_email,
  region STRING
)
WITH ROW FILTER sec.region_filter ON (region)
AS SELECT * FROM STREAM main.bronze.customers;

-- Python equivalente
-- @dp.table(schema="id INT, email STRING MASK sec.mask_email, region STRING",
--           row_filter="ROW FILTER sec.region_filter ON (region)")`,
      x: [
        "Data Classification detecta y etiqueta, pero no enmascara por sí sola. El enmascaramiento lo hace una política ABAC (o una máscara de columna) que usa esas tags.",
        "Las tags `class.*` son governed tags del sistema: asignarlas requiere `ASSIGN`, que por defecto solo tienen los admins de la cuenta. Un usuario con solo `APPLY TAG` sobre la tabla no puede asignarlas sin ese permiso sobre la tag.",
        "Desactivar el auto-tagging no borra las tags ya aplicadas. Para quitar una detección errónea se usa Exclude.",
        "Las vistas (Beta) solo se escanean si un admin activa 'Data Classification View Scanning' en Previews, y sus columnas no se etiquetan por defecto. Las metric views no se escanean.",
        "En una streaming table las máscaras y filtros se gestionan con `CREATE OR REFRESH`, no con `ALTER TABLE`.",
        "Con ANSI mode desactivado, un tipo del parámetro de la UDF que no coincide con la columna convierte los valores a NULL en silencio y la máscara o el filtro devuelve resultados erróneos. Los tipos deben coincidir.",
        "No se pueden aplicar máscaras ni filtros de tabla a una vista, ni compartir con OpenSharing tablas con filtros o máscaras de tabla (con ABAC solo si el propietario del share está excluido de la política)."
      ],
      l: [
        ["Data Classification", "data-governance/unity-catalog/data-classification"],
        ["Tags de clasificación soportadas", "data-governance/unity-catalog/data-classification-tags"],
        ["Políticas ABAC", "data-governance/unity-catalog/abac/policies"],
        ["Row filters y column masks", "data-governance/unity-catalog/filters-and-masks/"],
        ["Pipelines con Unity Catalog", "ldp/unity-catalog"]
      ]
    },
    practice: {
      g: [
        {
          k: "flow",
          t: "De la detección a la máscara",
          n: [
            ["Data Classification", "escaneo incremental, serverless, por catálogo"],
            ["Tag `class.*`", "governed tag del sistema en la columna"],
            ["Política ABAC", "`MATCH COLUMNS has_tag('class.email_address')`"],
            ["Lectura", "batch, streaming o dashboard"],
            ["Resultado", "máscara o dato real según TO / EXCEPT"]
          ],
          note: "Una tabla nueva con una columna detectada queda protegida sin tocar la tabla: la política vive en el catálogo."
        },
        {
          k: "compare",
          t: "Quién es 'el usuario' en un pipeline",
          cols: [
            ["Durante el refresh", ["La UDF corre con los derechos del propietario del pipeline", "`CURRENT_USER` e `IS_MEMBER` usan el contexto del propietario", "Escribe el dato en la streaming table o MV"]],
            ["Al consultar", ["La UDF usa el contexto de quien consulta", "Cada lector ve su versión (real o enmascarada)", "Vale para lecturas batch y por streaming de la tabla"]]
          ]
        },
        {
          k: "table",
          t: "Quién hace qué en el cumplimiento",
          cols: ["pieza", "qué hace", "qué NO hace"],
          rows: [
            ["Data Classification", "detecta y pone tags `class.*`", "no enmascara"],
            ["Governed tag", "etiqueta con permisos de asignación", "no cambia el valor"],
            ["Política ABAC / máscara", "aplica la UDF según tag y grupo", "no detecta PII"],
            ["Auditoría", "resultados, `DESCRIBE EXTENDED`, `INFORMATION_SCHEMA`", "no bloquea nada"]
          ],
          hl: [2]
        }
      ],
      r: [
        {
          q: "Quieres que todas las columnas de email del catálogo `main` (cientos de tablas, y futuras) se enmascaren sin etiquetar columna a columna. ¿Qué combinación es la correcta?",
          o: [
            ["Activar Data Classification en el catálogo y crear una política ABAC con `MATCH COLUMNS has_tag('class.email_address')` y una UDF de máscara", "Correcta. La detección aporta las tags y la política en el catálogo cubre tablas actuales y futuras."],
            ["Activar Data Classification: ya enmascara las columnas detectadas", "Detecta y etiqueta, pero no enmascara por sí sola."],
            ["Ejecutar `ALTER TABLE ... SET MASK` en cada tabla con un job semanal", "Funciona, pero es justo lo que ABAC evita y no cubre tablas nuevas hasta el siguiente job."],
            ["Crear una vista dinámica por tabla con `is_account_group_member`", "Duplica objetos y la tabla base queda sin proteger."]
          ]
        },
        {
          q: "Un admin desactiva el auto-tagging en el catálogo `finanzas` tras una avalancha de falsos positivos. ¿Qué pasa con las tags `class.*` ya aplicadas?",
          o: [
            ["Se mantienen: desactivar solo detiene el etiquetado futuro. Las erróneas se quitan una a una con Exclude (Beta)", "Correcta. Desactivar no elimina tags existentes."],
            ["Se eliminan todas automáticamente", "La documentación dice que no se quitan."],
            ["Se mantienen pero dejan de aplicarse las políticas ABAC", "Las políticas siguen evaluando las tags que existan."],
            ["Se eliminan solo las de confianza baja", "Solo se etiquetan detecciones de confianza alta y no hay limpieza por confianza."]
          ]
        },
        {
          q: "Una streaming table se creó con `ssn STRING MASK sec.mask_ssn`. El pipeline lo ejecuta el propietario, que no está en `privacy_officers`. Un auditor del grupo `privacy_officers` consulta la tabla. La UDF usa `is_account_group_member('privacy_officers')`. ¿Qué ve el auditor?",
          o: [
            ["El valor real: al consultar, la función se evalúa con el contexto del usuario que consulta", "Correcta. Solo durante el refresh se usa el contexto del propietario; al consultar, el del invocador."],
            ["El valor enmascarado, porque el propietario no está en el grupo", "El contexto del propietario aplica durante el refresh, no al consultar."],
            ["Un error: las streaming tables no admiten máscaras", "Sí las admiten, declaradas en `CREATE OR REFRESH`."],
            ["El valor real solo si ejecuta antes `ALTER TABLE ... SET MASK`", "No se usa ALTER TABLE en streaming tables."]
          ]
        },
        {
          q: "Quieres añadir una máscara a una columna de una streaming table ya existente. ¿Cómo se hace?",
          o: [
            ["Modificando la definición en el pipeline (`MASK fn` en la columna) y ejecutando `CREATE OR REFRESH`", "Correcta. Máscaras y filtros de streaming tables y MVs se añaden, cambian o quitan por `CREATE OR REFRESH`."],
            ["`ALTER TABLE tabla ALTER COLUMN c SET MASK fn`", "`ALTER TABLE` no está permitido sobre streaming tables."],
            ["`ALTER STREAMING TABLE ... ADD MASK`", "No es la forma documentada."],
            ["Haciendo `DELETE` y reinsertando los datos enmascarados", "Altera los datos en lugar de proteger la lectura."]
          ]
        },
        {
          q: "Para gobernar PII en un pipeline de ingesta, un compañero propone enmascarar solo en el dashboard de BI. ¿Por qué es peor que usar tags y máscaras de Unity Catalog?",
          o: [
            ["Cualquier otra ruta de lectura (notebook, SQL, stream) vería el dato real. La máscara en UC aplica a toda lectura de la tabla", "Correcta. El control debe estar en Unity Catalog, no en la herramienta final."],
            ["Porque los dashboards no pueden enmascarar nunca", "Pueden, pero solo protegen esa ruta."],
            ["Porque UC cobra menos si se enmascara en BI", "No es un criterio de coste."],
            ["Porque las máscaras de BI rompen el checkpoint del stream", "No guarda relación con el checkpoint."]
          ]
        }
      ],
      e: {
        code: `-- Free Edition: catálogo workspace, esquema default, un solo usuario.
-- Ejecútalo en el SQL editor (warehouse serverless): CREATE STREAMING TABLE no corre en una celda de notebook.
-- Ejecuta por bloques. DROP + CREATE para poder repetirlo: un stream no tolera que su origen se reemplace.
DROP TABLE IF EXISTS workspace.default.pii_st;
DROP TABLE IF EXISTS workspace.default.pii_src;
CREATE OR REPLACE FUNCTION workspace.default.mask_ssn(v STRING)
RETURNS STRING
RETURN CASE WHEN is_account_group_member('privacy_officers') THEN v
            ELSE '***-**-****' END;

CREATE TABLE workspace.default.pii_src (id INT, ssn STRING, region STRING);
INSERT INTO workspace.default.pii_src VALUES
  (1,'123-45-6789','US'),(2,'987-65-4321','EU');

-- Streaming table con máscara y row filter (pipeline SQL)
CREATE OR REPLACE FUNCTION workspace.default.only_us(r STRING)
RETURNS BOOLEAN RETURN r = 'US';

CREATE OR REFRESH STREAMING TABLE workspace.default.pii_st (
  id INT, ssn STRING MASK workspace.default.mask_ssn, region STRING)
WITH ROW FILTER workspace.default.only_us ON (region)
AS SELECT * FROM STREAM workspace.default.pii_src;

SELECT * FROM workspace.default.pii_st;`,
        steps: [
          "Predice: tu usuario no está en ningún grupo `privacy_officers`. ¿Qué ves en `ssn` y cuántas filas devuelve `pii_st`? (`***-**-****` y 1 fila, la de `US`).",
          "Ejecuta el bloque y comprueba. Si tu workspace no permite crear la streaming table con `CREATE OR REFRESH STREAMING TABLE` en el SQL editor (no está verificado en Free Edition; el límite de 1 pipeline por tipo podría afectar), prueba lo mismo en una tabla Delta con `ALTER TABLE ... ALTER COLUMN ssn SET MASK` y `SET ROW FILTER`, que sí funcionan en un notebook.",
          "Cambia la UDF con `CREATE OR REPLACE FUNCTION workspace.default.mask_ssn(v STRING) RETURNS STRING RETURN CASE WHEN current_user() = 'tu-correo' THEN v ELSE '***-**-****' END;` y lee de nuevo `pii_st`. Como la UDF se evalúa al consultar, deberías ver el dato real sin refrescar; si no, vuelve a ejecutar el `CREATE OR REFRESH`. Es una simulación de grupos con un solo usuario.",
          "Rómpelo: intenta `ALTER TABLE workspace.default.pii_st ALTER COLUMN ssn SET MASK workspace.default.mask_ssn` o `DROP MASK`. Observa el error y compáralo con la documentación (en streaming tables no se usa `ALTER TABLE`).",
          "Rómpelo (2): crea `CREATE OR REPLACE FUNCTION workspace.default.only_us_int(r INT) RETURNS BOOLEAN RETURN r IS NULL;` y redefine la streaming table con `WITH ROW FILTER workspace.default.only_us_int ON (region)`. Con ANSI activado (por defecto en el warehouse) lo esperable es un error de conversión de `region` (STRING) a INT; con ANSI desactivado los valores pasarían a NULL en silencio y llegarían todas las filas.",
          "Data Classification: en el Catalog Explorer, pestaña Details del catálogo, busca 'Data Classification'. No está verificado que esté disponible en Free Edition ni que puedas asignar tags `class.*` (requieren `ASSIGN`). Si lo ves, habilítalo en un esquema de pruebas y espera el escaneo (hasta 24 horas).",
          "Limpia: `DROP TABLE workspace.default.pii_st;`, `DROP TABLE workspace.default.pii_src;` y `DROP FUNCTION` de `mask_ssn`, `only_us` y `only_us_int`. Si habilitaste Data Classification, deshabilítalo."
        ]
      }
    }
  },

  // ---------------------------------------------------------------- S6: BOOST ACLs
  {
    kind: "boost",
    d: 6,
    title: "Mínimo privilegio y ACLs",
    b: [
      "Permisos de ACL por tipo de objeto del workspace (de menor a mayor). Jobs: `CAN VIEW`, `CAN MANAGE RUN`, `CAN EDIT` (Beta), `IS OWNER`, `CAN MANAGE`. Clusters (compute): `CAN VIEW`, `CAN ATTACH TO`, `CAN RESTART`, `CAN MANAGE`. Pipelines: `CAN VIEW`, `CAN RUN`, `CAN EDIT` (Beta), `CAN MANAGE`, `IS OWNER`. SQL warehouses: `CAN VIEW`, `CAN MONITOR`, `CAN USE`, `IS OWNER`, `CAN MANAGE`. Notebooks, carpetas y ficheros: `CAN READ` (en la UI `CAN VIEW`), `CAN RUN`, `CAN EDIT`, `CAN MANAGE`. Pools: `CAN ATTACH TO`, `CAN MANAGE`. Secret scopes: `READ`, `WRITE`, `MANAGE`. Serving endpoints: `CAN VIEW`, `CAN QUERY`, `CAN MANAGE`.",
      "Jobs en detalle: `CAN VIEW` ve ajustes y resultados; `CAN MANAGE RUN` puede lanzar, lanzar con otros parámetros, cancelar y ver logs; `CAN EDIT` cambia ajustes; `IS OWNER` y `CAN MANAGE` pueden borrar el job y cambiar permisos. Un job tiene un único propietario y un grupo no puede ser propietario.",
      "Pipelines: `CAN RUN` inicia y detiene actualizaciones, `CAN EDIT` cambia ajustes y solo `CAN MANAGE` e `IS OWNER` pueden borrar el pipeline o cambiar permisos.",
      "Clusters: `CAN ATTACH TO` permite adjuntar notebooks y ver Spark UI y métricas (también con `CAN VIEW`); `CAN RESTART` añade terminar, iniciar y reiniciar; solo `CAN MANAGE` edita el clúster, instala librerías, redimensiona, ve los driver logs (por defecto en dedicated y standard) y cambia permisos.",
      "SQL warehouses: `CAN USE` arranca el warehouse y ejecuta consultas pero no ve las consultas de otros ni la pestaña de monitoring; `CAN MONITOR` añade esa visibilidad. Parar, borrar, editar y cambiar permisos requiere `IS OWNER` o `CAN MANAGE`.",
      "Notebooks: `CAN RUN` adjunta, desadjunta y ejecuta comandos, `CAN EDIT` edita celdas y solo `CAN MANAGE` cambia permisos.",
      "Quién gestiona por defecto: los administradores del workspace tienen `CAN MANAGE` sobre todos los objetos y quien crea un objeto recibe `CAN MANAGE` (en jobs, `IS OWNER`). Los objetos heredan los permisos de su carpeta padre: dar acceso a una carpeta da acceso a su contenido.",
      "Run-as: al ejecutar un job con Run Now, la ejecución usa los permisos de la identidad del job (su propietario o run-as), no los de quien pulsó el botón. Por eso los jobs de producción se despliegan para correr como service principal, mientras los humanos solo reciben `CAN VIEW` o `CAN MANAGE RUN`.",
      "Los jobs lanzados por API con `access_control_list` explícito usan esa lista. Si no se indica, usan los permisos por defecto del notebook, y las ACL del job no se aplican a esos envíos.",
      "Las ACL del workspace y los privilegios de Unity Catalog son capas independientes: `CAN MANAGE RUN` en un job no da `SELECT` sobre sus tablas, y `SELECT` no permite editar el job. Para modelos y feature tables en workspaces con Unity Catalog se usan los privilegios de UC, no estas ACL."
    ],
    x: [
      "La UI muestra `CAN VIEW` donde la Permissions API usa `CAN READ` (notebooks, ficheros, carpetas, dashboards, Git folders): es el mismo nivel.",
      "`CAN MANAGE RUN` es el nivel de job para lanzar y cancelar sin poder editar; `CAN MANAGE` además edita y cambia permisos. Para dar solo ejecución no se concede `CAN MANAGE`.",
      "En SQL warehouses `CAN USE` no es `CAN MONITOR`: el primero no ve las consultas ni el monitoring.",
      "`IS OWNER` de un job lo puede tener un usuario o service principal, nunca un grupo, y solo uno.",
      "Los driver logs en dedicated y standard solo los ve `CAN MANAGE` salvo que se configure `spark.databricks.acl.needAdminPermissionToViewLogs` a `false` en ese cómputo."
    ],
    r: [
      {
        q: "El equipo de soporte debe poder lanzar, cancelar y ver los logs del job `ingesta_diaria`, pero no cambiar su definición ni sus permisos. ¿Qué permiso concedes al grupo de soporte sobre el job?",
        o: [
          ["`CAN MANAGE RUN`", "Correcta. Permite lanzar (incluso con otros parámetros), cancelar y ver logs, sin editar ni cambiar permisos."],
          ["`CAN MANAGE`", "Permite además editar el job y cambiar permisos: demasiado."],
          ["`CAN VIEW`", "Solo ve ajustes y resultados, no lanza."],
          ["`IS OWNER`", "Es un único usuario o service principal, no se asigna a un grupo."]
        ]
      },
      {
        q: "Los analistas necesitan ejecutar consultas en el SQL warehouse `bi_wh` y no deben ver las consultas de otros ni modificarlo. ¿Qué permiso es el más ajustado?",
        o: [
          ["`CAN USE`", "Correcta. Arranca y ejecuta consultas sin ver las de otros ni la pestaña de monitoring, y no edita ni cambia permisos."],
          ["`CAN MONITOR`", "Añade ver las consultas y el monitoring, que no se pidió."],
          ["`CAN MANAGE`", "Permite parar, editar y cambiar permisos."],
          ["`CAN VIEW` sobre el warehouse", "No es lo que permite ejecutar consultas en el warehouse."]
        ]
      },
      {
        q: "Un desarrollador tiene `CAN ATTACH TO` sobre un clúster compartido y quiere instalar una librería y ver los driver logs. ¿Qué ocurre?",
        o: [
          ["No puede: instalar librerías y ver los driver logs (por defecto) exige `CAN MANAGE`", "Correcta. `CAN ATTACH TO` solo adjunta notebooks y ve Spark UI y métricas."],
          ["Puede instalar la librería pero no ver los logs", "Instalar librerías también requiere `CAN MANAGE`."],
          ["Puede ambas cosas, porque `CAN ATTACH TO` incluye `CAN RESTART`", "`CAN RESTART` es otro nivel, superior."],
          ["Puede ambas si tiene `SELECT` en las tablas", "Los privilegios de datos no sustituyen a las ACL del clúster."]
        ]
      }
    ],
    g: [
      {
        k: "table",
        t: "Escalera de permisos de un job (de menos a más)",
        cols: ["permiso", "ver ajustes y resultados", "lanzar / cancelar", "editar ajustes", "borrar / cambiar permisos"],
        rows: [
          ["CAN VIEW", "sí", "no", "no", "no"],
          ["CAN MANAGE RUN", "sí", "sí", "no", "no"],
          ["CAN EDIT (Beta)", "sí", "sí", "sí", "no"],
          ["CAN MANAGE / IS OWNER", "sí", "sí", "sí", "sí"]
        ],
        hl: [1],
        note: "La fila resaltada es la respuesta típica de 'solo lanzar y monitorizar'."
      }
    ]
  },

  // ---------------------------------------------------------------- S6: BOOST Anonimización
  {
    kind: "boost",
    d: 6,
    title: "Anonimización, pseudonimización y pipelines PII",
    b: [
      "Supresión tiene varias formas: de columna (no publicar el campo: se omite del SELECT de una vista o tabla gold), de valor (devolver `NULL` o un literal fijo como '***' mediante una column mask) y de registro (quitar la fila con un row filter o un `WHERE`).",
      "Supresión de celdas pequeñas (small cell suppression): al publicar agregados, se suprimen los grupos con menos de k individuos, por ejemplo `GROUP BY codigo_postal HAVING COUNT(*) >= 5`, porque un grupo de 1 o 2 personas permite reidentificar.",
      "Generalización reduce la precisión: fecha de nacimiento a año o a tramo de edad (`year(dob)` o `CASE WHEN age < 30 THEN '<30' ...`), código postal a sus 3 primeros dígitos, salario a rangos. Se combina con supresión de lo que siga siendo único.",
      "Una máscara de columna puede aplicar cualquiera de estas técnicas según quién lee (`NULL` para unos, valor real para el grupo autorizado), mientras que un dato guardado ya suprimido o generalizado en la tabla gold no se puede recuperar desde ella.",
      "Una técnica sola rara vez basta: quitar el nombre pero dejar CP + fecha de nacimiento + sexo puede reidentificar por combinación (cuasi-identificadores). La anonimización real combina supresión de identificadores directos, generalización de cuasi-identificadores y supresión de grupos pequeños."
    ],
    x: [
      "Quitar la columna `nombre` no anonimiza si quedan cuasi-identificadores que, combinados, identifican a una persona.",
      "Una máscara de UC que devuelve NULL solo oculta en la lectura: el dato sigue almacenado en la tabla. Si el requisito es que no exista en el destino, se suprime o generaliza al escribir (capa gold).",
      "Un row filter es supresión de registros; una column mask es supresión o transformación de valores. No confundir con quitar físicamente (DELETE + REORG + VACUUM, que es el borrado GDPR)."
    ],
    r: [
      {
        q: "Publicas un informe gold con el número de clientes por código postal. En algunos CP hay 1 o 2 clientes. ¿Qué técnica reduce el riesgo de reidentificación sin perder todo el informe?",
        o: [
          ["Supresión de celdas pequeñas (`HAVING COUNT(*) >= k`) y, si hace falta, generalizar el CP a menos dígitos", "Correcta. Se eliminan o agrupan los grupos con pocos individuos."],
          ["Aplicar `sha2` al código postal", "Sigue siendo determinista y un CP tiene pocos valores posibles: se invierte fácilmente."],
          ["Añadir una columna `COMMENT` avisando de la sensibilidad", "No cambia los datos publicados."],
          ["Cifrar la tabla en reposo", "El cifrado en reposo no afecta a lo que ve quien consulta."]
        ]
      },
      {
        q: "El requisito dice 'el dato de fecha de nacimiento no debe llegar a la capa gold, pero analítica necesita segmentar por edad'. ¿Qué haces al construir gold?",
        o: [
          ["Generalizar a tramo de edad (o año) y no escribir la fecha exacta", "Correcta. La generalización reduce precisión y la supresión de la fecha exacta evita que exista en gold."],
          ["Escribir la fecha exacta y poner una column mask que devuelva NULL", "El dato sigue almacenado en la tabla y accesible a quien esté excluido de la máscara."],
          ["Escribir el hash de la fecha", "Un hash de una fecha es fácil de invertir (pocos valores posibles) y no permite segmentar por edad."],
          ["Dejar la fecha y quitar el nombre", "Los cuasi-identificadores permiten reidentificar."]
        ]
      }
    ],
    g: [
      {
        k: "table",
        t: "Mismas filas, tres tratamientos",
        cols: ["original (CP, nacimiento)", "generalización", "supresión de celda pequeña"],
        rows: [
          ["28013, 1991-04-02", "280**, 1990-1999", "grupo con 1 persona: eliminado"],
          ["28013, 1993-11-30", "280**, 1990-1999", "grupo de 12 personas: se conserva"]
        ],
        note: "Valores ilustrativos. Se generaliza primero y se suprimen los grupos que siguen siendo demasiado pequeños."
      }
    ]
  },

  // ---------------------------------------------------------------- S2: BOOST Iceberg
  {
    kind: "boost",
    d: 2,
    title: "Formatos y buses de mensajes (Kafka, Kinesis, Pub/Sub, Iceberg)",
    b: [
      "Dos caminos para que un destino de Databricks lo lean motores Iceberg: (1) tabla gestionada Iceberg de Unity Catalog (`USING ICEBERG`), que clientes Iceberg externos pueden leer y escribir vía Iceberg REST Catalog; (2) tabla Delta con UniForm, donde Delta sigue siendo el formato y se genera metadata Iceberg en paralelo, de solo lectura para clientes Iceberg.",
      "Tablas gestionadas Iceberg: requieren Unity Catalog, Databricks Runtime 16.4 LTS o superior, cómputo serverless y Predictive Optimization activa. Usan Parquet, compresión Zstd y soportan Iceberg v1, v2 y v3 (v3 necesita DBR 18 LTS o superior). Unity Catalog se encarga del mantenimiento: expiración de snapshots y compactación.",
      "Pipelines con Iceberg como destino: `CREATE STREAMING TABLE` admite `USING { DELTA | ICEBERG }` (Iceberg en Beta, por defecto DELTA, el formato no se puede cambiar después de crear la tabla). En Python, `@dp.table` y `dp.create_streaming_table` tienen el parámetro `format` con `\"delta\"` o `\"iceberg\"`. Una materialized view admite `USING ICEBERG` (Public Preview).",
      "Restricciones de las tablas gestionadas Iceberg en pipelines: no admiten `PARTITIONED BY` / `partition_cols`, se usa `CLUSTER BY` / `cluster_by` (liquid clustering). En general no tienen columnas generadas de Delta, constraints ni collation, y hay tipos no soportados como `UUID`, `Fixed(L)` o `TIME`.",
      "Materialized view Iceberg: tras crearla se ejecuta `REPAIR TABLE <mv> SYNC METADATA` (o se espera a Predictive Optimization) para sincronizar la metadata. Los lectores Iceberg externos la leen pero no escriben en ella.",
      "CDC incremental con AUTO CDC: el destino es una streaming table que se declara con `CREATE OR REFRESH STREAMING TABLE` o `dp.create_streaming_table` y a la que escribe el flow `AUTO CDC`. El formato del destino se fija en esa declaración con `USING ICEBERG` o `format=\"iceberg\"`. La documentación de AUTO CDC no menciona Iceberg: confirma el soporte de tu caso (SCD1 o SCD2) antes de depender de él.",
      "UniForm se activa con `delta.enableIcebergCompatV2 = true` y `delta.universalFormat.enabledFormats = 'iceberg'` (con column mapping). Genera la metadata Iceberg de forma asíncrona tras cada commit Delta, sin reescribir los Parquet. En streaming tables y materialized views no se puede activar `IcebergCompatV2`; los gestionados por pipeline pueden usar `IcebergCompatV3` para acceso Iceberg externo.",
      "Tablas Iceberg foráneas (Glue, Hive metastore, Snowflake Horizon…) se leen con Lakehouse Federation y son de solo lectura. No son un destino de pipeline."
    ],
    x: [
      "UniForm Iceberg es lectura Iceberg sobre una tabla Delta (solo lectura para clientes Iceberg); una tabla gestionada Iceberg es otro formato nativo con lectura y escritura externa. No son lo mismo.",
      "El formato (`DELTA` o `ICEBERG`) de una streaming table no se cambia después de crearla.",
      "Una tabla gestionada Iceberg no se particiona con `PARTITIONED BY`: se agrupa con `CLUSTER BY`.",
      "Las tablas gestionadas Iceberg solo se pueden crear con Predictive Optimization activada."
    ],
    r: [
      {
        q: "Un pipeline debe publicar una streaming table que Trino (cliente Iceberg) pueda leer y escribir como tabla Iceberg gestionada por Unity Catalog. ¿Cómo la declaras?",
        o: [
          ["`CREATE OR REFRESH STREAMING TABLE t USING ICEBERG CLUSTER BY (k) ...`, o en Python `format=\"iceberg\"` y `cluster_by`", "Correcta. Crea una tabla gestionada Iceberg (Beta). El formato no se cambia luego y se usa CLUSTER BY."],
          ["`CREATE OR REFRESH STREAMING TABLE t PARTITIONED BY (k) USING ICEBERG`", "Las tablas gestionadas Iceberg no admiten `PARTITIONED BY`."],
          ["Crear la tabla Delta y luego `ALTER TABLE t SET FORMAT ICEBERG`", "El formato no se puede cambiar tras la creación."],
          ["Activar `IcebergCompatV2` en la streaming table", "En streaming tables no se puede activar `IcebergCompatV2` y UniForm es de solo lectura para clientes Iceberg."]
        ]
      },
      {
        q: "Tienes una tabla Delta de producción en Unity Catalog y un equipo con Snowflake/Trino solo necesita LEER sus datos como Iceberg, sin duplicar Parquet. ¿Qué eliges?",
        o: [
          ["UniForm: `delta.enableIcebergCompatV2 = true` y `delta.universalFormat.enabledFormats = 'iceberg'`", "Correcta. Genera metadata Iceberg junto a la Delta sobre los mismos Parquet."],
          ["Copiar la tabla a una tabla gestionada Iceberg con un job nocturno", "Duplica datos."],
          ["Crear una tabla foránea con Lakehouse Federation", "La federation lee tablas externas hacia Databricks, no publica tablas Delta como Iceberg."],
          ["Convertir con `VACUUM`", "VACUUM no cambia el formato."]
        ]
      },
      {
        q: "Una materialized view creada con `USING ICEBERG` no la ven los lectores Iceberg externos. ¿Qué paso falta?",
        o: [
          ["Ejecutar `REPAIR TABLE <mv> SYNC METADATA` (o esperar a Predictive Optimization)", "Correcta. Sincroniza la metadata Iceberg de la MV."],
          ["Concederles `CAN MANAGE` en el pipeline", "Son ACL de workspace, no afectan a la metadata Iceberg."],
          ["Cambiar la MV a streaming table", "No es la causa."],
          ["Ejecutar `OPTIMIZE` en la MV", "Las MV no admiten OPTIMIZE."]
        ]
      }
    ],
    g: [
      {
        k: "compare",
        t: "Dos formas de dar acceso Iceberg",
        cols: [
          ["Tabla gestionada Iceberg (USING ICEBERG)", ["Formato nativo Iceberg", "Clientes externos leen y escriben por Iceberg REST", "Requiere DBR 16.4+, serverless y Predictive Optimization", "CLUSTER BY, sin PARTITIONED BY"]],
          ["Delta + UniForm", ["Sigue siendo Delta", "Clientes Iceberg solo leen", "Metadata Iceberg asíncrona tras cada commit", "Propiedades `delta.universalFormat.enabledFormats`"]]
        ]
      }
    ],
    steps: [
      "Parte extra (Iceberg), ya sin relación con los bloques anteriores. No está verificado que Free Edition permita tablas Iceberg ni UniForm: si un paso falla, anota el mensaje y sigue. Ejecuta cada sentencia en una celda `%sql`.",
      "Iceberg gestionado: `CREATE TABLE workspace.default.ice_demo (id INT, v STRING) USING ICEBERG CLUSTER BY (id)` debería funcionar. Luego `CREATE TABLE workspace.default.ice_part (id INT, v STRING) USING ICEBERG PARTITIONED BY (id)` debería fallar: lee el error (no admite `PARTITIONED BY`).",
      "UniForm: crea `CREATE TABLE workspace.default.uni_demo (id INT, v STRING)`, inserta una fila y ejecuta `ALTER TABLE workspace.default.uni_demo SET TBLPROPERTIES ('delta.enableIcebergCompatV2'='true','delta.universalFormat.enabledFormats'='iceberg')`. Después `DESCRIBE EXTENDED workspace.default.uni_demo` y busca la sección `Delta Uniform Iceberg` (la ruta de metadata Iceberg).",
      "Limpia la parte extra: `DROP TABLE IF EXISTS workspace.default.ice_demo`, `ice_part` y `uni_demo` (una sentencia por celda)."
    ]
  },

  // ---------------------------------------------------------------- S2: BOOST Federation / Sharing
  {
    kind: "boost",
    d: 2,
    title: "OpenSharing, Clean Rooms y Lakehouse Federation",
    b: [
      "Privilegios de OpenSharing, todos a nivel de metastore: `CREATE SHARE`, `CREATE RECIPIENT`, `CREATE PROVIDER` (lado destinatario), `USE SHARE`, `USE RECIPIENT`, `USE PROVIDER` (ver proveedores y montar catálogos compartidos), `SET SHARE PERMISSION` y `SELECT` sobre el share (se concede al recipient). Aceptar un share D2D requiere `CREATE PROVIDER`, y montarlo como catálogo requiere `CREATE CATALOG`.",
      "Para añadir una tabla a un share hay que ser propietario del share, tener `USE CATALOG` y `USE SCHEMA` sobre su ubicación y `SELECT` sobre la tabla. Si el propietario pierde `SELECT` (o `READ VOLUME`, o `EXECUTE`), el destinatario pierde el acceso.",
      "`ALTER SHARE s ADD TABLE t WITH HISTORY` permite time travel, lecturas streaming y transacciones sobre la tabla compartida. Por defecto, para tablas es `WITH HISTORY` desde DBR 16.2 y `WITHOUT HISTORY` en versiones anteriores; los esquemas añadidos van siempre `WITH HISTORY`.",
      "D2D no usa token: la plataforma verifica identidad, autentica y audita; el destinatario se crea con `CREATE RECIPIENT r USING ID '<cloud>:<region>:<uuid>'` y su sharing identifier. D2D admite además notebooks, volúmenes, modelos y metric views. Databricks-to-Open sirve a cualquier plataforma (Spark, pandas, Power BI) con bearer token de larga duración u OIDC federation (tokens OAuth de corta duración); no comparte notebooks, volúmenes ni modelos.",
      "El proveedor puede revocar a distintos niveles: un share concreto, direcciones IP, tokens del recipient o el recipient entero. Los tokens abiertos tienen vida configurable y admiten controles de red.",
      "Límites de lo compartido: no se comparten tablas con row filters o column masks de tabla (con ABAC solo si el propietario del share está excluido de la política), ni tablas con collations o foreign keys. Las streaming tables no pueden tener filtros ni máscaras para compartirse, y un destinatario abierto solo lee su snapshot actual. Un share es de solo lectura.",
      "Lakehouse Federation: hay dos tipos. Query federation empuja consultas por JDBC al sistema remoto (MySQL, PostgreSQL, SQL Server, Oracle, Snowflake, Redshift, BigQuery, Teradata, Synapse…). Catalog federation lee tablas foráneas directamente del almacenamiento y las consultas corren solo en cómputo Databricks (Hive metastore, AWS Glue, Snowflake…). Ninguna admite escrituras: acceso de solo lectura gobernado.",
      "Gobierno con credenciales a nivel de conexión: la `CONNECTION` guarda ruta y credenciales (se recomienda `secret('scope','clave')` o un secreto de Unity Catalog para no poner texto plano) y los usuarios finales consultan el foreign catalog con grants de Unity Catalog sobre el catálogo, esquemas y tablas, sin conocer la credencial de la base.",
      "Privilegios de la conexión: `CREATE CONNECTION` (en el metastore; admin del metastore o quien lo tenga), `CREATE FOREIGN CATALOG` sobre la conexión (más `CREATE CATALOG` en el metastore), `USE CONNECTION` (ver detalles, usarla en pipelines de ingesta y `remote_query`), `MANAGE` y `READ METADATA`. Conceder y revocar lo hace el propietario de la conexión o un admin del metastore. Un `GRANT USE CONNECTION` a nivel de metastore solo permite ver detalles; hace falta también por conexión.",
      "Requisitos de cómputo en query federation PostgreSQL: conectividad de red a la base, DBR 13.3 LTS o superior en modo standard o dedicated, o SQL warehouse pro o serverless. Para fuentes con alto volumen o baja latencia, Databricks recomienda Lakeflow Connect en lugar de federation."
    ],
    x: [
      "Federation es lectura: no puedes hacer `INSERT` ni `MERGE` en un foreign catalog.",
      "Quitar `SELECT` al propietario del share corta el acceso del destinatario aunque el share siga existiendo.",
      "D2D = destinatario con Unity Catalog y sharing identifier, sin token. Databricks-to-Open = token o OIDC, sin notebooks, volúmenes ni modelos.",
      "Poner una row filter o column mask de tabla sobre una tabla impide compartirla por OpenSharing, salvo ABAC con el propietario del share excluido."
    ],
    r: [
      {
        q: "Una socia usa Databricks con Unity Catalog y quiere recibir tus tablas y un notebook. ¿Qué modelo y qué dato necesitas de ella?",
        o: [
          ["Databricks-to-Databricks: `CREATE RECIPIENT r USING ID '<sharing identifier>'`; sin tokens", "Correcta. D2D verifica identidad por plataforma y admite notebooks."],
          ["Databricks-to-Open con bearer token", "No comparte notebooks, volúmenes ni modelos."],
          ["Lakehouse Federation hacia su metastore", "Federation lee fuentes externas hacia tu workspace, no comparte."],
          ["Un clean room obligatorio", "Un clean room es otro caso de uso, no requisito de un share."]
        ]
      },
      {
        q: "Los analistas deben consultar PostgreSQL con Lakehouse Federation, pero no deben conocer la contraseña de la base. ¿Cómo se gobierna?",
        o: [
          ["La `CONNECTION` guarda la credencial (con `secret()`), se crea el foreign catalog y se hacen GRANTs de Unity Catalog a un grupo de analistas", "Correcta. Los usuarios se autorizan con grants de UC, no con la credencial de la base."],
          ["Compartir la contraseña por un canal seguro", "Rompe el mínimo privilegio y el control."],
          ["Concederles `CREATE CONNECTION` para que creen la suya", "Es un privilegio de administración, demasiado amplio."],
          ["Darles `CAN MANAGE` sobre el warehouse", "Son ACL del warehouse, no gobiernan el acceso a la base."]
        ]
      },
      {
        q: "Compartes `main.ventas.pedidos` con un destinatario y después alguien aplica una column mask de tabla sobre `pedidos`. ¿Qué dice la documentación?",
        o: [
          ["Una tabla con filtros o máscaras de tabla no se puede compartir; con ABAC solo se comparte si el propietario del share está excluido de la política", "Correcta. Es una limitación explícita de OpenSharing y de filtros y máscaras."],
          ["El destinatario ve la columna enmascarada según su grupo", "Los filtros y máscaras de tabla no se aplican de esa forma a destinatarios."],
          ["Se comparte igual y la máscara se ignora", "No es el comportamiento documentado."],
          ["El share se borra automáticamente", "No se elimina."]
        ]
      }
    ],
    g: [
      {
        k: "compare",
        t: "Query federation vs catalog federation",
        cols: [
          ["Query federation", ["Empuja la consulta por JDBC", "Se ejecuta en Databricks y en el sistema remoto", "Fuentes: PostgreSQL, MySQL, SQL Server, Snowflake…", "Credenciales en la CONNECTION"]],
          ["Catalog federation", ["Lee tablas foráneas desde el almacenamiento", "Corre solo en cómputo Databricks", "Fuentes: Hive metastore, Glue, Snowflake…", "Requiere storage credential y external location"]]
        ],
        note: "En ambos, solo lectura y control con grants de Unity Catalog."
      }
    ]
  }
];
