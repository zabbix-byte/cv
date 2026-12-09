import type { DomainPractice } from "./types";

// S6: Ensuring Data Security and Compliance.
export const S6: DomainPractice = {
"Mínimo privilegio y ACLs": {
g:[
{k:"compare",t:"Dos mundos de permisos, dos candados distintos",cols:[["Datos (Unity Catalog)",["`GRANT SELECT`, `EXECUTE`, `MODIFY`...","Sobre catálogo, esquema, tabla, vista, volumen, función","Se hereda hacia abajo","Decide qué datos puede leer una identidad"]],["Recursos del workspace (ACLs)",["`CAN VIEW`, `CAN RUN`, `CAN MANAGE`...","Sobre jobs, clusters, notebooks, warehouses","Se asigna en cada recurso","Decide quién puede ver, lanzar o editar el recurso"]]],note:"Poder lanzar un job no da acceso a sus tablas, y tener SELECT en una tabla no te deja editar el job que la lee."},
{k:"flow",t:"Receta de mínimo privilegio",n:[["Grupo","concede a grupos, no a personas"],["Nivel más bajo","el objeto más pequeño que cubra la necesidad"],["Service principal","los jobs y el CI/CD corren con una identidad de máquina"],["Revisar","SHOW GRANTS para auditar"]]}],
r:[
{q:"El job nocturno se creó con el token personal de Marta y corre como ella. Marta deja la empresa y su cuenta se desactiva. ¿Qué ocurre y cuál es la mejor práctica?",
o:[["El job empieza a fallar. Hay que ejecutarlo como un service principal con los permisos mínimos necesarios","Correcta. Una identidad personal es un punto único de fallo. Los jobs de producción deben correr como service principal."],
["Sigue funcionando: los permisos de datos están en la tabla, no en el usuario","Los permisos se evalúan contra la identidad con la que corre el job. Si esa identidad desaparece, falla."],
["Funciona, porque Unity Catalog reasigna el job al propietario del catálogo","No existe reasignación automática."],
["Se arregla dándole CAN MANAGE al grupo de ingenieros sobre el job","CAN MANAGE permite editar el job, pero no cambia la identidad de ejecución."]]},
{q:"Un equipo de 40 personas rota cada trimestre. Para que lean `main.ventas.pedidos`, el administrador ejecuta 40 GRANT SELECT, uno por usuario. ¿Cuál es el problema y la solución?",
o:[["Es difícil de auditar y de mantener: se crea un grupo, se concede al grupo y se gestionan las altas y bajas en el grupo","Correcta. Conceder a grupos hace que un cambio de plantilla no toque ningún GRANT."],
["Ninguno: los GRANT individuales son más seguros que los de grupo","Los GRANT por usuario solo multiplican el trabajo y los olvidos."],
["Unity Catalog no permite más de 25 GRANT por tabla","No existe ese límite."],
["Hay que dar SELECT a `account users` para simplificar","Eso sería lo contrario del mínimo privilegio: lo lee toda la cuenta."]]},
{q:"Ana tiene `CAN MANAGE RUN` sobre un job que lee `finanzas.nomina`. Ana no tiene ningún permiso sobre esa tabla y el job corre con el service principal `sp_etl`, que sí lo tiene. ¿Qué ocurre cuando Ana lanza el job?",
o:[["El job funciona: los datos se leen con la identidad con la que corre el job, y Ana solo necesita poder lanzarlo","Correcta. `CAN MANAGE RUN` es un permiso del recurso (job). El acceso a datos lo decide la identidad de ejecución."],
["Falla, porque Ana necesita SELECT sobre la tabla","El acceso a la tabla se evalúa con la identidad del job, no con quien pulsa Ejecutar."],
["Falla, porque `CAN MANAGE RUN` solo permite ver los resultados","`CAN MANAGE RUN` permite lanzar el job."],
["Funciona y además Ana hereda SELECT sobre la tabla","Lanzar un job no concede permisos de datos a nadie."]]}]},

"ABAC con governed tags, row filters y column masks": {
g:[
{k:"flow",t:"Cómo llega una política ABAC a una columna",n:[["Governed tag","`pii = email` en la columna"],["Política en catálogo","`CREATE POLICY ... MATCH COLUMNS has_tag_value(...)`"],["Consulta","un usuario lee la tabla"],["Evaluación","UC comprueba TO / EXCEPT y las tags"],["Resultado","UDF de máscara aplicada o valor real"]],note:"Se evalúa en cada lectura. Una tabla nueva con la columna etiquetada queda protegida sin tocarla."},
{k:"table",t:"La misma consulta, tres lectores (máscara de email)",cols:["usuario","grupo","email que ve"],rows:[["ana","privacy_officers","ana@acme.com"],["luis","analysts","***@acme.com"],["eva","(ninguno)","***@acme.com"]],hl:[0],note:"Ejemplo con la UDF `regexp_replace(e, '^[^@]+', '***')`. Solo quien esté en la excepción ve el dato real."},
{k:"compare",t:"Máscara de columna vs. row filter vs. vista dinámica",cols:[["Column mask",["Cambia el VALOR de una columna","`ALTER COLUMN c SET MASK f`","Una máscara por columna"]],["Row filter",["Quita FILAS completas","`SET ROW FILTER f ON (col)`","La UDF devuelve BOOLEAN"]],["Vista dinámica",["Objeto extra por tabla","No protege la tabla base","No se puede poner máscara a una vista"]]]}],
q:["ABAC con governed tags para column masks a escala.","Column masks y is_account_group_member()."],
r:[
{q:"Tienes este filtro de filas pensado para devolver solo las filas con `department` NULL (la tabla tiene 4 filas y solo una lo es). ¿Qué devuelve `SELECT * FROM employees` con ANSI mode desactivado?",
code:`CREATE FUNCTION salary_filter(dept INT) RETURNS BOOLEAN
RETURN dept IS NULL;

-- department es STRING ('exec', 'engineering'...)
ALTER TABLE employees SET ROW FILTER salary_filter ON (department);`,
o:[["Las 4 filas: el STRING no se puede convertir a INT, llega NULL a la función y `dept IS NULL` es true para todas","Correcta. Es el ejemplo de la documentación: el tipo del parámetro debe coincidir con la columna. Con ANSI mode activado fallaría con error en vez de devolver todo."],
["Solo la fila 91","Esa sería la intención, pero el cast silencioso a NULL hace que pasen todas."],
["Ninguna fila","Devuelve filas cuando la UDF da true, y aquí da true para todas."],
["Un error de compilación al crear la función","La función se crea bien, el problema aparece al evaluarla."]]},
{q:"Quieres enmascarar con una política ABAC la columna `email` en 600 tablas. Etiquetas las columnas con una tag normal (no gobernada) `pii = email` y creas la política con `MATCH COLUMNS has_tag_value('pii','email')`. ¿Qué es lo que la documentación exige?",
o:[["Que la tag sea una governed tag: las políticas ABAC se apoyan en governed tags","Correcta. Las governed tags tienen política de tag (quién las asigna y qué valores admiten) y son la base de ABAC."],
["Nada especial: cualquier tag vale","Una tag libre la puede cambiar cualquiera y no es la base de ABAC."],
["Que cada tabla tenga antes un `SET MASK` manual","Justo lo que ABAC evita."],
["Que la política se cree en cada esquema por separado","Una política en el catálogo se aplica a los esquemas y tablas de ese ámbito."]]},
{q:"Un analista aplica `ALTER TABLE vista_clientes ALTER COLUMN email SET MASK sec.mask_email` sobre una VISTA. ¿Qué dice la documentación sobre row filters y column masks de tabla?",
o:[["No se pueden aplicar a una vista: se aplican a tablas","Correcta. La documentación lo lista como limitación. Lo habitual es proteger la tabla base."],
["Funciona igual que en una tabla","La documentación dice que no se pueden aplicar a vistas."],
["Funciona pero solo para el propietario de la vista","No hay tal excepción."],
["Funciona si la vista es materializada","No cambia la limitación."]]},
{q:"Quieres que privacy_officers vea el email real y el resto lo vea enmascarado, con una política ABAC. ¿Qué cláusula expresa la excepción?",
o:[["`TO account users EXCEPT privacy_officers`","Correcta. TO fija a quién se aplica y EXCEPT enumera a quienes ven el dato sin modificar."],
["`WHEN is_member('privacy_officers')`","WHEN filtra qué tablas del ámbito entran en la política mediante tags, no quién la sufre."],
["`ON COLUMN privacy_officers`","ON COLUMN nombra el alias de la columna a enmascarar."],
["`USING COLUMNS (privacy_officers)`","USING COLUMNS pasa argumentos (columnas o literales) a la UDF."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Catálogo workspace, esquema default. Ejecuta por bloques: un notebook solo muestra el resultado de la última sentencia.
DROP TABLE IF EXISTS workspace.default.clientes_abac;
CREATE TABLE workspace.default.clientes_abac (id INT, email STRING, pais STRING);
INSERT INTO workspace.default.clientes_abac VALUES
  (1,'ana@acme.com','ES'),(2,'luis@acme.com','FR'),(3,'eva@acme.com','ES');

CREATE OR REPLACE FUNCTION workspace.default.mask_email(e STRING)
RETURNS STRING
RETURN CASE WHEN is_account_group_member('privacy_officers') THEN e
            ELSE regexp_replace(e, '^[^@]+', '***') END;

ALTER TABLE workspace.default.clientes_abac
  ALTER COLUMN email SET MASK workspace.default.mask_email;

SELECT * FROM workspace.default.clientes_abac;

-- Row filter: solo filas de ES
CREATE OR REPLACE FUNCTION workspace.default.solo_es(p STRING)
RETURNS BOOLEAN RETURN p = 'ES';
ALTER TABLE workspace.default.clientes_abac
  SET ROW FILTER workspace.default.solo_es ON (pais);
SELECT * FROM workspace.default.clientes_abac;`,
steps:["Predice antes de ejecutar: ¿qué ve tu usuario en `email` y cuántas filas devuelve la última consulta? Eres el único usuario y no estás en ningún grupo `privacy_officers`: debería salir `***@acme.com` y solo las 2 filas de `ES`. Nota: la máscara y el filtro también se aplican al propietario de la tabla.",
"Simula otro lector: cambia la UDF con `CREATE OR REPLACE FUNCTION workspace.default.mask_email(e STRING) RETURNS STRING RETURN CASE WHEN current_user() = 'tu-correo' THEN e ELSE regexp_replace(e, '^[^@]+', '***') END;` (pon tu correo de acceso) y vuelve a leer: ves el dato real. Cambiando el correo por otro ves la máscara. Con un solo usuario no puedes probar un lector distinto de verdad: esto lo simula. Si tu workspace te deja crear grupos de cuenta, otra opción es crear `privacy_officers` y añadirte.",
"Rómpelo (row filter con tipo que no coincide): `ALTER TABLE workspace.default.clientes_abac DROP ROW FILTER;`, crea `CREATE OR REPLACE FUNCTION workspace.default.solo_es_int(p INT) RETURNS BOOLEAN RETURN p IS NULL;`, aplícala con `ALTER TABLE workspace.default.clientes_abac SET ROW FILTER workspace.default.solo_es_int ON (pais);` y lee la tabla. En serverless ANSI mode viene activado, así que lo esperable es un error de conversión de `pais` (STRING) a INT. El caso de la lección (devuelve todas las filas) solo ocurre con ANSI desactivado: prueba `SET spark.sql.ansi.enabled = false;` en la misma sesión y vuelve a leer (ese ajuste sí se puede cambiar en serverless).",
"Prueba `SELECT * FROM workspace.default.clientes_abac VERSION AS OF 1`. La documentación indica que el time travel no está soportado con filtros o máscaras de tabla, así que debería fallar; anota el mensaje real.",
"Prueba aplicar `SET MASK` sobre una vista: `CREATE OR REPLACE VIEW workspace.default.v_clientes AS SELECT * FROM workspace.default.clientes_abac;` y después `ALTER TABLE workspace.default.v_clientes ALTER COLUMN email SET MASK workspace.default.mask_email;`. Observa el error: las máscaras no se aplican a vistas.",
"ABAC (`CREATE POLICY` y governed tags): no he podido verificar que esté disponible en Free Edition. Si el Catalog Explorer muestra governed tags en tu workspace, prueba la política del ejemplo de la documentación. Si no, quédate con máscaras y filtros de tabla.",
"Limpia: `DROP VIEW IF EXISTS workspace.default.v_clientes;`, `ALTER TABLE workspace.default.clientes_abac DROP ROW FILTER;` (si sigue puesto), `ALTER TABLE workspace.default.clientes_abac ALTER COLUMN email DROP MASK;`, `DROP TABLE workspace.default.clientes_abac;` y `DROP FUNCTION` de `mask_email`, `solo_es` y `solo_es_int` (todas en `workspace.default`)."]}},

"Anonimización, pseudonimización y pipelines PII": {
g:[
{k:"table",t:"Un mismo email, cuatro tratamientos",cols:["técnica","valor guardado","¿joins?","¿reversible?"],rows:[["original","ana@acme.com","sí","n/a"],["sha2 sin salt","b4c9...","sí","riesgo: diccionario de emails conocidos"],["sha2 + salt secreto","7e1d...","sí (determinista)","no sin el secreto; sigue siendo dato personal"],["uuid() por fila","3f8a... distinto cada vez","no","no"],["generalización","acme.com","no identifica al cliente","no"]],hl:[2],note:"Los valores hash son ilustrativos. La fila resaltada es la que cumple lo que pide el caso de examen."},
{k:"compare",t:"Anonimización vs. pseudonimización",cols:[["Pseudonimización",["Hash con salt, tokenización","Se puede volver a vincular con información adicional","Sigue siendo dato personal para GDPR","Permite joins consistentes"]],["Anonimización",["Supresión, generalización, agregación","No debe ser posible reidentificar","Sale del ámbito de datos personales si es de verdad irreversible","Suele perder la capacidad de unir por persona"]]]},
{k:"flow",t:"Pipeline con PII: quién ve qué",n:[["Bronze","esquema restringido, solo ingeniería"],["Silver","columnas con governed tag `pii`"],["Máscara de UC","se aplica en cada lectura"],["Analistas","batch y streaming, siempre enmascarado"]],note:"La protección va en Unity Catalog, no en la herramienta de BI."}],
q:["Anonimización y pseudonimización: hashing con salt, tokenización, generalización.","Pipelines PII en batch y streaming con controles de Unity Catalog."],
r:[
{q:"Un job calcula `sha2(email, 256)` sin salt y lo publica a analistas. Un analista tiene una lista de emails de clientes conocidos. ¿Qué puede hacer?",
o:[["Calcular el hash de su lista y cruzarla con la columna para reidentificar a esos clientes","Correcta. Sin salt secreto, el hash es determinista y público: ataque de diccionario."],
["Nada: SHA-256 es irreversible, por tanto el dato es anónimo","Irreversible no equivale a anónimo: se puede recalcular el hash de candidatos."],
["Nada: los analistas no pueden ejecutar sha2","Cualquiera puede ejecutar sha2."],
["Solo puede reidentificar si es admin del workspace","No depende de permisos: basta con calcular el hash."]]},
{q:"Pseudonimizas con `sha2(concat(email, secret('privacy','salt')), 256)` en la tabla A y con `uuid()` en la tabla B. ¿Qué pasa al unir A con B por esa columna?",
o:[["No casa ninguna fila: el uuid de B es distinto por fila y no coincide con el hash de A","Correcta. Para joins consistentes hay que aplicar la misma función determinista en todas las tablas."],
["Casa todo, porque ambas son pseudonimizaciones","Cada técnica produce valores distintos."],
["Casa solo para los emails repetidos","uuid() no repite valores ni siquiera para el mismo email."],
["Falla con error por tipos incompatibles","Ambas son STRING: no hay error, simplemente no coinciden."]]},
{q:"Un equipo dice: 'Hemos aplicado hash con salt secreto, así que los datos ya son anónimos y salen del ámbito de GDPR'. ¿Es correcto?",
o:[["No: es pseudonimización. Quien posea el secreto o información adicional puede vincular de nuevo, y sigue siendo dato personal","Correcta. Los datos pseudonimizados siguen siendo personales."],
["Sí: el hash es irreversible","La clave es que se pueda volver a vincular con información adicional."],
["Sí, si el salt tiene más de 16 caracteres","La longitud del salt no cambia la categoría legal."],
["Sí, si además se guarda en bronze","Dónde se guarde no cambia la clasificación."]]},
{q:"Los analistas leen la tabla silver con una query batch y con una lectura streaming. La máscara de UC se definió sobre la columna de silver. ¿Qué ven en la lectura streaming?",
o:[["Valores enmascarados: la máscara se aplica al leer la tabla, sea batch o streaming, según el grupo","Correcta. Es el enfoque recomendado: control en Unity Catalog para cualquier ruta de lectura."],
["Valores reales, porque streaming no pasa por Unity Catalog","Una lectura de la tabla sí pasa por Unity Catalog."],
["Un error siempre: las máscaras no soportan streaming","No es lo que plantea el diseño recomendado."],
["Valores reales hasta el siguiente micro-batch","No existe ese retraso."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Compara técnicas de pseudonimización. Ejecuta por bloques (un notebook solo muestra el último resultado).
CREATE OR REPLACE TABLE workspace.default.pii_a AS
SELECT * FROM VALUES ('ana@acme.com', 10), ('luis@acme.com', 20) AS t(email, importe);
CREATE OR REPLACE TABLE workspace.default.pii_b AS
SELECT * FROM VALUES ('ana@acme.com', 'ES'), ('luis@acme.com', 'FR') AS t(email, pais);

-- 1) hash sin salt (inseguro) y con salt
SELECT email, sha2(email, 256) AS sin_salt,
       sha2(concat(email, 'mi_salt_de_prueba'), 256) AS con_salt
FROM workspace.default.pii_a;

-- 2) join consistente con la misma función en ambas tablas
SELECT a.importe, b.pais
FROM (SELECT sha2(concat(email,'mi_salt_de_prueba'),256) AS k, importe FROM workspace.default.pii_a) a
JOIN (SELECT sha2(concat(email,'mi_salt_de_prueba'),256) AS k, pais FROM workspace.default.pii_b) b
ON a.k = b.k;`,
steps:["Predice: ¿cuántas filas devuelve el join del paso 2? (deberían ser 2).",
"Rómpelo: en la subconsulta de la tabla b sustituye `sha2(concat(email,'mi_salt_de_prueba'),256)` por `uuid()` (o cambia el salt por `'otro'`) y repite el join. Debe devolver 0 filas.",
"Simula al atacante: ejecuta `SELECT email FROM (SELECT email, sha2(email,256) AS sin_salt, sha2(concat(email,'mi_salt_de_prueba'),256) AS con_salt FROM workspace.default.pii_a) WHERE sin_salt = sha2('ana@acme.com',256)` y comprueba que reidentifica a Ana. Repite cambiando `sin_salt` por `con_salt`: sin conocer el salt no encuentra nada.",
"Generalización: prueba `SELECT split(email,'@')[1] AS dominio, count(*) FROM workspace.default.pii_a GROUP BY 1`. Ya no identifica al cliente, pero no permite unir por persona.",
"El salt de verdad va en `secret('scope','clave')` con un secret scope. En Free Edition no está verificado que puedas crearlo (ni desde la UI ni con el SDK en un notebook); aquí el salt se deja literal solo para la práctica. No lo hagas en producción.",
"Limpia: `DROP TABLE workspace.default.pii_a;` y `DROP TABLE workspace.default.pii_b;`."]}},

"Borrado GDPR (derecho al olvido)": {
g:[
{k:"flow",t:"Borrado físico con deletion vectors",n:[["DELETE","marca filas (deletion vector). Los datos siguen en los ficheros"],["REORG ... APPLY (PURGE)","reescribe ficheros sin las filas"],["VACUUM","borra los ficheros antiguos pasada la retención"],["Hecho","ya no hay copia, ni time travel"]],note:"Con DV, tras el DELETE las filas siguen físicamente en los ficheros actuales."},
{k:"table",t:"Qué sigue existiendo en cada paso (cliente 42)",cols:["paso","consulta normal","ficheros actuales","ficheros antiguos / time travel"],rows:[["antes","visible","sí","n/a"],["DELETE","no visible","sí (marcado en el DV)","sí"],["REORG PURGE","no visible","no","sí (la versión anterior)"],["VACUUM tras retención","no visible","no","no"]],hl:[3],note:"Retención por defecto de ficheros borrados: 7 días (`delta.deletedFileRetentionDuration`)."},
{k:"flow",t:"Más allá de la tabla bronze",n:[["Bronze","DELETE + REORG + VACUUM"],["Streaming table","`skipChangeCommits`, borra aparte en la tabla derivada"],["Materialized view","se actualiza sola con el borrado de origen"],["Orígenes externos","Kafka, ficheros, BBDD: se borra allí también"]]}],
q:["Borrado GDPR: DELETE + REORG PURGE + VACUUM y retentionDurationCheck."],
r:[
{q:"Tabla con deletion vectors. Ejecutas `DELETE FROM clientes WHERE id = 42;` y un auditor lee los ficheros Parquet directamente del almacenamiento. ¿Qué encuentra?",
o:[["Las filas del cliente 42 siguen en los ficheros: el DELETE con DV solo las marca","Correcta. Hace falta REORG ... APPLY (PURGE) y luego VACUUM."],
["Nada: DELETE reescribe siempre los ficheros","Con deletion vectors no los reescribe: solo marca."],
["Los datos están cifrados y no se ven","El cifrado no tiene relación con el borrado."],
["Solo están en la carpeta _delta_log","El log guarda metadatos, no filas."]]},
{q:"Ejecutas DELETE y REORG ... APPLY (PURGE), y a continuación `VACUUM clientes;` con la configuración por defecto, el mismo día. ¿Se han borrado los ficheros antiguos?",
o:[["No: VACUUM por defecto solo elimina ficheros con más de 7 días, así que el cliente aún se puede recuperar con time travel","Correcta. Hay que esperar la retención o reducirla de forma consciente."],
["Sí: REORG PURGE ya los eliminó","REORG deja los ficheros antiguos en el almacenamiento hasta que VACUUM los quite."],
["Sí: VACUUM sin parámetros usa 0 horas","El valor por defecto es 7 días."],
["Falla siempre con error de retención","No falla: simplemente no borra lo reciente."]]},
{q:"Una solicitud GDPR es urgente. Un ingeniero ejecuta `VACUUM clientes RETAIN 0 HOURS`. Obtiene un error sobre la retención. ¿Por qué y qué riesgo tiene su arreglo?",
o:[["Delta comprueba la retención mínima. Se puede desactivar con `spark.databricks.delta.retentionDurationCheck.enabled = false`, con riesgo para lectores y streams concurrentes y el time travel","Correcta. Es la comprobación de seguridad de Delta; la documentación advierte del riesgo."],
["Porque VACUUM no admite la cláusula RETAIN","RETAIN existe en VACUUM."],
["Porque la tabla es gestionada y no se puede vaciar","No es lo que provoca ese error."],
["Se arregla con `OPTIMIZE`","OPTIMIZE compacta, no elimina ficheros antiguos."]]},
{q:"Una streaming table lee de bronze con `readStream.table('bronze.users')`. Borras filas en bronze y la tabla falla en la siguiente ejecución. ¿Por qué?",
o:[["El stream espera solo appends y falla ante commits que borran. Se usa `skipChangeCommits` y se borra aparte en la tabla derivada","Correcta. Con skipChangeCommits se ignoran los commits de borrado, así que el borrado en el destino es manual."],
["Porque bronze tiene demasiadas versiones","No es la causa."],
["Porque los streams no pueden leer tablas con DV","No es lo que dice la documentación."],
["Porque falta ejecutar VACUUM en el stream","VACUUM no interviene en este error."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Comprueba qué borra cada paso. Ejecuta sentencia a sentencia (un notebook solo muestra el último resultado).
-- v0 CREATE, v1 INSERT, v2 DELETE, v3 REORG
DROP TABLE IF EXISTS workspace.default.gdpr_demo;
CREATE TABLE workspace.default.gdpr_demo (id INT, nombre STRING)
TBLPROPERTIES ('delta.enableDeletionVectors' = 'true');
INSERT INTO workspace.default.gdpr_demo VALUES (1,'ana'),(42,'luis'),(3,'eva');

DELETE FROM workspace.default.gdpr_demo WHERE id = 42;
SELECT * FROM workspace.default.gdpr_demo;                       -- luis no aparece
SELECT * FROM workspace.default.gdpr_demo VERSION AS OF 1;       -- ¿y aquí?
DESCRIBE HISTORY workspace.default.gdpr_demo;

REORG TABLE workspace.default.gdpr_demo APPLY (PURGE);
DESCRIBE HISTORY workspace.default.gdpr_demo;

VACUUM workspace.default.gdpr_demo DRY RUN;                       -- qué borraría ahora`,
steps:["Predice: tras el DELETE, ¿aparece luis en `VERSION AS OF 1`? ¿Y en la versión actual? (en la 1 sí, en la actual no).",
"Ejecuta cada bloque y mira `DESCRIBE HISTORY` tras el DELETE y tras el REORG: operaciones (`DELETE`, `REORG`) y `operationMetrics` (por ejemplo `numDeletionVectorsAdded` o ficheros reescritos).",
"Ejecuta `VACUUM ... DRY RUN` y observa si lista ficheros. Con la retención por defecto de 7 días lo normal es que no liste nada: el cliente sigue recuperable con time travel.",
"Rómpelo: intenta `VACUUM workspace.default.gdpr_demo RETAIN 0 HOURS`. Observa el error de comprobación de retención. La lección menciona desactivarla con `SET spark.databricks.delta.retentionDurationCheck.enabled = false`, pero en serverless solo se pueden cambiar unas pocas configuraciones y esa no está entre ellas, así que lo esperable es que falle.",
"Alternativa a probar (no verificada): `ALTER TABLE workspace.default.gdpr_demo SET TBLPROPERTIES ('delta.deletedFileRetentionDuration' = 'interval 0 hours');` y de nuevo `VACUUM ... RETAIN 0 HOURS`. Si funciona, ejecuta otra vez `VERSION AS OF 1`: debe fallar porque los ficheros ya no existen. Es el efecto del time travel perdido. Si no funciona, el resto del experimento sigue siendo válido y el VACUUM real queda solo como teoría.",
"Limpia: `DROP TABLE workspace.default.gdpr_demo;`."]}},
};
