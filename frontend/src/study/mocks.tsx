// Simplified recreations of Databricks screens, drawn with markup (no screenshots), so the learner can
// see where things live in the workspace without opening it. Labels are kept in English, like the real
// UI. Each screen has numbered pins; `notes` explain them in order (Spanish source, translated like the
// rest). They are recreations: the real UI may differ in layout and wording.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type Mock = { t: string; side: string; crumbs: string[]; body: () => ReactNode; notes: string[] };

/** A numbered marker that the notes under the screen refer to. */
const P = ({ n }: { n: number }) => <i className="mk-pin">{n}</i>;

const NAV: [string, string[]][] = [
  ["", ["Workspace", "Recents", "Catalog", "Jobs & Pipelines", "Compute", "Marketplace"]],
  ["SQL", ["SQL Editor", "Queries", "Dashboards", "Alerts", "Query History", "SQL Warehouses"]],
  ["Data Engineering", ["Job Runs", "Data Ingestion"]],
];

const Btn = ({ children, main }: { children: ReactNode; main?: boolean }) => <span className={"mk-btn" + (main ? " is-main" : "")}>{children}</span>;
const Tabs = ({ items, on }: { items: string[]; on: string }) => (
  <div className="mk-tabs">
    {items.map((t) => (
      <span key={t} className={t === on ? "is-on" : ""}>
        {t}
      </span>
    ))}
  </div>
);
const Table = ({ cols, rows, hl = [] }: { cols: ReactNode[]; rows: ReactNode[][]; hl?: number[] }) => (
  <table className="mk-table">
    <thead>
      <tr>
        {cols.map((c, i) => (
          <th key={i}>{c}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((r, i) => (
        <tr key={i} className={hl.includes(i) ? "is-hl" : ""}>
          {r.map((c, j) => (
            <td key={j}>{c}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
const Field = ({ l, children }: { l: string; children: ReactNode }) => (
  <div className="mk-field">
    <span className="mk-field__l">{l}</span>
    <span className="mk-field__v">{children}</span>
  </div>
);
/** A node of a task or table graph. s: ok | bad | skip | run. */
const Node = ({ name, sub, s = "ok", children }: { name: string; sub?: string; s?: string; children?: ReactNode }) => (
  <div className={"mk-node is-" + s}>
    <b>{name}</b>
    {sub && <small>{sub}</small>}
    {children}
  </div>
);
const Arr = () => <span className="mk-arr" aria-hidden="true" />;
const Dot = ({ s }: { s: string }) => <span className={"mk-dot is-" + s} />;

export const MOCKS: Record<string, Mock> = {
  "catalog-perms": {
    t: "Catalog Explorer: pestaña Permissions de una tabla",
    side: "Catalog",
    crumbs: ["Catalog", "workspace", "default", "orders"],
    body: () => (
      <div className="mk-split">
        <div className="mk-tree">
          <div>
            <P n={1} /> ▾ workspace
          </div>
          <div className="d1">▾ default</div>
          <div className="d2">▸ Tables</div>
          <div className="d3 is-on">▦ orders</div>
          <div className="d3">▦ customers</div>
          <div className="d2">▸ Volumes</div>
          <div className="d2">▸ Functions</div>
          <div>▸ system</div>
          <div>▸ samples</div>
        </div>
        <div>
          <h4 className="mk-h">▦ orders</h4>
          <Tabs items={["Overview", "Sample Data", "Details", "Permissions", "History", "Lineage", "Insights", "Quality"]} on="Permissions" />
          <div className="mk-row">
            <Btn main>
              Grant <P n={2} />
            </Btn>
            <Btn>Revoke</Btn>
          </div>
          <Table
            cols={["Principal", "Privilege", "Object"]}
            rows={[
              ["analistas", "SELECT", "workspace.default.orders"],
              [
                "analistas",
                "USE SCHEMA",
                <>
                  workspace.default <P n={3} />
                </>,
              ],
              ["analistas", "USE CATALOG", "workspace"],
              ["data_eng", "ALL PRIVILEGES", "workspace.default"],
            ]}
            hl={[1, 2]}
          />
        </div>
      </div>
    ),
    notes: [
      "El árbol sigue el espacio de nombres de tres niveles: catálogo, esquema y objeto (tablas, vistas, volúmenes, funciones).",
      "`Grant` abre un diálogo donde eliges principal (usuario, grupo o service principal) y privilegios. Es lo mismo que `GRANT ... ON TABLE ... TO ...` en SQL.",
      "Los privilegios concedidos en el esquema o el catálogo aparecen heredados aquí. Para leer la tabla hacen falta `USE CATALOG`, `USE SCHEMA` y `SELECT`.",
    ],
  },
  lineage: {
    t: "Catalog Explorer: pestaña Lineage (linaje)",
    side: "Catalog",
    crumbs: ["Catalog", "workspace", "default", "silver_orders", "Lineage"],
    body: () => (
      <div>
        <Tabs items={["Overview", "Sample Data", "Details", "Permissions", "History", "Lineage", "Insights"]} on="Lineage" />
        <div className="mk-graph">
          <Node name="bronze_orders" sub="Table" />
          <Arr />
          <Node name="silver_orders" sub="Table · selected" s="run">
            <P n={1} />
          </Node>
          <Arr />
          <div className="mk-col">
            <Node name="gold_daily_sales" sub="Materialized view" />
            <Node name="Sales dashboard" sub="Dashboard" />
            <Node name="nightly_job" sub="Job">
              <P n={2} />
            </Node>
          </div>
        </div>
        <p className="mk-cap">
          Column lineage: <code>silver_orders.amount</code> ← <code>bronze_orders.raw.amount</code> <P n={3} />
        </p>
      </div>
    ),
    notes: [
      "Unity Catalog captura el linaje automáticamente a partir de las consultas que se ejecutan: no hay que declararlo.",
      "Aguas abajo no solo hay tablas: también notebooks, jobs, pipelines y dashboards que leen la tabla.",
      "Al pulsar una columna ves el linaje a nivel de columna. Sirve para analizar el impacto antes de cambiar o borrar algo.",
    ],
  },
  "job-graph": {
    t: "Lakeflow Jobs: pestaña Tasks con If/else y For each",
    side: "Jobs & Pipelines",
    crumbs: ["Jobs & Pipelines", "nightly_orders"],
    body: () => (
      <div className="mk-split mk-split--r">
        <div>
          <div className="mk-row">
            <Tabs items={["Runs", "Tasks"]} on="Tasks" />
            <span className="mk-grow" />
            <Btn main>Run now</Btn>
          </div>
          <div className="mk-graph">
            <Node name="ingest" sub="Notebook" />
            <Arr />
            <Node name="has_rows" sub="If/else condition">
              <P n={1} />
              <code className="mk-tiny">{"{{tasks.ingest.values.rows}} > 0"}</code>
            </Node>
            <Arr />
            <div className="mk-col">
              <Node name="per_country" sub="For each · true">
                <P n={2} />
                <code className="mk-tiny">{"inputs: [ES, RO, US]"}</code>
              </Node>
              <Node name="notify_empty" sub="Notebook · false" s="skip" />
            </div>
          </div>
        </div>
        <div className="mk-panel">
          <h5>Task: ingest</h5>
          <Field l="Type">Notebook</Field>
          <Field l="Path">/Workspace/etl/ingest</Field>
          <Field l="Compute">
            Serverless <P n={3} />
          </Field>
          <Field l="Parameters">date = {"{{job.parameters.date}}"}</Field>
          <Field l="Retries">
            1 retry · every 1 min <P n={4} />
          </Field>
          <Field l="Timeout">60 min</Field>
          <h5>Job details</h5>
          <Field l="Schedules & Triggers">Scheduled · 02:00 UTC</Field>
          <Field l="Job parameters">date</Field>
          <Field l="Notifications">On failure: data_eng</Field>
        </div>
      </div>
    ),
    notes: [
      "Una tarea If/else condition compara valores (por ejemplo un task value de otra tarea) y solo ejecuta la rama true o la false. La otra rama queda como Excluded.",
      "For each ejecuta una tarea anidada una vez por cada elemento de una lista, con concurrencia configurable.",
      "Cada tarea elige su cómputo: serverless, un job cluster o un SQL warehouse para tareas SQL.",
      "Los reintentos y el timeout se configuran por tarea, no por job.",
    ],
  },
  "job-repair": {
    t: "Lakeflow Jobs: una ejecución fallida y Repair run",
    side: "Jobs & Pipelines",
    crumbs: ["Jobs & Pipelines", "nightly_orders", "Run 8812"],
    body: () => (
      <div>
        <div className="mk-row">
          <Tabs items={["Runs", "Tasks"]} on="Runs" />
          <span className="mk-grow" />
          <Btn main>
            Repair run <P n={2} />
          </Btn>
        </div>
        <Table
          cols={["Task", "Run 8809", "Run 8810", "Run 8811", "Run 8812"]}
          rows={[
            ["ingest", <Dot s="ok" />, <Dot s="ok" />, <Dot s="ok" />, <Dot s="ok" />],
            [
              "transform",
              <Dot s="ok" />,
              <Dot s="ok" />,
              <Dot s="ok" />,
              <>
                <Dot s="bad" /> <P n={1} />
              </>,
            ],
            ["publish", <Dot s="ok" />, <Dot s="ok" />, <Dot s="ok" />, <Dot s="skip" />],
          ]}
          hl={[1]}
        />
        <div className="mk-dialog">
          <h5>Repair job run</h5>
          <label>
            <input type="checkbox" checked readOnly /> transform (Failed)
          </label>
          <label>
            <input type="checkbox" checked readOnly /> publish (Upstream failed)
          </label>
          <label className="is-off">
            <input type="checkbox" readOnly /> ingest (Succeeded)
          </label>
          <Field l="Job parameters">
            date = 2026-12-08 <P n={3} />
          </Field>
          <div className="mk-row">
            <span className="mk-grow" />
            <Btn>Cancel</Btn>
            <Btn main>Repair run</Btn>
          </div>
        </div>
      </div>
    ),
    notes: [
      "La matriz de ejecuciones muestra cada tarea en cada run. Rojo es fallida y gris es omitida porque falló una tarea anterior.",
      "Repair run vuelve a ejecutar solo las tareas fallidas y las que dependen de ellas. Las que ya terminaron bien no se repiten.",
      "En el diálogo puedes cambiar los parámetros (parameter overrides) antes de reparar, por ejemplo para corregir una fecha.",
    ],
  },
  "pipeline-graph": {
    t: "Lakeflow Spark Declarative Pipelines: grafo y calidad de datos",
    side: "Jobs & Pipelines",
    crumbs: ["Jobs & Pipelines", "orders_pipeline"],
    body: () => (
      <div>
        <div className="mk-row">
          <b className="mk-h">orders_pipeline</b>
          <span className="mk-tag">Triggered</span>
          <span className="mk-tag">Serverless</span>
          <span className="mk-grow" />
          <Btn>Dry run</Btn>
          <Btn main>
            Run pipeline <P n={1} />
          </Btn>
        </div>
        <div className="mk-graph">
          <Node name="bronze_orders" sub="Streaming table · 12,400 rows" />
          <Arr />
          <Node name="silver_orders" sub="Streaming table · 12,310 rows" s="run">
            <P n={2} />
          </Node>
          <Arr />
          <Node name="gold_daily" sub="Materialized view · 31 rows" />
        </div>
        <Table
          cols={[
            "Expectation",
            "Action",
            <>
              Failed records <P n={3} />
            </>,
          ]}
          rows={[
            ["valid_id", "drop", "90"],
            ["positive_amount", "warn", "4"],
            ["has_date", "fail", "0"],
          ]}
          hl={[0]}
        />
      </div>
    ),
    notes: [
      "Run pipeline hace una actualización. La opción de full refresh reprocesa todo desde cero y vacía las streaming tables.",
      "El grafo se deduce del código: cada tabla que lee a otra crea una flecha. Las streaming tables procesan solo lo nuevo y las materialized views recalculan su resultado.",
      "Las expectativas muestran cuántos registros fallaron: con drop se descartan, con warn se cuentan pero se escriben, y con fail se para la actualización.",
    ],
  },
  "query-profile": {
    t: "Query Profile de una consulta SQL",
    side: "Query History",
    crumbs: ["Query History", "Query profile"],
    body: () => (
      <div className="mk-split mk-split--r">
        <div className="mk-col mk-col--tree">
          <Node name="Result" sub="1 row" />
          <Node name="Aggregate" sub="4% time" />
          <Node name="Shuffle" sub="38% time · 2.1 GB" s="bad">
            <P n={1} />
          </Node>
          <div className="mk-row">
            <Node name="Scan orders" sub="Files pruned: 0 of 4,800" s="bad">
              <P n={2} />
            </Node>
            <Node name="Scan customers" sub="Files pruned: 120 of 130" />
          </div>
        </div>
        <div className="mk-panel">
          <h5>Details</h5>
          <Field l="Total wall-clock duration">2 min 14 s</Field>
          <Field l="Rows read">1.2 B</Field>
          <Field l="Bytes read">310 GB</Field>
          <Field l="Files pruned">0</Field>
          <Field l="Bytes spilled to disk">
            18 GB <P n={3} />
          </Field>
          <Field l="Photon">99% of task time</Field>
        </div>
      </div>
    ),
    notes: [
      "El árbol se lee de abajo arriba. El operador con más tiempo o más datos es el primero que hay que mirar: aquí un shuffle enorme.",
      "Files pruned 0 de 4.800 significa que el filtro no saltó ningún fichero: falta clustering (Liquid Clustering) sobre la columna del filtro.",
      "Spill a disco indica que la memoria no basta para el shuffle o el join. Se ataca reduciendo datos antes (filtros, pruning) o con más memoria.",
    ],
  },
  "spark-stages": {
    t: "Spark UI: detalle de un stage con skew y spill",
    side: "Compute",
    crumbs: ["Compute", "Spark UI", "Stages", "Stage 14"],
    body: () => (
      <div>
        <Tabs items={["Jobs", "Stages", "Storage", "Environment", "Executors", "SQL / DataFrame"]} on="Stages" />
        <p className="mk-cap">Summary Metrics for 200 Completed Tasks</p>
        <Table
          cols={["Metric", "Min", "25th percentile", "Median", "75th percentile", "Max"]}
          rows={[
            [
              <>
                Duration <P n={1} />
              </>,
              "0.4 s",
              "1 s",
              "1 s",
              "2 s",
              "9.1 min",
            ],
            ["Shuffle Read Size", "8 MB", "10 MB", "11 MB", "12 MB", "6.3 GB"],
            [
              <>
                Spill (Disk) <P n={2} />
              </>,
              "0 B",
              "0 B",
              "0 B",
              "0 B",
              "4.2 GB",
            ],
          ]}
          hl={[0, 1, 2]}
        />
        <p className="mk-cap">
          199 tasks finish in seconds, 1 task runs for 9 minutes <P n={3} />
        </p>
      </div>
    ),
    notes: [
      "Skew: la mediana es de 1 s pero el máximo es de 9 minutos. Una sola partición tiene muchos más datos que las demás.",
      "Esa misma tarea derrama a disco: su partición no cabe en memoria.",
      "Arreglos típicos: AQE con skew join activado (por defecto en Databricks), salting de la clave, o filtrar o tratar aparte la clave caliente.",
    ],
  },
  "git-folder": {
    t: "Git folder: rama, cambios y Commit & Push",
    side: "Workspace",
    crumbs: ["Workspace", "Users", "you", "etl-project"],
    body: () => (
      <div className="mk-dialog mk-dialog--wide">
        <div className="mk-row">
          <span className="mk-tag">
            ⎇ feature/new-silver <P n={1} />
          </span>
          <span className="mk-grow" />
          <Btn>
            Pull <P n={2} />
          </Btn>
          <Btn>Branch</Btn>
        </div>
        <div className="mk-split">
          <div className="mk-tree">
            <div>Changes (2)</div>
            <div className="d1 is-on">M src/silver.py</div>
            <div className="d1">A tests/test_silver.py</div>
          </div>
          <div>
            <pre className="mk-diff">
              <span className="is-del">- df = df.filter("amount &gt; 0")</span>
              {"\n"}
              <span className="is-add">+ df = clean_orders(df)</span>
            </pre>
            <Field l="Commit message">Move cleaning to a tested function</Field>
            <div className="mk-row">
              <span className="mk-grow" />
              <Btn main>
                Commit & Push <P n={3} />
              </Btn>
            </div>
          </div>
        </div>
      </div>
    ),
    notes: [
      "Cada Git folder es un clon del repositorio en el workspace. Trabaja en una rama de feature, nunca directamente en main.",
      "Pull trae los cambios del remoto. Los conflictos se resuelven en el propio diálogo o en tu IDE.",
      "Commit & Push sube los cambios. Después, la pull request y el CI/CD (por ejemplo `databricks bundle deploy -t prod`) se hacen fuera, en tu proveedor Git.",
    ],
  },
  bundle: {
    t: "Declarative Automation Bundles: proyecto y despliegue",
    side: "Workspace",
    crumbs: ["Terminal", "etl-project"],
    body: () => (
      <div className="mk-split">
        <div className="mk-tree">
          <div>▾ etl-project</div>
          <div className="d1 is-on">
            databricks.yml <P n={1} />
          </div>
          <div className="d1">▾ resources</div>
          <div className="d2">nightly.job.yml</div>
          <div className="d2">orders.pipeline.yml</div>
          <div className="d1">▾ src</div>
          <div className="d2">silver.py</div>
          <div className="d1">▾ tests</div>
          <div className="d2">test_silver.py</div>
        </div>
        <div>
          <pre className="mk-code">{`bundle:
  name: etl-project
include:
  - resources/*.yml
targets:
  dev:
    mode: development
    default: true
  prod:
    mode: production
    workspace:
      host: https://<workspace-url>`}</pre>
          <pre className="mk-term">
            {"$ databricks bundle validate -t dev\nValidation OK!\n$ databricks bundle deploy -t dev "}
            <P n={2} />
            {"\nUploading bundle files...\nDeploying resources...\nDeployment complete!\n$ databricks bundle run -t dev nightly "}
            <P n={3} />
          </pre>
        </div>
      </div>
    ),
    notes: [
      "`databricks.yml` es la raíz del bundle: nombre, `include` de los YAML de recursos y los targets (dev, prod). Cada job o pipeline vive en su fichero dentro de `resources/`.",
      "`deploy -t dev` sube el código y crea o actualiza los recursos. En `mode: development` los nombres llevan el prefijo `[dev tu_usuario]` y los schedules quedan en pausa.",
      "`bundle run` lanza un job o pipeline ya desplegado por su clave de recurso.",
    ],
  },
  sharing: {
    t: "Delta Sharing: un share con sus assets y recipients",
    side: "Catalog",
    crumbs: ["Catalog", "Delta Sharing", "Shared by me", "partner_sales"],
    body: () => (
      <div>
        <Tabs items={["Shared by me", "Shared with me"]} on="Shared by me" />
        <h4 className="mk-h">
          ⇄ partner_sales <P n={1} />
        </h4>
        <Tabs items={["Assets", "Recipients", "Details"]} on="Assets" />
        <Table
          cols={["Asset", "Type", "History"]}
          rows={[
            ["workspace.gold.daily_sales", "Table", "Shared"],
            ["workspace.gold.v_sales_eu", "View", "-"],
          ]}
        />
        <Table
          cols={[
            "Recipient",
            <>
              Authentication <P n={2} />
            </>,
            "Status",
          ]}
          rows={[
            ["acme_databricks", "Databricks (sharing identifier)", "Active"],
            [
              <>
                partner_pandas <P n={3} />
              </>,
              "Token (open sharing)",
              "Active",
            ],
          ]}
        />
      </div>
    ),
    notes: [
      "Un share agrupa tablas, vistas, volúmenes o modelos de solo lectura. Los datos no se copian: el destinatario lee la versión en vivo.",
      "Databricks-to-Databricks usa el sharing identifier del metastore del destinatario, sin tokens que gestionar.",
      "Open sharing da al destinatario un fichero de credenciales (token) para leer desde pandas, Spark u otras herramientas fuera de Databricks.",
    ],
  },
  billing: {
    t: "SQL Editor: consultando system tables",
    side: "SQL Editor",
    crumbs: ["SQL Editor", "cost by product"],
    body: () => (
      <div>
        <div className="mk-row">
          <span className="mk-tag">
            ● Serverless Starter Warehouse <P n={1} />
          </span>
          <span className="mk-grow" />
          <Btn main>Run</Btn>
        </div>
        <pre className="mk-code">{`SELECT billing_origin_product, sku_name,
       SUM(usage_quantity) AS dbus
FROM system.billing.usage
WHERE usage_date >= current_date() - 30
GROUP BY ALL
ORDER BY dbus DESC`}</pre>
        <Table
          cols={[
            "billing_origin_product",
            "sku_name",
            <>
              dbus <P n={2} />
            </>,
          ]}
          rows={[
            ["JOBS", "PREMIUM_JOBS_SERVERLESS_COMPUTE", "412.6"],
            ["SQL", "PREMIUM_SERVERLESS_SQL_COMPUTE", "198.0"],
            ["DLT", "PREMIUM_JOBS_SERVERLESS_COMPUTE", "77.3"],
          ]}
        />
        <p className="mk-cap">
          Other schemas: system.access · system.lakeflow · system.compute · system.query <P n={3} />
        </p>
      </div>
    ),
    notes: [
      "Las consultas del SQL Editor corren en un SQL warehouse. En Free Edition solo hay uno y es serverless.",
      "`system.billing.usage` guarda el consumo en DBUs por día, producto y SKU. Para el coste, únelo con `system.billing.list_prices`.",
      "Otras system tables útiles: auditoría (`system.access.audit`), jobs y sus ejecuciones (`system.lakeflow`), clústeres (`system.compute`) e historial de consultas (`system.query.history`).",
    ],
  },
  "job-compute": {
    t: "Lakeflow Jobs: reintentos, auto-optimization y Performance optimized",
    side: "Jobs & Pipelines",
    crumbs: ["Jobs & Pipelines", "load_payments", "Tasks"],
    body: () => (
      <div className="mk-split mk-split--r">
        <div className="mk-col">
          <div className="mk-graph">
            <Node name="charge_cards" sub="Notebook · Serverless" s="run" />
          </div>
          <div className="mk-dialog mk-dialog--wide">
            <h5>
              Retry Policy <P n={1} />
            </h5>
            <Field l="Retries">1</Field>
            <Field l="Wait between retries">1 min</Field>
            <label>
              <input type="checkbox" readOnly /> Retry on timeout
            </label>
            <label>
              <input type="checkbox" readOnly /> Enable serverless auto-optimization (may include additional retries) <P n={2} />
            </label>
            <div className="mk-row">
              <span className="mk-grow" />
              <Btn>Cancel</Btn>
              <Btn main>Confirm</Btn>
            </div>
          </div>
        </div>
        <div className="mk-panel">
          <h5>Job details</h5>
          <Field l="Job ID">90321</Field>
          <Field l="Run as">sp-payments</Field>
          <label className="mk-switch">
            <span className="mk-toggle" /> Performance optimized <P n={3} />
          </label>
          <h5>Metric thresholds</h5>
          <Field l="Run duration · Timeout">30 min</Field>
          <h5>Schedules & Triggers</h5>
          <Field l="Trigger">Scheduled · hourly</Field>
        </div>
      </div>
    ),
    notes: [
      "Los reintentos se ponen por tarea con el botón de Retries, que abre el diálogo Retry Policy: número de reintentos y espera entre ellos.",
      "En tareas serverless la auto-optimization viene activada y puede añadir reintentos. Para un job no idempotente (un cobro, un envío de emails) se desmarca para que no se repita.",
      "Performance optimized está activado por defecto (arranque rápido). Apagado pasa al modo estándar: más barato pero con un arranque típico de 4 a 6 minutos.",
    ],
  },
  "notebook-env": {
    t: "Notebook serverless: panel Environment",
    side: "Workspace",
    crumbs: ["Workspace", "Users", "you", "explore_orders"],
    body: () => (
      <div className="mk-split mk-split--r">
        <div className="mk-col">
          <div className="mk-row">
            <span className="mk-tag">● Serverless</span>
            <span className="mk-grow" />
            <Btn main>Run all</Btn>
          </div>
          <pre className="mk-code">{`%pip install great-expectations==1.3.0
import pandas as pd
df = spark.table("workspace.default.orders")`}</pre>
          <pre className="mk-code">{`ERROR: Could not find a version that satisfies
the requirement great-expectations==1.3.0`}</pre>
        </div>
        <div className="mk-panel">
          <h5>Environment</h5>
          <Field l="Environment version">
            4 <P n={1} />
          </Field>
          <Field l="Memory">
            Standard · High <P n={2} />
          </Field>
          <h5>Dependencies</h5>
          <Field l="1">pandas==2.2.3</Field>
          <Field l="2">/Volumes/workspace/default/libs/utils-0.2.0-py3-none-any.whl</Field>
          <span className="mk-cap">+ Add dependency</span>
          <div className="mk-row">
            <Btn>
              Reset to defaults <P n={3} />
            </Btn>
            <Btn main>Apply</Btn>
          </div>
        </div>
      </div>
    ),
    notes: [
      "La versión del entorno fija la versión de Python y las librerías base. Un job usa la versión que declare en su entorno, no la del notebook.",
      "Memory High (en Preview) sube la memoria del REPL de 16 GB a 32 GB y cuesta más DBUs. Solo afecta a notebooks.",
      "Las dependencias se listan como en un requirements: paquetes PyPI con versión fijada o wheels de un volumen. Si el entorno se rompe (por ejemplo por instalar PySpark), Reset to defaults lo devuelve a su estado limpio.",
    ],
  },
  "sql-alert": {
    t: "Alerta SQL: consulta, condición, programación y notificaciones",
    side: "Alerts",
    crumbs: ["Alerts", "late_orders_ratio"],
    body: () => (
      <div className="mk-split mk-split--r">
        <div className="mk-col">
          <pre className="mk-code">{`SELECT ROUND(100 * AVG(CASE WHEN delivered_at
  > promised_at THEN 1 ELSE 0 END), 1) AS late_pct
FROM workspace.gold.orders
WHERE order_date = current_date() - 1`}</pre>
          <div className="mk-panel">
            <h5>
              Condition <P n={1} />
            </h5>
            <div className="mk-row">
              <Field l="Value to check">First value</Field>
              <Field l="Column">late_pct</Field>
              <Field l="Operator">{">"}</Field>
              <Field l="Threshold">5</Field>
            </div>
            <div className="mk-row">
              <Btn>Test condition</Btn>
              <span className="mk-tag">Result: TRIGGERED</span>
            </div>
          </div>
        </div>
        <div className="mk-panel">
          <h5>
            Schedule <P n={2} />
          </h5>
          <Field l="Every">1 day · at 07:00</Field>
          <h5>
            Notifications <P n={3} />
          </h5>
          <Field l="Send to">ops-team (Slack destination)</Field>
          <h5>Advanced settings</h5>
          <label>
            <input type="checkbox" checked readOnly /> Notify on OK
          </label>
          <Field l="Empty result state">OK</Field>
          <Field l="Template subject">{"{{ALERT_NAME}} is {{ALERT_STATUS}}"}</Field>
        </div>
      </div>
    ),
    notes: [
      "La consulta debe devolver ya el indicador. La condición compara una columna (el primer valor o una agregación) con un umbral. Estados: OK, TRIGGERED y ERROR.",
      "Cada alerta tiene su propia programación, independiente de cualquier dashboard. Escalónalas: hay un límite de ejecuciones activas a la vez por workspace.",
      "Los avisos van a usuarios o a destinos de notificación (email, Slack, webhook...). Con plantillas personalizas asunto y cuerpo usando variables como el nombre y el estado.",
    ],
  },
  classification: {
    t: "Data Classification: columnas con PII detectadas",
    side: "Catalog",
    crumbs: ["Catalog", "workspace", "Data Classification"],
    body: () => (
      <div>
        <div className="mk-row">
          <b className="mk-h">Data Classification</b>
          <span className="mk-tag">Enabled · All selected and future schemas</span>
          <P n={1} />
          <span className="mk-grow" />
          <Btn>Trigger full scan</Btn>
        </div>
        <Table
          cols={[
            "Tag",
            "Detected columns",
            <>
              Auto-tagging <P n={2} />
            </>,
            "Unmasked user access (last 7d)",
          ]}
          rows={[
            ["class.email_address", "14", "Active", "9 users"],
            ["class.phone_number", "6", "Active", "3 users"],
            ["class.credit_card", "1", "Active", "2 users"],
          ]}
          hl={[0]}
        />
        <div className="mk-dialog mk-dialog--wide">
          <h5>Review · class.email_address</h5>
          <Tabs items={["Detected Columns", "User Access"]} on="User Access" />
          <div className="mk-row">
            <span className="mk-cap">9 users read unmasked values</span>
            <span className="mk-grow" />
            <Btn main>
              New policy <P n={3} />
            </Btn>
          </div>
        </div>
      </div>
    ),
    notes: [
      "Se activa por catálogo (pestaña Details del catálogo). Hace falta ser propietario o tener MANAGE. El escaneo es incremental y usa cómputo serverless.",
      "Las columnas detectadas reciben governed tags del sistema `class.*`. Los falsos positivos se excluyen para que no se vuelvan a etiquetar.",
      "New policy abre una política ABAC ya rellenada que enmascara las columnas con esa tag: así lo detectado queda protegido en tablas actuales y futuras.",
    ],
  },
  "job-perms": {
    t: "Permisos de un job (workspace ACLs)",
    side: "Jobs & Pipelines",
    crumbs: ["Jobs & Pipelines", "nightly_orders", "Permissions"],
    body: () => (
      <div className="mk-dialog mk-dialog--wide">
        <h5>Permissions settings for nightly_orders</h5>
        <Table
          cols={["Principal", "Permission"]}
          rows={[
            [
              "ana@company.com",
              <>
                Is Owner <P n={1} />
              </>,
            ],
            ["data_eng", "Can Manage"],
            [
              "support_oncall",
              <>
                Can Manage Run <P n={2} />
              </>,
            ],
            ["analistas", "Can View"],
          ]}
          hl={[2]}
        />
        <Field l="Run as">
          sp-nightly (service principal) <P n={3} />
        </Field>
        <div className="mk-row">
          <span className="mk-grow" />
          <Btn>Cancel</Btn>
          <Btn main>Save</Btn>
        </div>
      </div>
    ),
    notes: [
      "Estos permisos son del workspace, aparte de los de Unity Catalog. Un job tiene un único propietario.",
      "Can Manage Run permite lanzar, cancelar y ver ejecuciones sin editar el job: es lo mínimo para quien opera o está de guardia.",
      "El job se ejecuta con la identidad de Run as. Lo recomendable es un service principal con acceso solo a los datos que necesita.",
    ],
  },
};

/** Which screens each topic shows, by topic title. */
export const MOCKS_OF: Record<string, string[]> = {
  "Herencia de permisos en Unity Catalog": ["catalog-perms"],
  "Tags y comentarios para la descubribilidad": ["lineage"],
  "Lakeflow Jobs: If/else, For each, task values y cómputo": ["job-graph"],
  "Job Repair y parameter overrides": ["job-repair"],
  "Lakeflow Pipelines: Streaming Tables vs. Materialized Views": ["pipeline-graph"],
  "Expectativas de calidad (warn, drop, fail, cuarentena)": ["pipeline-graph"],
  "Query Profile y diagnóstico de rendimiento": ["query-profile"],
  "Diagnóstico: Spark UI, logs, system tables y Query Profile": ["spark-stages", "query-profile"],
  "CI/CD con bundles y Databricks Git folders": ["git-folder", "bundle"],
  "Declarative Automation Bundles (databricks.yml)": ["bundle"],
  "OpenSharing, Clean Rooms y Lakehouse Federation": ["sharing"],
  "System tables": ["billing"],
  "Alertas y monitorización programática": ["sql-alert"],
  "Dependencias: PyPI, wheels y serverless": ["notebook-env"],
  "Lakeflow Jobs: crear y automatizar (UI, API, CLI) y elegir el cómputo": ["job-compute", "notebook-env"],
  "Structured Streaming vs. Spark Declarative Pipelines": ["pipeline-graph"],
  "Detección de PII y pipelines conformes (batch y streaming)": ["classification"],
  "Mínimo privilegio y ACLs": ["catalog-perms", "job-perms"],
};

/** Every string of the screens that gets translated: titles and notes. */
export const MOCK_STRINGS = Object.values(MOCKS).flatMap((m) => [m.t, ...m.notes]);

const W = 760;

/** The screen, drawn at a fixed width and zoomed down to fit its box. */
export function MockScreen({ name }: { name: string }) {
  const m = MOCKS[name];
  const box = useRef<HTMLDivElement>(null);
  const [z, setZ] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setZ(Math.min(1, el.clientWidth / W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!m) return null;
  return (
    <div className="mk-box" ref={box}>
      <div className="mk" style={{ width: W, zoom: z }} aria-label={m.t}>
        <div className="mk-top">
          <span className="mk-logo" aria-hidden="true" />
          <span className="mk-search">Search data, notebooks, recents, and more...</span>
          <span className="mk-grow" />
          <span className="mk-avatar">V</span>
        </div>
        <div className="mk-body">
          <nav className="mk-nav">
            <span className="mk-new">＋ New</span>
            {NAV.map(([g, items]) => (
              <div key={g}>
                {g && <small>{g}</small>}
                {items.map((it) => (
                  <span key={it} className={it === m.side ? "is-on" : ""}>
                    {it}
                  </span>
                ))}
              </div>
            ))}
          </nav>
          <main className="mk-main">
            <div className="mk-crumbs">{m.crumbs.join("  ›  ")}</div>
            {m.body()}
          </main>
        </div>
      </div>
    </div>
  );
}
