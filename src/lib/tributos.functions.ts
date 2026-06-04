import { createServerFn } from "@tanstack/solid-start";
import { asc, eq } from "drizzle-orm";

import { db } from "../db";
import { conceptos, tributos } from "../db/schema";
import {
  parseCreateConceptoInput,
  parseCreateTributoInput,
  parseGetTributoInput,
  parseUpdateConceptoInput,
  parseUpdateTributoInput,
} from "./tributos.schemas";

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes("unique") ||
      error.message.includes("duplicate key") ||
      error.message.includes("uq_") ||
      (error as { code?: string }).code === "23505")
  );
}

export const getTributosList = createServerFn({ method: "GET" }).handler(async () => {
  return db
    .select({
      idTributo: tributos.idTributo,
      nombre: tributos.nombre,
      abreviatura: tributos.abreviatura,
      activo: tributos.activo,
    })
    .from(tributos)
    .orderBy(asc(tributos.nombre));
});

export const getTributoWithConceptos = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetTributoInput(data))
  .handler(async ({ data }) => {
    const [tributo] = await db
      .select({
        idTributo: tributos.idTributo,
        nombre: tributos.nombre,
        abreviatura: tributos.abreviatura,
        activo: tributos.activo,
        pagoElectronicoLink: tributos.pagoElectronicoLink,
        pagoElectronicoBanelco: tributos.pagoElectronicoBanelco,
        creadoEn: tributos.creadoEn,
      })
      .from(tributos)
      .where(eq(tributos.idTributo, data.idTributo))
      .limit(1);

    if (!tributo) {
      throw new Error("Tributo no encontrado");
    }

    const conceptosList = await db
      .select({
        idConcepto: conceptos.idConcepto,
        tributoId: conceptos.tributoId,
        nombre: conceptos.nombre,
        abreviatura: conceptos.abreviatura,
        tipoConcepto: conceptos.tipoConcepto,
        obligatorioEmision: conceptos.obligatorioEmision,
        codigoLink: conceptos.codigoLink,
        cuentaContable: conceptos.cuentaContable,
        baja: conceptos.baja,
      })
      .from(conceptos)
      .where(eq(conceptos.tributoId, data.idTributo))
      .orderBy(asc(conceptos.nombre));

    return { tributo, conceptos: conceptosList };
  });

export const createTributo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseCreateTributoInput(data))
  .handler(async ({ data }) => {
    try {
      const [inserted] = await db
        .insert(tributos)
        .values({
          nombre: data.nombre,
          abreviatura: data.abreviatura,
          activo: data.activo ?? true,
          pagoElectronicoLink: data.pagoElectronicoLink ?? false,
          pagoElectronicoBanelco: data.pagoElectronicoBanelco ?? false,
        })
        .returning({ idTributo: tributos.idTributo });

      return inserted;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un tributo con ese nombre");
      }
      throw new Error("No se pudo crear el tributo");
    }
  });

export const updateTributo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUpdateTributoInput(data))
  .handler(async ({ data }) => {
    try {
      const [updated] = await db
        .update(tributos)
        .set({
          nombre: data.nombre,
          abreviatura: data.abreviatura,
          activo: data.activo,
          pagoElectronicoLink: data.pagoElectronicoLink,
          pagoElectronicoBanelco: data.pagoElectronicoBanelco,
        })
        .where(eq(tributos.idTributo, data.idTributo))
        .returning({ idTributo: tributos.idTributo });

      if (!updated) {
        throw new Error("Tributo no encontrado");
      }

      return { success: true };
    } catch (error) {
      if (error instanceof Error && error.message === "Tributo no encontrado") {
        throw error;
      }
      if (isUniqueViolation(error)) {
        throw new Error("Ya existe un tributo con ese nombre");
      }
      throw new Error("No se pudo actualizar el tributo");
    }
  });

export const createConcepto = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseCreateConceptoInput(data))
  .handler(async ({ data }) => {
    const [tributo] = await db
      .select({ idTributo: tributos.idTributo })
      .from(tributos)
      .where(eq(tributos.idTributo, data.tributoId))
      .limit(1);

    if (!tributo) {
      throw new Error("Tributo no encontrado");
    }

    const [inserted] = await db
      .insert(conceptos)
      .values({
        tributoId: data.tributoId,
        nombre: data.nombre,
        abreviatura: data.abreviatura ?? null,
        tipoConcepto: data.tipoConcepto,
        obligatorioEmision: data.obligatorioEmision ?? true,
        codigoLink: data.codigoLink ?? null,
        cuentaContable: data.cuentaContable ?? null,
        baja: false,
      })
      .returning({ idConcepto: conceptos.idConcepto });

    return inserted;
  });

export const updateConcepto = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseUpdateConceptoInput(data))
  .handler(async ({ data }) => {
    const [updated] = await db
      .update(conceptos)
      .set({
        nombre: data.nombre,
        abreviatura: data.abreviatura ?? null,
        tipoConcepto: data.tipoConcepto,
        obligatorioEmision: data.obligatorioEmision,
        codigoLink: data.codigoLink ?? null,
        cuentaContable: data.cuentaContable ?? null,
        baja: data.baja,
      })
      .where(eq(conceptos.idConcepto, data.idConcepto))
      .returning({ idConcepto: conceptos.idConcepto });

    if (!updated) {
      throw new Error("Concepto no encontrado");
    }

    return { success: true };
  });
