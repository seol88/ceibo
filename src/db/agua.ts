import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

import { user } from "./schema";
import { barrios, domicilios, personas } from "./personas-domicilios";
import { comprobantes, cuentasTributarias } from "./facturacion-cuenta-corriente-cajas";

// ============================================================================
// 1. Lotes
// ============================================================================

export const lotes = pgTable(
  "lotes",
  {
    idLote: serial("id_lote").primaryKey(),
    codigo: varchar("codigo", { length: 50 }).notNull().unique(),
    domicilioId: integer("domicilio_id").references(() => domicilios.idDomicilio, {
      onDelete: "set null",
    }),
    barrioId: integer("barrio_id").references(() => barrios.idBarrio, {
      onDelete: "set null",
    }),
    manzana: varchar("manzana", { length: 20 }),
    lote: varchar("lote", { length: 20 }),
    estado: varchar("estado", { length: 20 }).default("ACTIVO").notNull(),
    observaciones: text("observaciones"),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
    actualizadoEn: timestamp("actualizado_en")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    check("chk_estado_lote", sql`${table.estado} IN ('ACTIVO', 'INACTIVO')`),
    index("idx_lotes_ubicacion").on(table.barrioId, table.manzana, table.lote),
  ],
);

// ============================================================================
// 2. Medidores y relación N:N con lotes
// ============================================================================

export const medidores = pgTable(
  "medidores",
  {
    idMedidor: serial("id_medidor").primaryKey(),
    numeroSerie: varchar("numero_serie", { length: 50 }).notNull().unique(),
    marca: varchar("marca", { length: 100 }),
    modelo: varchar("modelo", { length: 100 }),
    diametro: varchar("diametro", { length: 20 }),
    fechaInstalacion: date("fecha_instalacion"),
    fechaRetiro: date("fecha_retiro"),
    estado: varchar("estado", { length: 20 }).default("INSTALADO").notNull(),
    observaciones: text("observaciones"),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (table) => [
    check(
      "chk_estado_medidor",
      sql`${table.estado} IN ('INSTALADO', 'RETIRADO', 'EN_REPARACION')`,
    ),
  ],
);

export const lotesMedidores = pgTable(
  "lotes_medidores",
  {
    idLoteMedidor: serial("id_lote_medidor").primaryKey(),
    loteId: integer("lote_id")
      .notNull()
      .references(() => lotes.idLote, { onDelete: "restrict" }),
    medidorId: integer("medidor_id")
      .notNull()
      .references(() => medidores.idMedidor, { onDelete: "restrict" }),
    fechaDesde: date("fecha_desde").notNull(),
    fechaHasta: date("fecha_hasta"),
    observaciones: varchar("observaciones", { length: 250 }),
  },
  (table) => [
    index("idx_lotes_medidores_lote").on(table.loteId),
    index("idx_lotes_medidores_medidor").on(table.medidorId),
    index("idx_lotes_medidores_vigencia").on(table.loteId, table.fechaHasta),
  ],
);

// ============================================================================
// 3. Titularidad del servicio y solicitudes
// ============================================================================

export const lotesTitulares = pgTable(
  "lotes_titulares",
  {
    idLoteTitular: serial("id_lote_titular").primaryKey(),
    loteId: integer("lote_id")
      .notNull()
      .references(() => lotes.idLote, { onDelete: "restrict" }),
    personaId: integer("persona_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "restrict" }),
    cuentaTributariaId: integer("cuenta_tributaria_id")
      .notNull()
      .references(() => cuentasTributarias.idCuentaTributaria, { onDelete: "restrict" }),
    fechaDesde: date("fecha_desde").notNull(),
    fechaHasta: date("fecha_hasta"),
    observaciones: varchar("observaciones", { length: 250 }),
  },
  (table) => [
    index("idx_lotes_titulares_lote").on(table.loteId),
    index("idx_lotes_titulares_vigencia").on(table.loteId, table.fechaHasta),
  ],
);

export const solicitudesServicioAgua = pgTable(
  "solicitudes_servicio_agua",
  {
    idSolicitud: serial("id_solicitud").primaryKey(),
    loteId: integer("lote_id")
      .notNull()
      .references(() => lotes.idLote, { onDelete: "restrict" }),
    personaSolicitanteId: integer("persona_solicitante_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "restrict" }),
    personaTitularId: integer("persona_titular_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "restrict" }),
    cuentaTributariaId: integer("cuenta_tributaria_id").references(
      () => cuentasTributarias.idCuentaTributaria,
      { onDelete: "restrict" },
    ),
    tipoSolicitud: varchar("tipo_solicitud", { length: 30 }).notNull(),
    estado: varchar("estado", { length: 20 }).default("PENDIENTE").notNull(),
    fechaSolicitud: date("fecha_solicitud").defaultNow().notNull(),
    fechaResolucion: date("fecha_resolucion"),
    observaciones: text("observaciones"),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (table) => [
    check(
      "chk_tipo_solicitud_agua",
      sql`${table.tipoSolicitud} IN ('NUEVA', 'RECONEXION', 'CAMBIO_TITULAR', 'BAJA')`,
    ),
    check(
      "chk_estado_solicitud_agua",
      sql`${table.estado} IN ('PENDIENTE', 'APROBADA', 'RECHAZADA', 'CANCELADA')`,
    ),
    index("idx_solicitudes_agua_lote").on(table.loteId),
  ],
);

// ============================================================================
// 4. Tarifas
// ============================================================================

export const tarifasAgua = pgTable(
  "tarifas_agua",
  {
    idTarifa: serial("id_tarifa").primaryKey(),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    vigenciaDesde: date("vigencia_desde").notNull(),
    vigenciaHasta: date("vigencia_hasta"),
    cargoFijoMensual: numeric("cargo_fijo_mensual", { precision: 15, scale: 4 })
      .default("0")
      .notNull(),
    unidadMedida: varchar("unidad_medida", { length: 10 }).default("M3").notNull(),
    tipoVariable: varchar("tipo_variable", { length: 15 }).notNull(),
    precioUnitario: numeric("precio_unitario", { precision: 15, scale: 6 }),
    activo: boolean("activo").default(true).notNull(),
    observaciones: text("observaciones"),
    creadoEn: timestamp("creado_en").defaultNow().notNull(),
  },
  (table) => [
    check("chk_unidad_medida_agua", sql`${table.unidadMedida} IN ('M3', 'LITRO')`),
    check("chk_tipo_variable_agua", sql`${table.tipoVariable} IN ('FIJA', 'ESCALONADA')`),
    check("chk_cargo_fijo_agua", sql`${table.cargoFijoMensual} >= 0`),
    index("idx_tarifas_agua_vigencia").on(table.vigenciaDesde, table.vigenciaHasta),
  ],
);

export const escalasTarifaAgua = pgTable(
  "escalas_tarifa_agua",
  {
    idEscala: serial("id_escala").primaryKey(),
    tarifaId: integer("tarifa_id")
      .notNull()
      .references(() => tarifasAgua.idTarifa, { onDelete: "cascade" }),
    desde: numeric("desde", { precision: 15, scale: 4 }).notNull(),
    hasta: numeric("hasta", { precision: 15, scale: 4 }),
    precioUnitario: numeric("precio_unitario", { precision: 15, scale: 6 }).notNull(),
  },
  (table) => [
    check("chk_escala_desde", sql`${table.desde} >= 0`),
    check("chk_escala_hasta", sql`${table.hasta} IS NULL OR ${table.hasta} > ${table.desde}`),
    check("chk_escala_precio", sql`${table.precioUnitario} >= 0`),
    unique("uq_escala_tarifa_rango").on(table.tarifaId, table.desde),
  ],
);

// ============================================================================
// 5. Mediciones
// ============================================================================

export const medicionesAgua = pgTable(
  "mediciones_agua",
  {
    idMedicion: serial("id_medicion").primaryKey(),
    loteMedidorId: integer("lote_medidor_id")
      .notNull()
      .references(() => lotesMedidores.idLoteMedidor, { onDelete: "restrict" }),
    periodoAnio: integer("periodo_anio").notNull(),
    periodoCuota: varchar("periodo_cuota", { length: 10 }).notNull(),
    lecturaAnterior: numeric("lectura_anterior", { precision: 15, scale: 4 }),
    lecturaActual: numeric("lectura_actual", { precision: 15, scale: 4 }),
    consumoCalculado: numeric("consumo_calculado", { precision: 15, scale: 4 }),
    esEstimado: boolean("es_estimado").default(false).notNull(),
    consumoFacturado: numeric("consumo_facturado", { precision: 15, scale: 4 }).notNull(),
    fechaToma: timestamp("fecha_toma").defaultNow().notNull(),
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    observaciones: varchar("observaciones", { length: 250 }),
    facturado: boolean("facturado").default(false).notNull(),
    comprobanteId: integer("comprobante_id").references(() => comprobantes.idComprobante, {
      onDelete: "set null",
    }),
  },
  (table) => [
    check("chk_medicion_anio", sql`${table.periodoAnio} BETWEEN 1900 AND 2100`),
    check("chk_consumo_facturado", sql`${table.consumoFacturado} >= 0`),
    unique("uq_medicion_periodo").on(table.loteMedidorId, table.periodoAnio, table.periodoCuota),
    index("idx_mediciones_agua_periodo").on(table.periodoAnio, table.periodoCuota),
    index("idx_mediciones_agua_facturado").on(table.facturado),
  ],
);

// ============================================================================
// Relations
// ============================================================================

export const lotesRelations = relations(lotes, ({ one, many }) => ({
  domicilio: one(domicilios, {
    fields: [lotes.domicilioId],
    references: [domicilios.idDomicilio],
  }),
  barrio: one(barrios, {
    fields: [lotes.barrioId],
    references: [barrios.idBarrio],
  }),
  lotesMedidores: many(lotesMedidores),
  titulares: many(lotesTitulares),
  solicitudes: many(solicitudesServicioAgua),
}));

export const medidoresRelations = relations(medidores, ({ many }) => ({
  lotesMedidores: many(lotesMedidores),
}));

export const lotesMedidoresRelations = relations(lotesMedidores, ({ one, many }) => ({
  lote: one(lotes, {
    fields: [lotesMedidores.loteId],
    references: [lotes.idLote],
  }),
  medidor: one(medidores, {
    fields: [lotesMedidores.medidorId],
    references: [medidores.idMedidor],
  }),
  mediciones: many(medicionesAgua),
}));

export const lotesTitularesRelations = relations(lotesTitulares, ({ one }) => ({
  lote: one(lotes, {
    fields: [lotesTitulares.loteId],
    references: [lotes.idLote],
  }),
  persona: one(personas, {
    fields: [lotesTitulares.personaId],
    references: [personas.idPersona],
  }),
  cuentaTributaria: one(cuentasTributarias, {
    fields: [lotesTitulares.cuentaTributariaId],
    references: [cuentasTributarias.idCuentaTributaria],
  }),
}));

export const solicitudesServicioAguaRelations = relations(solicitudesServicioAgua, ({ one }) => ({
  lote: one(lotes, {
    fields: [solicitudesServicioAgua.loteId],
    references: [lotes.idLote],
  }),
  personaSolicitante: one(personas, {
    fields: [solicitudesServicioAgua.personaSolicitanteId],
    references: [personas.idPersona],
    relationName: "solicitudSolicitante",
  }),
  personaTitular: one(personas, {
    fields: [solicitudesServicioAgua.personaTitularId],
    references: [personas.idPersona],
    relationName: "solicitudTitular",
  }),
  cuentaTributaria: one(cuentasTributarias, {
    fields: [solicitudesServicioAgua.cuentaTributariaId],
    references: [cuentasTributarias.idCuentaTributaria],
  }),
}));

export const tarifasAguaRelations = relations(tarifasAgua, ({ many }) => ({
  escalas: many(escalasTarifaAgua),
}));

export const escalasTarifaAguaRelations = relations(escalasTarifaAgua, ({ one }) => ({
  tarifa: one(tarifasAgua, {
    fields: [escalasTarifaAgua.tarifaId],
    references: [tarifasAgua.idTarifa],
  }),
}));

export const medicionesAguaRelations = relations(medicionesAgua, ({ one }) => ({
  loteMedidor: one(lotesMedidores, {
    fields: [medicionesAgua.loteMedidorId],
    references: [lotesMedidores.idLoteMedidor],
  }),
  usuario: one(user, {
    fields: [medicionesAgua.usuarioId],
    references: [user.id],
  }),
  comprobante: one(comprobantes, {
    fields: [medicionesAgua.comprobanteId],
    references: [comprobantes.idComprobante],
  }),
}));

// ============================================================================
// Tipos de dominio
// ============================================================================

export type EstadoLote = "ACTIVO" | "INACTIVO";
export type EstadoMedidor = "INSTALADO" | "RETIRADO" | "EN_REPARACION";
export type TipoSolicitudAgua = "NUEVA" | "RECONEXION" | "CAMBIO_TITULAR" | "BAJA";
export type EstadoSolicitudAgua = "PENDIENTE" | "APROBADA" | "RECHAZADA" | "CANCELADA";
export type UnidadMedidaAgua = "M3" | "LITRO";
export type TipoVariableTarifaAgua = "FIJA" | "ESCALONADA";
