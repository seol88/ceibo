import { createServerFn } from "@tanstack/solid-start";
import { asc, eq, ilike, or } from "drizzle-orm";

import { db } from "../db";
import { barrios, calles, domicilios, localidades, lotes } from "../db/schema";
import {
  parseCreateLoteInput,
  parseGetLoteInput,
  parseSearchLotesInput,
  parseUpdateLoteInput,
} from "./lotes.schemas";

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes("unique") ||
      error.message.includes("duplicate key") ||
      error.message.includes("uq_") ||
      (error as { code?: string }).code === "23505")
  );
}

async function assertDomicilioExists(domicilioId: number | null) {
  if (!domicilioId) {
    return;
  }

  const [domicilio] = await db
    .select({ idDomicilio: domicilios.idDomicilio })
    .from(domicilios)
    .where(eq(domicilios.idDomicilio, domicilioId))
    .limit(1);

  if (!domicilio) {
    throw new Error("El domicilio indicado no existe");
  }
}

const loteListSelect = {
  idLote: lotes.idLote,
  codigo: lotes.codigo,
  manzana: lotes.manzana,
  lote: lotes.lote,
  estado: lotes.estado,
  barrioNombre: barrios.nombre,
};

export const getLotesList = createServerFn({ method: "GET" }).handler(async () => {
  return db
    .select(loteListSelect)
    .from(lotes)
    .leftJoin(barrios, eq(lotes.barrioId, barrios.idBarrio))
    .orderBy(asc(lotes.codigo));
});

export const searchLotes = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseSearchLotesInput(data))
  .handler(async ({ data }) => {
    const term = `%${data.q}%`;

    return db
      .select(loteListSelect)
      .from(lotes)
      .leftJoin(barrios, eq(lotes.barrioId, barrios.idBarrio))
      .where(or(ilike(lotes.codigo, term), ilike(lotes.manzana, term), ilike(lotes.lote, term)))
      .orderBy(asc(lotes.codigo))
      .limit(data.limit ?? 50);
  });

export const getLote = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetLoteInput(data))
  .handler(async ({ data }) => {
    const [lote] = await db
      .select({
        idLote: lotes.idLote,
        codigo: lotes.codigo,
        domicilioId: lotes.domicilioId,
        barrioId: lotes.barrioId,
        manzana: lotes.manzana,
        lote: lotes.lote,
        estado: lotes.estado,
        observaciones: lotes.observaciones,
        creadoEn: lotes.creadoEn,
        actualizadoEn: lotes.actualizadoEn,
        barrioNombre: barrios.nombre,
        domicilioCalle: domicilios.calleNombreAlternativo,
        domicilioCalleOficial: calles.nombreOficial,
        domicilioAltura: domicilios.altura,
        domicilioPiso: domicilios.piso,
        domicilioDepto: domicilios.depto,
        domicilioManzana: domicilios.manzana,
        domicilioLote: domicilios.lote,
        domicilioCodigoPostal: domicilios.codigoPostal,
        domicilioLocalidad: localidades.nombre,
      })
      .from(lotes)
      .leftJoin(barrios, eq(lotes.barrioId, barrios.idBarrio))
      .leftJoin(domicilios, eq(lotes.domicilioId, domicilios.idDomicilio))
      .leftJoin(calles, eq(domicilios.calleId, calles.idCalle))
      .leftJoin(localidades, eq(domicilios.localidadId, localidades.idLocalidad))
      .where(eq(lotes.idLote, data.idLote))
      .limit(1);

    if (!lote) {
      throw new Error("Lote no encontrado");
    }

    return lote;
  });

export const getLotesCatalogos = createServerFn({ method: "GET" }).handler(async () => {
  const barriosList = await db
    .select({
      idBarrio: barrios.idBarrio,
      nombre: barrios.nombre,
    })
    .from(barrios)
    .where(eq(barrios.baja, false))
    .orderBy(asc(barrios.nombre));

  return { barrios: barriosList };
});

export const createLote = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseCreateLoteInput(data))
  .handler(async ({ data }) => {
    await assertDomicilioExists(data.domicilioId ?? null);

    try {
      const [inserted] = await db
        .insert(lotes)
        .values({
          codigo: data.codigo,
          barrioId: data.barrioId,
          manzana: data.manzana || null,
          lote: data.lote || null,
          domicilioId: data.domicilioId,
          estado: data.estado ?? "ACTIVO",
          observaciones: data.observaciones || null,
        })
        .returning({ idLote: lotes.idLote });

      return inserted;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un lote con ese código");
      }
      throw new Error("No se pudo crear el lote");
    }
  });

export const updateLote = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUpdateLoteInput(data))
  .handler(async ({ data }) => {
    await assertDomicilioExists(data.domicilioId);

    try {
      const [updated] = await db
        .update(lotes)
        .set({
          codigo: data.codigo,
          barrioId: data.barrioId,
          manzana: data.manzana || null,
          lote: data.lote || null,
          domicilioId: data.domicilioId,
          estado: data.estado,
          observaciones: data.observaciones || null,
        })
        .where(eq(lotes.idLote, data.idLote))
        .returning({ idLote: lotes.idLote });

      if (!updated) {
        throw new Error("Lote no encontrado");
      }

      return { success: true };
    } catch (error) {
      if (error instanceof Error && error.message === "Lote no encontrado") {
        throw error;
      }
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un lote con ese código");
      }
      throw new Error("No se pudo actualizar el lote");
    }
  });
