import { createServerFn } from "@tanstack/solid-start";
import { asc, eq, ilike, or } from "drizzle-orm";

import { db } from "../db";
import { calles, domicilios, localidades } from "../db/schema";
import { parseInput } from "./tributos.schemas";
import { searchDomiciliosInputSchema } from "./domicilios.schemas";

export const searchDomicilios = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseInput(searchDomiciliosInputSchema, data))
  .handler(async ({ data }) => {
    const term = `%${data.q}%`;

    return db
      .select({
        idDomicilio: domicilios.idDomicilio,
        calleNombreAlternativo: domicilios.calleNombreAlternativo,
        calleOficial: calles.nombreOficial,
        altura: domicilios.altura,
        piso: domicilios.piso,
        depto: domicilios.depto,
        manzana: domicilios.manzana,
        lote: domicilios.lote,
        codigoPostal: domicilios.codigoPostal,
        localidadNombre: localidades.nombre,
      })
      .from(domicilios)
      .leftJoin(calles, eq(domicilios.calleId, calles.idCalle))
      .innerJoin(localidades, eq(domicilios.localidadId, localidades.idLocalidad))
      .where(
        or(
          ilike(domicilios.calleNombreAlternativo, term),
          ilike(calles.nombreOficial, term),
          ilike(domicilios.codigoPostal, term),
          ilike(domicilios.manzana, term),
          ilike(domicilios.lote, term),
          ilike(localidades.nombre, term),
        ),
      )
      .orderBy(asc(domicilios.calleNombreAlternativo), asc(calles.nombreOficial))
      .limit(data.limit ?? 30);
  });
