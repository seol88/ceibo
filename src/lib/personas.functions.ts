import { createServerFn } from "@tanstack/solid-start";
import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";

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
  getPersonaInputSchema,
  getPersonasPaginatedInputSchema,
  parseInput,
  searchPersonasInputSchema,
  updatePersonaCompletaInputSchema,
} from "./personas.schemas";

function formatDateForInput(value: string | Date | null | undefined) {
  if (!value) return "";
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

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

export const searchPersonas = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseInput(searchPersonasInputSchema, data))
  .handler(async ({ data }) => {
    const term = `%${data.q}%`;

    return db
      .select({
        idPersona: personas.idPersona,
        tipoPersona: personas.tipoPersona,
        apellido: personas.apellido,
        nombre: personas.nombre,
        razonSocial: personas.razonSocial,
        numeroDocumento: personas.numeroDocumento,
        tipoDocumento: tiposDocumento.descripcion,
      })
      .from(personas)
      .leftJoin(tiposDocumento, eq(personas.tipoDocumentoId, tiposDocumento.idTipoDocumento))
      .where(
        and(
          eq(personas.baja, false),
          or(
            ilike(personas.apellido, term),
            ilike(personas.nombre, term),
            ilike(personas.numeroDocumento, term),
            ilike(personas.razonSocial, term),
          ),
        ),
      )
      .orderBy(asc(personas.apellido), asc(personas.nombre), asc(personas.razonSocial))
      .limit(data.limit);
  });

export const getPersonaCompleta = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => parseInput(getPersonaInputSchema, data))
  .handler(async ({ data }) => {
    const [persona] = await db
      .select({
        idPersona: personas.idPersona,
        tipoPersona: personas.tipoPersona,
        cuitCuil: personas.cuitCuil,
        condicionIvaId: personas.condicionIvaId,
        tipoDocumentoId: personas.tipoDocumentoId,
        numeroDocumento: personas.numeroDocumento,
        apellido: personas.apellido,
        nombre: personas.nombre,
        razonSocial: personas.razonSocial,
        nombreFantasia: personas.nombreFantasia,
        sexo: personas.sexo,
        fechaNacimientoConstitucion: personas.fechaNacimientoConstitucion,
        jubilado: personas.jubilado,
      })
      .from(personas)
      .where(and(eq(personas.idPersona, data.idPersona), eq(personas.baja, false)))
      .limit(1);

    if (!persona) {
      throw new Error("Persona no encontrada");
    }

    const [domicilioRow] = await db
      .select({
        domicilioId: domicilios.idDomicilio,
        calleNombreAlternativo: domicilios.calleNombreAlternativo,
        altura: domicilios.altura,
        piso: domicilios.piso,
        depto: domicilios.depto,
        bloque: domicilios.bloque,
        manzana: domicilios.manzana,
        lote: domicilios.lote,
        localidadId: domicilios.localidadId,
        barrioId: domicilios.barrioId,
        codigoPostal: domicilios.codigoPostal,
        latitud: domicilios.latitud,
        longitud: domicilios.longitud,
        tipoDomicilio: personasDomicilios.tipoDomicilio,
        principal: personasDomicilios.principal,
        observaciones: personasDomicilios.observaciones,
      })
      .from(personasDomicilios)
      .innerJoin(domicilios, eq(personasDomicilios.domicilioId, domicilios.idDomicilio))
      .where(eq(personasDomicilios.personaId, data.idPersona))
      .orderBy(desc(personasDomicilios.principal))
      .limit(1);

    const [contactoRow] = await db
      .select({
        idPersonaContacto: personasContactos.idPersonaContacto,
        tipoContactoId: personasContactos.tipoContactoId,
        valor: personasContactos.valor,
        esPrincipal: personasContactos.esPrincipal,
        recibeNotificaciones: personasContactos.recibeNotificaciones,
        observaciones: personasContactos.observaciones,
      })
      .from(personasContactos)
      .where(eq(personasContactos.personaId, data.idPersona))
      .orderBy(desc(personasContactos.esPrincipal))
      .limit(1);

    return {
      persona: {
        ...persona,
        fechaNacimientoConstitucion: formatDateForInput(persona.fechaNacimientoConstitucion),
      },
      domicilio: domicilioRow ?? null,
      contacto: contactoRow ?? null,
    };
  });

export const updatePersonaCompleta = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => parseInput(updatePersonaCompletaInputSchema, data))
  .handler(async ({ data }) => {
    return await db.transaction(async (trx) => {
      const [updated] = await trx
        .update(personas)
        .set({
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
        .where(and(eq(personas.idPersona, data.idPersona), eq(personas.baja, false)))
        .returning({ idPersona: personas.idPersona });

      if (!updated) {
        throw new Error("Persona no encontrada");
      }

      if (data.domicilio) {
        const [domicilioLink] = await trx
          .select({
            domicilioId: personasDomicilios.domicilioId,
            tipoDomicilio: personasDomicilios.tipoDomicilio,
          })
          .from(personasDomicilios)
          .where(eq(personasDomicilios.personaId, data.idPersona))
          .orderBy(desc(personasDomicilios.principal))
          .limit(1);

        if (domicilioLink) {
          await trx
            .update(domicilios)
            .set({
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
            .where(eq(domicilios.idDomicilio, domicilioLink.domicilioId));

          await trx
            .update(personasDomicilios)
            .set({
              tipoDomicilio: data.domicilio.tipoDomicilio,
              principal: data.domicilio.principal ?? true,
              observaciones: data.domicilio.observaciones ?? null,
            })
            .where(
              and(
                eq(personasDomicilios.personaId, data.idPersona),
                eq(personasDomicilios.domicilioId, domicilioLink.domicilioId),
                eq(personasDomicilios.tipoDomicilio, domicilioLink.tipoDomicilio),
              ),
            );
        } else {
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
            personaId: data.idPersona,
            domicilioId: domicilioInsertado.idDomicilio,
            tipoDomicilio: data.domicilio.tipoDomicilio,
            principal: data.domicilio.principal ?? true,
            observaciones: data.domicilio.observaciones ?? null,
          });
        }
      }

      if (data.contacto?.valor) {
        const [contactoExistente] = await trx
          .select({ idPersonaContacto: personasContactos.idPersonaContacto })
          .from(personasContactos)
          .where(eq(personasContactos.personaId, data.idPersona))
          .orderBy(desc(personasContactos.esPrincipal))
          .limit(1);

        if (contactoExistente) {
          await trx
            .update(personasContactos)
            .set({
              tipoContactoId: data.contacto.tipoContactoId,
              valor: data.contacto.valor,
              esPrincipal: data.contacto.esPrincipal ?? false,
              recibeNotificaciones: data.contacto.recibeNotificaciones ?? false,
              observaciones: data.contacto.observaciones ?? null,
            })
            .where(eq(personasContactos.idPersonaContacto, contactoExistente.idPersonaContacto));
        } else {
          await trx.insert(personasContactos).values({
            personaId: data.idPersona,
            tipoContactoId: data.contacto.tipoContactoId,
            valor: data.contacto.valor,
            esPrincipal: data.contacto.esPrincipal ?? false,
            recibeNotificaciones: data.contacto.recibeNotificaciones ?? false,
            observaciones: data.contacto.observaciones ?? null,
          });
        }
      }

      return { idPersona: data.idPersona };
    });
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
