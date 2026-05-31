import { relations, sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

// ============================================================================
// 1. Geografía y localización
// ============================================================================

export const paises = pgTable("paises", {
  idPais: serial("id_pais").primaryKey(),
  nombre: varchar("nombre", { length: 100 }).notNull().unique(),
  codigoIso: char("codigo_iso", { length: 2 }),
  codigoAfip: varchar("codigo_afip", { length: 3 }),
});

export const provincias = pgTable(
  "provincias",
  {
    idProvincia: serial("id_provincia").primaryKey(),
    nombre: varchar("nombre", { length: 100 }).notNull(),
    paisId: integer("pais_id")
      .notNull()
      .references(() => paises.idPais),
    codigoAfip: varchar("codigo_afip", { length: 2 }),
  },
  (table) => [unique("uq_provincia_pais").on(table.nombre, table.paisId)],
);

export const localidades = pgTable(
  "localidades",
  {
    idLocalidad: serial("id_localidad").primaryKey(),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    provinciaId: integer("provincia_id")
      .notNull()
      .references(() => provincias.idProvincia),
    codigoPostalPredeterminado: varchar("codigo_postal_predeterminado", {
      length: 20,
    }),
  },
  (table) => [unique("uq_localidad_provincia").on(table.nombre, table.provinciaId)],
);

export const barrios = pgTable(
  "barrios",
  {
    idBarrio: serial("id_barrio").primaryKey(),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    localidadId: integer("localidad_id")
      .notNull()
      .references(() => localidades.idLocalidad),
    baja: boolean("baja").default(false).notNull(),
  },
  (table) => [unique("uq_barrio_localidad").on(table.nombre, table.localidadId)],
);

// ============================================================================
// 2. Nomenclador urbano
// ============================================================================

export const calles = pgTable(
  "calles",
  {
    idCalle: serial("id_calle").primaryKey(),
    nombreOficial: varchar("nombre_oficial", { length: 150 }).notNull(),
    nombreLargo: varchar("nombre_largo", { length: 250 }),
    localidadId: integer("localidad_id")
      .notNull()
      .references(() => localidades.idLocalidad),
    baja: boolean("baja").default(false).notNull(),
  },
  (table) => [unique("uq_calle_localidad").on(table.nombreOficial, table.localidadId)],
);

// ============================================================================
// 3. Domicilios unificados
// ============================================================================

export const domicilios = pgTable(
  "domicilios",
  {
    idDomicilio: serial("id_domicilio").primaryKey(),
    calleId: integer("calle_id").references(() => calles.idCalle),
    calleNombreAlternativo: varchar("calle_nombre_alternativo", {
      length: 150,
    }),
    altura: integer("altura"),
    piso: varchar("piso", { length: 10 }),
    depto: varchar("depto", { length: 10 }),
    bloque: varchar("bloque", { length: 20 }),
    manzana: varchar("manzana", { length: 20 }),
    lote: varchar("lote", { length: 20 }),
    localidadId: integer("localidad_id")
      .notNull()
      .references(() => localidades.idLocalidad),
    barrioId: integer("barrio_id").references(() => barrios.idBarrio),
    codigoPostal: varchar("codigo_postal", { length: 20 }).notNull(),
    latitud: numeric("latitud", { precision: 10, scale: 8 }),
    longitud: numeric("longitud", { precision: 11, scale: 8 }),
  },
  (table) => [
    check(
      "chk_calle_definida",
      sql`(${table.calleId} IS NOT NULL) OR (${table.calleNombreAlternativo} IS NOT NULL)`,
    ),
    index("idx_domicilios_postal").on(table.codigoPostal),
    index("idx_domicilios_calle").on(table.calleId),
  ],
);

// ============================================================================
// 4. Personas y sujetos
// ============================================================================

export const tiposDocumento = pgTable("tipos_documento", {
  idTipoDocumento: serial("id_tipo_documento").primaryKey(),
  descripcion: varchar("descripcion", { length: 50 }).notNull().unique(),
  baja: boolean("baja").default(false).notNull(),
});

export const condicionesIva = pgTable("condiciones_iva", {
  idCondicionIva: serial("id_condicion_iva").primaryKey(),
  descripcion: varchar("descripcion", { length: 100 }).notNull().unique(),
  codigoAfip: varchar("codigo_afip", { length: 2 }),
});

export const personas = pgTable(
  "personas",
  {
    idPersona: serial("id_persona").primaryKey(),
    tipoPersona: char("tipo_persona", { length: 1 }).notNull(),
    cuitCuil: varchar("cuit_cuil", { length: 11 }).unique(),
    condicionIvaId: integer("condicion_iva_id")
      .notNull()
      .references(() => condicionesIva.idCondicionIva),
    tipoDocumentoId: integer("tipo_documento_id").references(() => tiposDocumento.idTipoDocumento),
    numeroDocumento: varchar("numero_documento", { length: 20 }),
    apellido: varchar("apellido", { length: 100 }),
    nombre: varchar("nombre", { length: 100 }),
    razonSocial: varchar("razon_social", { length: 250 }),
    nombreFantasia: varchar("nombre_fantasia", { length: 150 }),
    sexo: char("sexo", { length: 1 }),
    fechaNacimientoConstitucion: date("fecha_nacimiento_constitucion"),
    jubilado: boolean("jubilado").default(false).notNull(),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
    actualizadoEn: timestamp("actualizado_en")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    baja: boolean("baja").default(false).notNull(),
    fechaBaja: date("fecha_baja"),
    motivoBaja: varchar("motivo_baja", { length: 250 }),
  },
  (table) => [
    check("chk_tipo_persona", sql`${table.tipoPersona} IN ('F', 'J')`),
    check("chk_sexo", sql`${table.sexo} IN ('M', 'F', 'X', 'I')`),
    check(
      "chk_campos_persona_fisica",
      sql`(${table.tipoPersona} = 'F' AND ${table.apellido} IS NOT NULL AND ${table.nombre} IS NOT NULL) OR (${table.tipoPersona} = 'J' AND ${table.razonSocial} IS NOT NULL)`,
    ),
    unique("uq_documento_tipo").on(table.tipoDocumentoId, table.numeroDocumento),
    index("idx_personas_documento").on(table.numeroDocumento),
    index("idx_personas_cuit").on(table.cuitCuil),
    index("idx_personas_busqueda_nombre").on(table.apellido, table.nombre),
    index("idx_personas_razon_social").on(table.razonSocial),
  ],
);

// ============================================================================
// 5. Contactos
// ============================================================================

export const tiposContacto = pgTable("tipos_contacto", {
  idTipoContacto: serial("id_tipo_contacto").primaryKey(),
  nombre: varchar("nombre", { length: 50 }).notNull().unique(),
  baja: boolean("baja").default(false).notNull(),
});

export const personasContactos = pgTable(
  "personas_contactos",
  {
    idPersonaContacto: serial("id_persona_contacto").primaryKey(),
    personaId: integer("persona_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "cascade" }),
    tipoContactoId: integer("tipo_contacto_id")
      .notNull()
      .references(() => tiposContacto.idTipoContacto),
    valor: varchar("valor", { length: 250 }).notNull(),
    esPrincipal: boolean("es_principal").default(false).notNull(),
    recibeNotificaciones: boolean("recibe_notificaciones").default(false).notNull(),
    verificado: boolean("verificado").default(false).notNull(),
    observaciones: varchar("observaciones", { length: 250 }),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (table) => [index("idx_personas_contactos_persona").on(table.personaId)],
);

// ============================================================================
// 6. Personas ↔ domicilios
// ============================================================================

export const personasDomicilios = pgTable(
  "personas_domicilios",
  {
    personaId: integer("persona_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "cascade" }),
    domicilioId: integer("domicilio_id")
      .notNull()
      .references(() => domicilios.idDomicilio, { onDelete: "cascade" }),
    tipoDomicilio: varchar("tipo_domicilio", { length: 30 }).notNull(),
    principal: boolean("principal").default(false).notNull(),
    observaciones: varchar("observaciones", { length: 250 }),
  },
  (table) => [
    primaryKey({
      columns: [table.personaId, table.domicilioId, table.tipoDomicilio],
    }),
    check(
      "chk_tipo_domicilio",
      sql`${table.tipoDomicilio} IN ('REAL', 'FISCAL', 'POSTAL', 'LEGAL', 'COMERCIAL')`,
    ),
  ],
);

// ============================================================================
// Relations
// ============================================================================

export const paisesRelations = relations(paises, ({ many }) => ({
  provincias: many(provincias),
}));

export const provinciasRelations = relations(provincias, ({ one, many }) => ({
  pais: one(paises, {
    fields: [provincias.paisId],
    references: [paises.idPais],
  }),
  localidades: many(localidades),
}));

export const localidadesRelations = relations(localidades, ({ one, many }) => ({
  provincia: one(provincias, {
    fields: [localidades.provinciaId],
    references: [provincias.idProvincia],
  }),
  barrios: many(barrios),
  calles: many(calles),
  domicilios: many(domicilios),
}));

export const barriosRelations = relations(barrios, ({ one, many }) => ({
  localidad: one(localidades, {
    fields: [barrios.localidadId],
    references: [localidades.idLocalidad],
  }),
  domicilios: many(domicilios),
}));

export const callesRelations = relations(calles, ({ one, many }) => ({
  localidad: one(localidades, {
    fields: [calles.localidadId],
    references: [localidades.idLocalidad],
  }),
  domicilios: many(domicilios),
}));

export const domiciliosRelations = relations(domicilios, ({ one, many }) => ({
  calle: one(calles, {
    fields: [domicilios.calleId],
    references: [calles.idCalle],
  }),
  localidad: one(localidades, {
    fields: [domicilios.localidadId],
    references: [localidades.idLocalidad],
  }),
  barrio: one(barrios, {
    fields: [domicilios.barrioId],
    references: [barrios.idBarrio],
  }),
  personasDomicilios: many(personasDomicilios),
}));

export const tiposDocumentoRelations = relations(tiposDocumento, ({ many }) => ({
  personas: many(personas),
}));

export const condicionesIvaRelations = relations(condicionesIva, ({ many }) => ({
  personas: many(personas),
}));

export const personasRelations = relations(personas, ({ one, many }) => ({
  condicionIva: one(condicionesIva, {
    fields: [personas.condicionIvaId],
    references: [condicionesIva.idCondicionIva],
  }),
  tipoDocumento: one(tiposDocumento, {
    fields: [personas.tipoDocumentoId],
    references: [tiposDocumento.idTipoDocumento],
  }),
  contactos: many(personasContactos),
  domicilios: many(personasDomicilios),
}));

export const tiposContactoRelations = relations(tiposContacto, ({ many }) => ({
  personasContactos: many(personasContactos),
}));

export const personasContactosRelations = relations(personasContactos, ({ one }) => ({
  persona: one(personas, {
    fields: [personasContactos.personaId],
    references: [personas.idPersona],
  }),
  tipoContacto: one(tiposContacto, {
    fields: [personasContactos.tipoContactoId],
    references: [tiposContacto.idTipoContacto],
  }),
}));

export const personasDomiciliosRelations = relations(personasDomicilios, ({ one }) => ({
  persona: one(personas, {
    fields: [personasDomicilios.personaId],
    references: [personas.idPersona],
  }),
  domicilio: one(domicilios, {
    fields: [personasDomicilios.domicilioId],
    references: [domicilios.idDomicilio],
  }),
}));

// ============================================================================
// Tipos de dominio (inferidos del esquema)
// ============================================================================

export type TipoPersona = "F" | "J";
export type Sexo = "M" | "F" | "X" | "I";
export type TipoDomicilioPersona = "REAL" | "FISCAL" | "POSTAL" | "LEGAL" | "COMERCIAL";
