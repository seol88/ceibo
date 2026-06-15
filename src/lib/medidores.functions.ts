import { createServerFn } from "@tanstack/solid-start";
import { and, asc, desc, eq, ilike, isNull, or } from "drizzle-orm";

import { db } from "../db";
import { barrios, lotes, lotesMedidores, medidores } from "../db/schema";
import {
  parseAsociarMedidorLoteInput,
  parseCreateMedidorInput,
  parseDesasociarMedidorLoteInput,
  parseGetLoteMedidoresInput,
  parseGetMedidorInput,
  parseSearchMedidoresInput,
  parseUpdateMedidorInput,
} from "./medidores.schemas";

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes("unique") ||
      error.message.includes("duplicate key") ||
      error.message.includes("uq_") ||
      (error as { code?: string }).code === "23505")
  );
}

function formatDateForInput(value: string | Date | null | undefined) {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

const medidorListSelect = {
  idMedidor: medidores.idMedidor,
  numeroSerie: medidores.numeroSerie,
  marca: medidores.marca,
  modelo: medidores.modelo,
  estado: medidores.estado,
};

const asociacionSelect = {
  idLoteMedidor: lotesMedidores.idLoteMedidor,
  loteId: lotesMedidores.loteId,
  medidorId: lotesMedidores.medidorId,
  fechaDesde: lotesMedidores.fechaDesde,
  fechaHasta: lotesMedidores.fechaHasta,
  observaciones: lotesMedidores.observaciones,
  loteCodigo: lotes.codigo,
  loteManzana: lotes.manzana,
  loteNumero: lotes.lote,
  barrioNombre: barrios.nombre,
  medidorNumeroSerie: medidores.numeroSerie,
  medidorMarca: medidores.marca,
  medidorModelo: medidores.modelo,
  medidorEstado: medidores.estado,
};

async function fetchAsociacionesByMedidor(medidorId: number) {
  return db
    .select(asociacionSelect)
    .from(lotesMedidores)
    .innerJoin(lotes, eq(lotesMedidores.loteId, lotes.idLote))
    .leftJoin(barrios, eq(lotes.barrioId, barrios.idBarrio))
    .innerJoin(medidores, eq(lotesMedidores.medidorId, medidores.idMedidor))
    .where(eq(lotesMedidores.medidorId, medidorId))
    .orderBy(desc(lotesMedidores.fechaDesde), desc(lotesMedidores.idLoteMedidor));
}

async function fetchAsociacionesByLote(loteId: number) {
  return db
    .select(asociacionSelect)
    .from(lotesMedidores)
    .innerJoin(lotes, eq(lotesMedidores.loteId, lotes.idLote))
    .leftJoin(barrios, eq(lotes.barrioId, barrios.idBarrio))
    .innerJoin(medidores, eq(lotesMedidores.medidorId, medidores.idMedidor))
    .where(eq(lotesMedidores.loteId, loteId))
    .orderBy(desc(lotesMedidores.fechaDesde), desc(lotesMedidores.idLoteMedidor));
}

export const getMedidoresList = createServerFn({ method: "GET" }).handler(async () => {
  return db.select(medidorListSelect).from(medidores).orderBy(asc(medidores.numeroSerie));
});

export const searchMedidores = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseSearchMedidoresInput(data))
  .handler(async ({ data }) => {
    const term = `%${data.q}%`;

    return db
      .select(medidorListSelect)
      .from(medidores)
      .where(
        or(
          ilike(medidores.numeroSerie, term),
          ilike(medidores.marca, term),
          ilike(medidores.modelo, term),
        ),
      )
      .orderBy(asc(medidores.numeroSerie))
      .limit(data.limit ?? 50);
  });

export const getMedidor = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetMedidorInput(data))
  .handler(async ({ data }) => {
    const [medidor] = await db
      .select({
        idMedidor: medidores.idMedidor,
        numeroSerie: medidores.numeroSerie,
        marca: medidores.marca,
        modelo: medidores.modelo,
        fechaInstalacion: medidores.fechaInstalacion,
        fechaRetiro: medidores.fechaRetiro,
        estado: medidores.estado,
        observaciones: medidores.observaciones,
        creadoEn: medidores.creadoEn,
      })
      .from(medidores)
      .where(eq(medidores.idMedidor, data.idMedidor))
      .limit(1);

    if (!medidor) {
      throw new Error("Medidor no encontrado");
    }

    const asociaciones = await fetchAsociacionesByMedidor(data.idMedidor);

    return {
      ...medidor,
      fechaInstalacion: formatDateForInput(medidor.fechaInstalacion),
      fechaRetiro: formatDateForInput(medidor.fechaRetiro),
      asociaciones: asociaciones.map((row) => ({
        ...row,
        fechaDesde: formatDateForInput(row.fechaDesde),
        fechaHasta: formatDateForInput(row.fechaHasta),
        vigente: row.fechaHasta === null,
      })),
    };
  });

export const getLoteMedidores = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetLoteMedidoresInput(data))
  .handler(async ({ data }) => {
    const [lote] = await db
      .select({ idLote: lotes.idLote, codigo: lotes.codigo })
      .from(lotes)
      .where(eq(lotes.idLote, data.idLote))
      .limit(1);

    if (!lote) {
      throw new Error("Lote no encontrado");
    }

    const asociaciones = await fetchAsociacionesByLote(data.idLote);

    return {
      lote,
      asociaciones: asociaciones.map((row) => ({
        ...row,
        fechaDesde: formatDateForInput(row.fechaDesde),
        fechaHasta: formatDateForInput(row.fechaHasta),
        vigente: row.fechaHasta === null,
      })),
    };
  });

export const createMedidor = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseCreateMedidorInput(data))
  .handler(async ({ data }) => {
    try {
      const [inserted] = await db
        .insert(medidores)
        .values({
          numeroSerie: data.numeroSerie,
          marca: data.marca || null,
          modelo: data.modelo || null,
          estado: "EN_STOCK",
          observaciones: data.observaciones || null,
        })
        .returning({ idMedidor: medidores.idMedidor });

      return inserted;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un medidor con ese número de serie");
      }
      throw new Error("No se pudo crear el medidor");
    }
  });

export const updateMedidor = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUpdateMedidorInput(data))
  .handler(async ({ data }) => {
    try {
      const [updated] = await db
        .update(medidores)
        .set({
          numeroSerie: data.numeroSerie,
          marca: data.marca || null,
          modelo: data.modelo || null,
          estado: data.estado,
          observaciones: data.observaciones || null,
        })
        .where(eq(medidores.idMedidor, data.idMedidor))
        .returning({ idMedidor: medidores.idMedidor });

      if (!updated) {
        throw new Error("Medidor no encontrado");
      }

      return { success: true };
    } catch (error) {
      if (error instanceof Error && error.message === "Medidor no encontrado") {
        throw error;
      }
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un medidor con ese número de serie");
      }
      throw new Error("No se pudo actualizar el medidor");
    }
  });

export const asociarMedidorLote = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseAsociarMedidorLoteInput(data))
  .handler(async ({ data }) => {
    const [medidor] = await db
      .select({ idMedidor: medidores.idMedidor })
      .from(medidores)
      .where(eq(medidores.idMedidor, data.medidorId))
      .limit(1);

    if (!medidor) {
      throw new Error("Medidor no encontrado");
    }

    const [lote] = await db
      .select({ idLote: lotes.idLote })
      .from(lotes)
      .where(eq(lotes.idLote, data.loteId))
      .limit(1);

    if (!lote) {
      throw new Error("Lote no encontrado");
    }

    const [activa] = await db
      .select({ idLoteMedidor: lotesMedidores.idLoteMedidor })
      .from(lotesMedidores)
      .where(
        and(
          eq(lotesMedidores.medidorId, data.medidorId),
          eq(lotesMedidores.loteId, data.loteId),
          isNull(lotesMedidores.fechaHasta),
        ),
      )
      .limit(1);

    if (activa) {
      throw new Error("Ya existe una asociación vigente entre este medidor y el lote");
    }

    const [inserted] = await db
      .insert(lotesMedidores)
      .values({
        medidorId: data.medidorId,
        loteId: data.loteId,
        fechaDesde: data.fechaDesde,
        observaciones: data.observaciones || null,
      })
      .returning({ idLoteMedidor: lotesMedidores.idLoteMedidor });

    await db
      .update(medidores)
      .set({
        estado: "INSTALADO",
        fechaInstalacion: data.fechaDesde,
        fechaRetiro: null,
      })
      .where(eq(medidores.idMedidor, data.medidorId));

    return inserted;
  });

export const desasociarMedidorLote = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseDesasociarMedidorLoteInput(data))
  .handler(async ({ data }) => {
    const fechaHasta = data.fechaHasta ?? todayIsoDate();

    const [asociacion] = await db
      .select({
        idLoteMedidor: lotesMedidores.idLoteMedidor,
        medidorId: lotesMedidores.medidorId,
        loteId: lotesMedidores.loteId,
        fechaHasta: lotesMedidores.fechaHasta,
      })
      .from(lotesMedidores)
      .where(eq(lotesMedidores.idLoteMedidor, data.idLoteMedidor))
      .limit(1);

    if (!asociacion) {
      throw new Error("Asociación no encontrada");
    }

    if (asociacion.fechaHasta !== null) {
      throw new Error("La asociación ya está cerrada");
    }

    await db
      .update(lotesMedidores)
      .set({ fechaHasta })
      .where(eq(lotesMedidores.idLoteMedidor, data.idLoteMedidor));

    if (data.retirarMedidor) {
      await db
        .update(medidores)
        .set({
          estado: "RETIRADO",
          fechaRetiro: fechaHasta,
        })
        .where(eq(medidores.idMedidor, asociacion.medidorId));
    } else {
      const [otraActiva] = await db
        .select({ idLoteMedidor: lotesMedidores.idLoteMedidor })
        .from(lotesMedidores)
        .where(
          and(
            eq(lotesMedidores.medidorId, asociacion.medidorId),
            isNull(lotesMedidores.fechaHasta),
          ),
        )
        .limit(1);

      if (!otraActiva) {
        await db
          .update(medidores)
          .set({ estado: "EN_STOCK" })
          .where(eq(medidores.idMedidor, asociacion.medidorId));
      }
    }

    return {
      success: true,
      medidorId: asociacion.medidorId,
      loteId: asociacion.loteId,
    };
  });
