import type { Extra } from "./types";

export const EXTRA_AUDIT_S1: Extra[] = [
  {
    kind: "boost",
    d: 1,
    title: "Declarative Automation Bundles (databricks.yml)",
    b: [
      "Reglas de validación de `mode: production` al hacer `deploy`: los pipelines deben tener `development: false` (si no, la validación falla), la rama de Git debe coincidir con la del target (se puede saltar con `--force`) y no se deben sobrescribir clusters. En `mode: development`, en cambio, se añade el prefijo `[dev usuario]` y se pausan schedules y triggers (se puede despausar un job concreto con `pause_status: UNPAUSED`). El prefijo y la pausa NO se aplican en production.",
      "Resources en Python: dentro de `load_resources`, cada recurso generado se registra con `resources.add_resource(nombre, recurso)`, normalmente en un bucle (por ejemplo `for pais in paises:` crea un job por país). `include` solo carga ficheros YAML y no genera recursos; un mutator solo modifica recursos que ya existen.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "UDFs: nativas, Python, Pandas y Unity Catalog",
    b: [
      "Funciones de grupo dentro de una UDF SQL de máscara o filtro de fila: `is_member('grupo')` solo mira grupos LOCALES del workspace, así que con un grupo de cuenta (account group) devuelve false aunque la persona pertenezca. Para grupos de cuenta usa `is_account_group_member('grupo')` (recomendado en Unity Catalog). Ejemplo: `RETURN CASE WHEN is_account_group_member('admins') THEN email ELSE '***' END` y se aplica con `ALTER TABLE t ALTER COLUMN email SET MASK cat.sch.mask_email`. Una máscara es una UDF SQL normal y puede llamar a estas funciones.",
      "Para llamar a una función de Unity Catalog hacen falta `USE CATALOG` en el catálogo, `USE SCHEMA` en el esquema y `EXECUTE` sobre la función: `GRANT EXECUTE ON FUNCTION main.util.f TO analistas`. `SELECT` es un privilegio de tablas y vistas, y `USAGE` es del metastore Hive heredado, no de Unity Catalog.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "AUTO CDC APIs (SCD Tipo 1 y Tipo 2)",
    b: [
      "Una streaming table que es destino de un flujo AUTO CDC solo admite flujos AUTO CDC: no se puede escribir en ella con un flujo `append` normal ni mezclar ambos tipos, ni con SCD 1 ni con SCD 2. Una streaming table normal sí acepta varios flujos Append o AUTO CDC, pero el destino de AUTO CDC queda reservado para AUTO CDC. Además `sequence_by` es un parámetro de AUTO CDC y no existe en un flujo `append`.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "Lakeflow Jobs: If/else, For each, task values y cómputo",
    b: [
      "For each: `concurrency` es opcional y su valor por defecto es 1, es decir, las iteraciones se ejecutan una a una. Para paralelizar hay que subirlo explícitamente (por ejemplo `concurrency: 8` procesa hasta 8 elementos a la vez). Con 48 regiones y sin configurarlo, se ejecutan en secuencia.",
      "For each no se puede anidar: la tarea anidada puede ser de cualquier tipo salvo otro For each. No existe un máximo de 2 niveles ni se ignora el interior: simplemente no se admite. Solución para dos niveles de bucle (regiones y, dentro, tiendas): la tarea anidada ejecuta una tarea Run Job que lanza otro job que contiene su propio For each.",
    ],
  },
  {
    kind: "boost",
    d: 1,
    title: "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo",
    b: [
      "Varios triggers en un mismo job (por ejemplo file arrival y un cron nocturno) están en Beta y permiten hasta cinco triggers. La excepción es el trigger continuous: no se puede combinar con ningún otro trigger porque el job ya se está ejecutando de forma continua. Si necesitas file arrival más una ejecución nocturna, quita el continuous.",
    ],
  },
];
