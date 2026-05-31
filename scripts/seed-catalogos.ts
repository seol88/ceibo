import { parseArgs } from "node:util";

import dotenv from "dotenv";
import { and, eq } from "drizzle-orm";

import {
  ARGENTINA,
  CONDICIONES_IVA,
  ENTRE_RIOS,
  LOCALIDADES_ENTRE_RIOS,
  TIPOS_CONTACTO,
  TIPOS_DOCUMENTO,
} from "./data/catalogos-ar-er.ts";

dotenv.config({ path: ".env.local" });

const { values } = parseArgs({
  options: {
    help: { type: "boolean", default: false, short: "h" },
  },
  allowPositionals: false,
});

if (values.help) {
  console.log(`Usage: bun run db:seed-catalogos

Carga catálogos base (idempotente): Argentina, Entre Ríos, localidades ER,
tipos de documento, condiciones IVA y tipos de contacto.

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
const {
  condicionesIva,
  localidades,
  paises,
  provincias,
  tiposContacto,
  tiposDocumento,
} = await import("../src/db/schema.ts");

async function ensurePais() {
  await db
    .insert(paises)
    .values({
      nombre: ARGENTINA.nombre,
      codigoIso: ARGENTINA.codigoIso,
      codigoAfip: ARGENTINA.codigoAfip,
    })
    .onConflictDoNothing({ target: paises.nombre });

  const [row] = await db
    .select({ id: paises.idPais })
    .from(paises)
    .where(eq(paises.nombre, ARGENTINA.nombre))
    .limit(1);

  if (!row) {
    throw new Error(`No se pudo obtener el país "${ARGENTINA.nombre}".`);
  }

  return row.id;
}

async function ensureProvincia(paisId: number) {
  await db
    .insert(provincias)
    .values({
      nombre: ENTRE_RIOS.nombre,
      paisId,
      codigoAfip: ENTRE_RIOS.codigoAfip,
    })
    .onConflictDoNothing({ target: [provincias.nombre, provincias.paisId] });

  const [row] = await db
    .select({ id: provincias.idProvincia })
    .from(provincias)
    .where(
      and(eq(provincias.nombre, ENTRE_RIOS.nombre), eq(provincias.paisId, paisId)),
    )
    .limit(1);

  if (!row) {
    throw new Error(`No se pudo obtener la provincia "${ENTRE_RIOS.nombre}".`);
  }

  return row.id;
}

async function seedLocalidades(provinciaId: number) {
  if (LOCALIDADES_ENTRE_RIOS.length === 0) return 0;

  await db
    .insert(localidades)
    .values(
      LOCALIDADES_ENTRE_RIOS.map((loc) => ({
        nombre: loc.nombre,
        provinciaId,
        codigoPostalPredeterminado: loc.codigoPostalPredeterminado,
      })),
    )
    .onConflictDoNothing({ target: [localidades.nombre, localidades.provinciaId] });

  const count = await db
    .select({ id: localidades.idLocalidad })
    .from(localidades)
    .where(eq(localidades.provinciaId, provinciaId));

  return count.length;
}

async function seedTiposDocumento() {
  await db
    .insert(tiposDocumento)
    .values(TIPOS_DOCUMENTO.map((descripcion) => ({ descripcion })))
    .onConflictDoNothing({ target: tiposDocumento.descripcion });

  const rows = await db.select({ id: tiposDocumento.idTipoDocumento }).from(tiposDocumento);
  return rows.length;
}

async function seedCondicionesIva() {
  await db
    .insert(condicionesIva)
    .values(
      CONDICIONES_IVA.map((condicion) => ({
        descripcion: condicion.descripcion,
        codigoAfip: condicion.codigoAfip,
      })),
    )
    .onConflictDoNothing({ target: condicionesIva.descripcion });

  const rows = await db.select({ id: condicionesIva.idCondicionIva }).from(condicionesIva);
  return rows.length;
}

async function seedTiposContacto() {
  await db
    .insert(tiposContacto)
    .values(TIPOS_CONTACTO.map((nombre) => ({ nombre })))
    .onConflictDoNothing({ target: tiposContacto.nombre });

  const rows = await db.select({ id: tiposContacto.idTipoContacto }).from(tiposContacto);
  return rows.length;
}

try {
  console.log("Cargando catálogos (Argentina / Entre Ríos)…\n");

  const paisId = await ensurePais();
  console.log(`  países:        ${ARGENTINA.nombre} (id ${paisId})`);

  const provinciaId = await ensureProvincia(paisId);
  console.log(`  provincias:    ${ENTRE_RIOS.nombre} (id ${provinciaId})`);

  const localidadesCount = await seedLocalidades(provinciaId);
  console.log(`  localidades:   ${localidadesCount} en ${ENTRE_RIOS.nombre}`);

  const tiposDocCount = await seedTiposDocumento();
  console.log(`  tipos doc.:    ${tiposDocCount} registros`);

  const condIvaCount = await seedCondicionesIva();
  console.log(`  cond. IVA:     ${condIvaCount} registros`);

  const tiposContactoCount = await seedTiposContacto();
  console.log(`  tipos contacto: ${tiposContactoCount} registros`);

  console.log("\nCatálogos cargados (ejecución idempotente: sin duplicar existentes).");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
}
