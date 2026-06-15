import { createServerFn } from "@tanstack/solid-start";
import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "../db";
import {
  comprobanteDetalles,
  comprobantes,
  conceptos,
  cuentaCorrienteMovimientos,
  cuentasTributarias,
  personas,
  tributos,
} from "../db/schema";
import { getSessionFromRequest } from "./auth.server";
import {
  parseGenerarComprobantesInput,
  parseGetConceptosParaEmisionInput,
  parseGetCuentasTributariasByPersonaInput,
  computeFechaVencimientoDefault,
} from "./comprobantes.schemas";

function isUniqueViolation(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.includes("unique") ||
      error.message.includes("duplicate key") ||
      error.message.includes("uq_") ||
      (error as { code?: string }).code === "23505")
  );
}

function formatDateToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatImporteForDb(value: number): string {
  return value.toFixed(4);
}

export const getConceptosParaEmision = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetConceptosParaEmisionInput(data))
  .handler(async ({ data }) => {
    const conditions = [eq(conceptos.baja, false)];

    if (data.tributoId) {
      conditions.push(eq(conceptos.tributoId, data.tributoId));
    }

    return db
      .select({
        idConcepto: conceptos.idConcepto,
        nombre: conceptos.nombre,
        abreviatura: conceptos.abreviatura,
        tipoConcepto: conceptos.tipoConcepto,
        tributoId: conceptos.tributoId,
        tributoNombre: tributos.nombre,
        tributoAbreviatura: tributos.abreviatura,
      })
      .from(conceptos)
      .innerJoin(tributos, eq(conceptos.tributoId, tributos.idTributo))
      .where(and(...conditions))
      .orderBy(asc(tributos.nombre), asc(conceptos.nombre));
  });

export const getCuentasTributariasByPersona = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseGetCuentasTributariasByPersonaInput(data))
  .handler(async ({ data }) => {
    const conditions = [
      eq(cuentasTributarias.personaId, data.personaId),
      eq(cuentasTributarias.estado, "ACTIVO"),
    ];

    if (data.tributoId) {
      conditions.push(eq(cuentasTributarias.tributoId, data.tributoId));
    }

    return db
      .select({
        idCuentaTributaria: cuentasTributarias.idCuentaTributaria,
        tributoId: cuentasTributarias.tributoId,
        tributoNombre: tributos.nombre,
        identificadorPadron: cuentasTributarias.identificadorPadron,
        estado: cuentasTributarias.estado,
      })
      .from(cuentasTributarias)
      .innerJoin(tributos, eq(cuentasTributarias.tributoId, tributos.idTributo))
      .where(and(...conditions))
      .orderBy(asc(tributos.nombre), asc(cuentasTributarias.identificadorPadron));
  });

async function resolveCuentaTributaria(
  trx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  personaId: number,
  cuentaInput: {
    tributoId: number;
    cuentaTributariaId?: number;
    nuevaCuenta?: { identificadorPadron: string };
  },
): Promise<number> {
  if (cuentaInput.cuentaTributariaId) {
    const [cuenta] = await trx
      .select({
        idCuentaTributaria: cuentasTributarias.idCuentaTributaria,
      })
      .from(cuentasTributarias)
      .where(
        and(
          eq(cuentasTributarias.idCuentaTributaria, cuentaInput.cuentaTributariaId),
          eq(cuentasTributarias.personaId, personaId),
          eq(cuentasTributarias.tributoId, cuentaInput.tributoId),
          eq(cuentasTributarias.estado, "ACTIVO"),
        ),
      )
      .limit(1);

    if (!cuenta) {
      throw new Error("La cuenta tributaria seleccionada no es válida o no está activa");
    }

    return cuenta.idCuentaTributaria;
  }

  if (!cuentaInput.nuevaCuenta) {
    throw new Error("Debe seleccionar o crear una cuenta tributaria");
  }

  try {
    const [inserted] = await trx
      .insert(cuentasTributarias)
      .values({
        personaId,
        tributoId: cuentaInput.tributoId,
        identificadorPadron: cuentaInput.nuevaCuenta.identificadorPadron,
        estado: "ACTIVO",
      })
      .returning({ idCuentaTributaria: cuentasTributarias.idCuentaTributaria });

    return inserted.idCuentaTributaria;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Ya existe una cuenta tributaria con ese padrón para el tributo");
    }
    throw error;
  }
}

export const generarComprobantes = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseGenerarComprobantesInput(data))
  .handler(async ({ data }) => {
    const session = await getSessionFromRequest();
    if (!session?.user?.id) {
      throw new Error("No autenticado");
    }

    const usuarioOperadorId = session.user.id;

    const conceptoIds = data.lineas.map((l) => l.conceptoId);
    const conceptosRows = await db
      .select({
        idConcepto: conceptos.idConcepto,
        tributoId: conceptos.tributoId,
        baja: conceptos.baja,
      })
      .from(conceptos)
      .where(inArray(conceptos.idConcepto, conceptoIds));

    if (conceptosRows.length !== conceptoIds.length) {
      throw new Error("Uno o más conceptos no existen");
    }

    if (conceptosRows.some((c) => c.baja)) {
      throw new Error("No se pueden emitir conceptos dados de baja");
    }

    const conceptoTributoMap = new Map(conceptosRows.map((c) => [c.idConcepto, c.tributoId]));

    const lineasPorTributo = new Map<number, typeof data.lineas>();
    for (const linea of data.lineas) {
      const tributoId = conceptoTributoMap.get(linea.conceptoId);
      if (!tributoId) {
        throw new Error("Concepto inválido");
      }
      const grupo = lineasPorTributo.get(tributoId) ?? [];
      grupo.push(linea);
      lineasPorTributo.set(tributoId, grupo);
    }

    const tributoIdsRequeridos = [...lineasPorTributo.keys()];
    const cuentasPorTributo = new Map(data.cuentasTributarias.map((c) => [c.tributoId, c]));

    for (const tributoId of tributoIdsRequeridos) {
      if (!cuentasPorTributo.has(tributoId)) {
        throw new Error("Falta configurar la cuenta tributaria para un tributo");
      }
    }

    const fechaVencimiento1 =
      data.fechaVencimiento1 || computeFechaVencimientoDefault(data.periodoAnio, data.periodoCuota);

    try {
      return await db.transaction(async (trx) => {
        const [persona] = await trx
          .select({ idPersona: personas.idPersona })
          .from(personas)
          .where(and(eq(personas.idPersona, data.personaId), eq(personas.baja, false)))
          .limit(1);

        if (!persona) {
          throw new Error("Persona no encontrada");
        }

        const comprobanteIds: number[] = [];

        for (const [tributoId, lineasGrupo] of lineasPorTributo) {
          const cuentaInput = cuentasPorTributo.get(tributoId)!;
          const cuentaTributariaId = await resolveCuentaTributaria(
            trx,
            data.personaId,
            cuentaInput,
          );

          const [comprobante] = await trx
            .insert(comprobantes)
            .values({
              cuentaTributariaId,
              periodoAnio: data.periodoAnio,
              periodoCuota: data.periodoCuota,
              fechaEmision: formatDateToday(),
              fechaVencimiento1,
              fechaVencimiento2: data.fechaVencimiento2 ?? null,
              estado: "PENDIENTE",
            })
            .returning({ idComprobante: comprobantes.idComprobante });

          for (const linea of lineasGrupo) {
            await trx.insert(comprobanteDetalles).values({
              comprobanteId: comprobante.idComprobante,
              conceptoId: linea.conceptoId,
              importeNominal: formatImporteForDb(linea.importeNominal),
            });

            await trx.insert(cuentaCorrienteMovimientos).values({
              comprobanteId: comprobante.idComprobante,
              conceptoId: linea.conceptoId,
              tipoMovimiento: "EMISION",
              importe: formatImporteForDb(linea.importeNominal),
              usuarioOperadorId,
            });
          }

          comprobanteIds.push(comprobante.idComprobante);
        }

        return { comprobanteIds };
      });
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("No se pudieron generar los comprobantes");
    }
  });
