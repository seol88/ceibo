import { parseArgs } from "node:util";

import dotenv from "dotenv";
import { and, eq } from "drizzle-orm";

import { CONCEPTOS_AGUA, TRIBUTO_AGUA } from "./data/tributo-agua.ts";

dotenv.config({ path: ".env.local" });

const { values } = parseArgs({
  options: {
    help: { type: "boolean", default: false, short: "h" },
  },
  allowPositionals: false,
});

if (values.help) {
  console.log(`Usage: bun run db:seed-agua

Carga el tributo Agua y sus conceptos de facturación (idempotente):
  - Cargo fijo mensual
  - Consumo de agua

Requiere POSTGRES_URL en .env.local y tablas migradas.

Options:
  -h, --help  Show this help message
`);
  process.exit(0);
}

if (!process.env.POSTGRES_URL) {
  console.error("Error: POSTGRES_URL is not set. Configure .env.local first.");
  process.exit(1);
}

const { db } = await import("../src/db/index.ts");
const { conceptos, tributos } = await import("../src/db/schema.ts");

async function ensureTributoAgua() {
  await db
    .insert(tributos)
    .values({
      nombre: TRIBUTO_AGUA.nombre,
      abreviatura: TRIBUTO_AGUA.abreviatura,
      activo: true,
    })
    .onConflictDoNothing({ target: tributos.nombre });

  const [row] = await db
    .select({ id: tributos.idTributo })
    .from(tributos)
    .where(eq(tributos.nombre, TRIBUTO_AGUA.nombre))
    .limit(1);

  if (!row) {
    throw new Error(`No se pudo obtener el tributo "${TRIBUTO_AGUA.nombre}".`);
  }

  return row.id;
}

async function seedConceptosAgua(tributoId: number) {
  for (const concepto of CONCEPTOS_AGUA) {
    const [existing] = await db
      .select({ id: conceptos.idConcepto })
      .from(conceptos)
      .where(and(eq(conceptos.tributoId, tributoId), eq(conceptos.nombre, concepto.nombre)))
      .limit(1);

    if (existing) continue;

    await db.insert(conceptos).values({
      tributoId,
      nombre: concepto.nombre,
      abreviatura: concepto.abreviatura,
      tipoConcepto: concepto.tipoConcepto,
      obligatorioEmision: concepto.obligatorioEmision,
    });
  }

  const rows = await db
    .select({ nombre: conceptos.nombre })
    .from(conceptos)
    .where(eq(conceptos.tributoId, tributoId));

  return rows;
}

try {
  console.log("Cargando tributo Agua y conceptos…\n");

  const tributoId = await ensureTributoAgua();
  console.log(`  tributo:    ${TRIBUTO_AGUA.nombre} (id ${tributoId})`);

  const conceptosRows = await seedConceptosAgua(tributoId);
  for (const c of conceptosRows) {
    console.log(`  concepto:   ${c.nombre}`);
  }

  console.log("\nTributo Agua cargado (ejecución idempotente: sin duplicar existentes).");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
}
