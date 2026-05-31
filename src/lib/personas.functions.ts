import { createServerFn } from "@tanstack/solid-start";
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
  .inputValidator((data: unknown) => {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid data");
    }
    return data as any;
  })
  .handler(async ({ data }) => {
    if (!data?.persona) {
      throw new Error("Faltan datos de persona");
    }

    return await db.transaction(async (trx) => {
      const [personaInsertada] = await trx
        .insert(personas)
        .values({
          tipoPersona: data.persona.tipoPersona,
          cuitCuil: data.persona.cuitCuil || null,
          condicionIvaId: data.persona.condicionIvaId,
          tipoDocumentoId: data.persona.tipoDocumentoId || null,
          numeroDocumento: data.persona.numeroDocumento || null,
          apellido: data.persona.apellido || null,
          nombre: data.persona.nombre || null,
          razonSocial: data.persona.razonSocial || null,
          nombreFantasia: data.persona.nombreFantasia || null,
          sexo: data.persona.sexo || null,
          fechaNacimientoConstitucion: data.persona.fechaNacimientoConstitucion || null,
          jubilado: data.persona.jubilado ?? false,
        })
        .returning();

      const personaId = personaInsertada.idPersona;

      if (data.domicilio) {
        const [domicilioInsertado] = await trx
          .insert(domicilios)
          .values({
            calleNombreAlternativo: data.domicilio.calleNombreAlternativo,
            altura: data.domicilio.altura ? Number(data.domicilio.altura) : null,
            piso: data.domicilio.piso || null,
            depto: data.domicilio.depto || null,
            bloque: data.domicilio.bloque || null,
            manzana: data.domicilio.manzana || null,
            lote: data.domicilio.lote || null,
            localidadId: data.domicilio.localidadId,
            barrioId: data.domicilio.barrioId || null,
            codigoPostal: data.domicilio.codigoPostal,
            latitud: data.domicilio.latitud || null,
            longitud: data.domicilio.longitud || null,
          })
          .returning();

        await trx.insert(personasDomicilios).values({
          personaId,
          domicilioId: domicilioInsertado.idDomicilio,
          tipoDomicilio: data.domicilio.tipoDomicilio,
          principal: data.domicilio.principal ?? true,
          observaciones: data.domicilio.observaciones || null,
        });
      }

      if (data.contacto?.valor) {
        await trx.insert(personasContactos).values({
          personaId,
          tipoContactoId: data.contacto.tipoContactoId,
          valor: data.contacto.valor,
          esPrincipal: data.contacto.esPrincipal ?? false,
          recibeNotificaciones: data.contacto.recibeNotificaciones ?? false,
          observaciones: data.contacto.observaciones || null,
        });
      }

      return { idPersona: personaId };
    });
  });
