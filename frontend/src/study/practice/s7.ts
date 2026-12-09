import type { DomainPractice } from "./types";

// S7: Data Governance.
export const S7: DomainPractice = {
"Herencia de permisos en Unity Catalog": {
g:[
{k:"tree",t:"La jerarquía de Unity Catalog y hacia dónde viaja un GRANT",n:[[0,"metastore","los privilegios del metastore NO se heredan (salvo READ METADATA)"],[1,"catalog `sales`","`GRANT SELECT` aquí baja a todo lo de abajo"],[2,"schema `sales.emea`","creado después: también lo hereda"],[3,"table / view `orders`","hijo: recibe SELECT heredado"],[3,"volume","hijo"],[3,"function","hijo (se invoca con EXECUTE)"],[2,"schema `sales.apac`","otro hijo, mismas reglas"]],note:"Un privilegio concedido en un nivel se aplica a todos los objetos hijos, actuales y futuros."},
{k:"table",t:"Qué necesita Laura para leer `sales.emea.orders`",cols:["USE CATALOG","USE SCHEMA","SELECT","¿puede leer?"],rows:[["sí","sí","sí","sí"],["no","sí","sí","no"],["sí","no","sí","no"],["sí","sí","no","no"]],hl:[0],note:"Los tres hacen falta. Con solo SELECT no basta."},
{k:"flow",t:"Intentar excluir una tabla de un GRANT de esquema",n:[["`GRANT SELECT ON SCHEMA`","analysts lo reciben"],["`REVOKE ... ON TABLE salaries`","no quita lo heredado del padre"],["Analistas leen salaries","sigue funcionando"],["Solución","mover la tabla a otro esquema o conceder a nivel de tabla"]]}],
q:["Modelo de herencia de permisos en Unity Catalog y privilegios USE.","Herencia de privilegios en Unity Catalog: modelo aditivo, sin DENY."],
r:[
{q:"`analysts` tiene `USE CATALOG` en `sales`, `USE SCHEMA` y `SELECT` en el esquema `sales.emea`. Hoy se crea la tabla `sales.emea.pedidos_2026` . ¿Puede leerla un analista?",
o:[["Sí, sin ningún GRANT nuevo: SELECT concedido en el esquema se hereda a las tablas futuras","Correcta. Un privilegio concedido en el padre se aplica a hijos actuales y futuros."],
["No, hay que volver a conceder SELECT sobre cada tabla nueva","La herencia incluye objetos creados después."],
["No, hasta que el creador de la tabla sea propietario del esquema","La propiedad no interviene en la lectura."],
["Solo después de ejecutar `REFRESH` sobre el esquema","No existe tal paso."]]},
{q:"Pedro es owner del esquema `ventas.eu`. Marta crea la tabla `ventas.eu.pedidos`, así que ella es su owner. ¿Qué relación tiene Pedro con esa tabla según la documentación?",
o:[["No es su owner (la propiedad no se hereda), pero obtiene `MANAGE` sobre ella por ser owner del padre","Correcta. La documentación dice que los owners de un objeto padre obtienen MANAGE sobre los hijos, no la propiedad."],
["Es su owner, porque el owner del esquema es owner de todo lo que contiene","La propiedad no se hereda."],
["No tiene ninguna relación con la tabla hasta que Marta le conceda algo","Obtiene MANAGE por herencia desde el padre."],
["Tiene solo SELECT sobre la tabla","No es lo que describe la documentación."]]},
{q:"Quieres que `analysts` lea 3 de las 40 tablas de `finanzas.reporting` y que no vea el resto. ¿Qué es lo correcto?",
o:[["Dar `USE CATALOG` y `USE SCHEMA` y un `SELECT` solo sobre esas 3 tablas, sin SELECT a nivel de esquema","Correcta. Conceder a nivel de tabla evita lo heredado, y los USE son necesarios igualmente."],
["Dar SELECT en el esquema y REVOKE en las 37 tablas restantes","Los REVOKE en el hijo no anulan lo heredado del padre."],
["Dar solo SELECT en las 3 tablas, sin USE","Sin USE CATALOG y USE SCHEMA no se puede leer."],
["Hacerles owners del esquema y quitarles el resto","Es mucho más privilegio del necesario."]]},
{q:"El administrador ejecuta `GRANT USE SCHEMA ON CATALOG sales TO analysts;` (nótese ON CATALOG). ¿Qué efecto tiene?",
o:[["Concede USE SCHEMA sobre todos los esquemas del catálogo, actuales y futuros, por herencia","Correcta. Es la forma de dar USE SCHEMA en bloque. Sigue haciendo falta SELECT para leer."],
["Da acceso de lectura a todas las tablas","USE SCHEMA no es un permiso de lectura de datos."],
["Falla: USE SCHEMA solo se concede sobre esquemas","Se puede conceder en el catálogo y se hereda."],
["Solo afecta a esquemas existentes hoy","La herencia incluye los futuros."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Eres el único usuario, así que observamos los GRANT con SHOW GRANTS
-- y usamos 'account users' como grupo de prueba. Ejecuta sentencia a sentencia (un notebook solo muestra el último resultado).
DROP SCHEMA IF EXISTS workspace.gov_demo CASCADE;
CREATE SCHEMA workspace.gov_demo;
CREATE TABLE workspace.gov_demo.salarios AS SELECT 1 AS id, 5000 AS importe;

GRANT USE SCHEMA ON SCHEMA workspace.gov_demo TO \`account users\`;
GRANT SELECT ON SCHEMA workspace.gov_demo TO \`account users\`;
SHOW GRANTS ON SCHEMA workspace.gov_demo;

-- tabla creada DESPUÉS del grant
CREATE TABLE workspace.gov_demo.nueva AS SELECT 2 AS id;
SHOW GRANTS ON TABLE workspace.gov_demo.nueva;

-- intento de excluir salarios
REVOKE SELECT ON TABLE workspace.gov_demo.salarios FROM \`account users\`;
SHOW GRANTS ON SCHEMA workspace.gov_demo;
SHOW GRANTS ON TABLE workspace.gov_demo.salarios;`,
steps:["Predice: ¿aparecerá la tabla `nueva` con SELECT para `account users` sin haber ejecutado ningún GRANT sobre ella?",
"Ejecuta y mira el resultado de `SHOW GRANTS ON TABLE workspace.gov_demo.nueva`: muestra todo lo que afecta a la tabla, también lo heredado. Fíjate en las columnas `objectType` y `objectKey` de la fila de `account users`: apuntan al esquema, no a la tabla, así que no es un grant directo. Lo mismo lo ves en Catalog Explorer, tabla `nueva`, pestaña `Permissions`, donde lo heredado se marca como tal.",
"Rómpelo: tras el `REVOKE` de `salarios`, vuelve a ejecutar `SHOW GRANTS ON TABLE workspace.gov_demo.salarios`. ¿Sigue el SELECT heredado del esquema? Esa es la prueba de que no hay un deny por tabla.",
"Aplica la solución: ejecuta `REVOKE SELECT ON SCHEMA` sobre `workspace.gov_demo` para `account users` (con el nombre del grupo entre backticks, como en el GRANT) y después `GRANT SELECT ON TABLE` sobre `workspace.gov_demo.nueva` para ese grupo. Vuelve a mirar los grants de `salarios` (ya no debe aparecer) y de `nueva` (aparece como directo).",
"Con un solo usuario (administrador, que lo puede todo) no puedes ver el fallo de permisos de otra persona. Solo has comprobado los grants registrados. Lo que no he podido verificar en Free Edition es el comportamiento real con un segundo usuario.",
"Limpia: `DROP SCHEMA workspace.gov_demo CASCADE;` (borra tablas y grants con ella)."]}},

"Tags y comentarios para la descubribilidad": {
g:[
{k:"compare",t:"Comentario vs. tag vs. governed tag",cols:[["Comentario",["Texto libre para humanos","`COMMENT ON TABLE ... IS '...'`","Se ve en Catalog Explorer y se busca","No sirve para consultas estructuradas"]],["Tag",["Par clave-valor","`SET TAGS ('domain'='finance')`","Se consulta en `information_schema`","Cualquiera con permiso puede asignar cualquier valor"]],["Governed tag",["Tag con política: quién asigna y qué valores","Base de las políticas ABAC","Nivel de cuenta","Se ve con candado en la UI"]]]},
{k:"table",t:"Qué vista de information_schema responde a cada pregunta",cols:["pregunta de auditoría","vista"],rows:[["¿qué columnas tienen `pii`?","`column_tags`"],["¿qué tablas son del dominio finance?","`table_tags`"],["¿qué esquemas están etiquetados?","`schema_tags`"],["¿qué catálogos están etiquetados?","`catalog_tags`"]],hl:[0],note:"En `system.information_schema` ves los metadatos de todos los catálogos del metastore."}],
q:["Tags y comentarios para descubribilidad y su consulta vía information_schema."],
r:[
{q:"Etiquetas con `ALTER TABLE main.crm.clientes SET TAGS ('pii' = 'email');` y buscas en `column_tags` las columnas con tag `pii`. ¿Qué obtienes?",
o:[["Ninguna fila de esa tabla: esa sentencia etiqueta la TABLA. Debería aparecer en `table_tags`","Correcta. Para etiquetar una columna hay que usar `ALTER COLUMN c SET TAGS`."],
["Todas las columnas de la tabla","Una tag de tabla no se propaga a sus columnas en estas vistas."],
["Un error: `pii` es un nombre reservado","No existe esa reserva."],
["La columna `email` automáticamente","Nada infiere la columna a partir del valor."]]},
{q:"Quieres rellenar un informe de auditoría con todas las columnas `pii` y también ver quién cambió una tag la semana pasada. ¿Qué haces?",
o:[["Consultas `column_tags` para el estado actual y las audit logs del sistema para el historial de cambios","Correcta. Las vistas dan el estado actual. El historial de acciones se saca de los registros de auditoría."],
["Solo `column_tags`: guarda quién y cuándo","Refleja el estado, no el historial de cambios."],
["`DESCRIBE HISTORY` en cada tabla","Es el historial de operaciones Delta, no de tags."],
["`SHOW TBLPROPERTIES`","Las tags de UC no son propiedades de tabla."]]},
{q:"Un ingeniero sin permiso de asignación sobre la governed tag `pii` ejecuta `ALTER TABLE t ALTER COLUMN c SET TAGS ('pii' = 'cualquiera')`. ¿Qué cabe esperar?",
o:[["Falla: las governed tags tienen una política que limita quién las asigna y qué valores admiten","Correcta. Es la diferencia clave con una tag normal."],
["Funciona: cualquier usuario puede etiquetar libremente","Eso aplica a tags no gobernadas."],
["Funciona pero la tag queda en cuarentena hasta que alguien la apruebe","No hay flujo de aprobación así."],
["Funciona y sobrescribe las demás tags de la tabla","SET TAGS asigna esa tag, no borra otras."]]}],
e:{code:`-- Free Edition: SQL editor o celda %sql. Tags normales y comentarios, y su consulta. Ejecuta sentencia a sentencia.
DROP TABLE IF EXISTS workspace.default.clientes_tags;
CREATE TABLE workspace.default.clientes_tags (id INT, email STRING);
COMMENT ON TABLE workspace.default.clientes_tags IS 'Clientes del CRM';
ALTER TABLE workspace.default.clientes_tags
  ALTER COLUMN email SET TAGS ('pii' = 'email');

SELECT * FROM workspace.information_schema.column_tags WHERE schema_name = 'default' AND tag_name = 'pii';
SELECT * FROM workspace.information_schema.table_tags WHERE schema_name = 'default';

-- el error típico: etiquetar la tabla en vez de la columna
ALTER TABLE workspace.default.clientes_tags SET TAGS ('pii' = 'email');
SELECT * FROM workspace.information_schema.table_tags WHERE schema_name = 'default';
SELECT * FROM workspace.information_schema.column_tags WHERE schema_name = 'default';`,
steps:["Predice: ¿cuántas filas devuelve cada SELECT de `column_tags` y `table_tags` en cada momento? (primero 1 de columna y 0 de tabla; después 1 de tabla y 1 de columna).",
"Ejecuta y observa qué vista cambió al etiquetar la tabla frente a la columna. Abre además Catalog Explorer, tabla `clientes_tags`: el comentario y las tags se ven en la pestaña `Overview` (las de columna, junto a la columna en `Columns`), y el comentario se puede buscar desde la barra de búsqueda del workspace.",
"Prueba la misma consulta sobre `system.information_schema.column_tags`. No he verificado que tu usuario de Free Edition pueda leer el catálogo `system`. Si falla, quédate con `workspace.information_schema`.",
"Quita una tag con `ALTER TABLE workspace.default.clientes_tags ALTER COLUMN email UNSET TAGS ('pii');` y comprueba que desaparece de `column_tags`.",
"Governed tags: busca `Governed tags` en Catalog Explorer (o en el menú del catálogo). No he verificado que esté disponible en Free Edition, ni que puedas crearlas al ser una función de cuenta. Si la ves, crea una con valores permitidos y asigna un valor no permitido con `SET TAGS` para ver el rechazo; si no, la diferencia con una tag normal queda solo como teoría.",
"Limpia: `DROP TABLE workspace.default.clientes_tags;`."]}},
};
