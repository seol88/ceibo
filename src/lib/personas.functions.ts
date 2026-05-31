import { createServerFn } from "@tanstack/solid-start";
import { count, desc, eq } from "drizzle-orm";

import { db } from "../db";
import {
  personas,
  domicilios,
  personasDomicilios,
  personasContactos,
  condicionesIva,
  tiposDocumento,
  tiposContacto,
  paises,
  provincias,
  localidades,
} from "../db/schema";
import {
  createPersonaCompletaInputSchema,
  getPersonasPaginatedInputSchema,
  parseInput,
} from "./personas.schemas";

export const getPersonasPaginated = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseInput(getPersonasPaginatedInputSchema, data))
  .handler(async ({ data }) => {
    const { page, pageSize } = data;
    const offset = (page - 1) * pageSize;
    const where = eq(personas.baja, false);

    const [{ total }] = await db.select({ total: count() }).from(personas).where(where);

    const items = await db
      .select({
        idPersona: personas.idPersona,
        tipoPersona: personas.tipoPersona,
        cuitCuil: personas.cuitCuil,
        apellido: personas.apellido,
        nombre: personas.nombre,
        razonSocial: personas.razonSocial,
        nombreFantasia: personas.nombreFantasia,
        numeroDocumento: personas.numeroDocumento,
        condicionIva: condicionesIva.descripcion,
        tipoDocumento: tiposDocumento.descripcion,
      })
      .from(personas)
      .innerJoin(condicionesIva, eq(personas.condicionIvaId, condicionesIva.idCondicionIva))
      .leftJoin(tiposDocumento, eq(personas.tipoDocumentoId, tiposDocumento.idTipoDocumento))
      .where(where)
      .orderBy(desc(personas.creadoEn))
      .limit(pageSize)
      .offset(offset);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  });

export const getCatalogos = createServerFn({ method: "GET" }).handler(async () => {
  const [condiciones, tiposDoc, tiposCont, listaPaises, listaProvincias, listaLocalidades] =
    await Promise.all([
      db.select().from(condicionesIva).orderBy(condicionesIva.descripcion),
      db.select().from(tiposDocumento).orderBy(tiposDocumento.descripcion),
      db.select().from(tiposContacto).orderBy(tiposContacto.nombre),
      db.select().from(paises).orderBy(paises.nombre),
      db.select().from(provincias).orderBy(provincias.nombre),
      db.select().from(localidades).orderBy(localidades.nombre),
    ]);

  return {
    condicionesIva: condiciones,
    tiposDocumento: tiposDoc,
    tiposContacto: tiposCont,
    paises: listaPaises,
    provincias: listaProvincias,
    localidades: listaLocalidades,
  };
});

export const createPersonaCompleta = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseInput(createPersonaCompletaInputSchema, data))
  .handler(async ({ data }) => {
    return await db.transaction(async (trx) => {
      const [personaInsertada] = await trx
        .insert(personas)
        .values({
          tipoPersona: data.persona.tipoPersona,
          cuitCuil: data.persona.cuitCuil ?? null,
          condicionIvaId: data.persona.condicionIvaId,
          tipoDocumentoId: data.persona.tipoDocumentoId ?? null,
          numeroDocumento: data.persona.numeroDocumento ?? null,
          apellido: data.persona.apellido ?? null,
          nombre: data.persona.nombre ?? null,
          razonSocial: data.persona.razonSocial ?? null,
          nombreFantasia: data.persona.nombreFantasia ?? null,
          sexo: data.persona.sexo ?? null,
          fechaNacimientoConstitucion: data.persona.fechaNacimientoConstitucion ?? null,
          jubilado: data.persona.jubilado ?? false,
        })
        .returning();

      const personaId = personaInsertada.idPersona;

      if (data.domicilio) {
        const [domicilioInsertado] = await trx
          .insert(domicilios)
          .values({
            calleNombreAlternativo: data.domicilio.calleNombreAlternativo ?? null,
            altura: data.domicilio.altura ?? null,
            piso: data.domicilio.piso ?? null,
            depto: data.domicilio.depto ?? null,
            bloque: data.domicilio.bloque ?? null,
            manzana: data.domicilio.manzana ?? null,
            lote: data.domicilio.lote ?? null,
            localidadId: data.domicilio.localidadId,
            barrioId: data.domicilio.barrioId ?? null,
            codigoPostal: data.domicilio.codigoPostal,
            latitud: data.domicilio.latitud ?? null,
            longitud: data.domicilio.longitud ?? null,
          })
          .returning();

        await trx.insert(personasDomicilios).values({
          personaId,
          domicilioId: domicilioInsertado.idDomicilio,
          tipoDomicilio: data.domicilio.tipoDomicilio,
          principal: data.domicilio.principal ?? true,
          observaciones: data.domicilio.observaciones ?? null,
        });
      }

      if (data.contacto?.valor) {
        await trx.insert(personasContactos).values({
          personaId,
          tipoContactoId: data.contacto.tipoContactoId,
          valor: data.contacto.valor,
          esPrincipal: data.contacto.esPrincipal ?? false,
          recibeNotificaciones: data.contacto.recibeNotificaciones ?? false,
          observaciones: data.contacto.observaciones ?? null,
        });
      }

      return { idPersona: personaId };
    });
  });
