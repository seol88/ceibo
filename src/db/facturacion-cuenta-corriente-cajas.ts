import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

import { user } from "./schema";
import { domicilios, personas } from "./personas-domicilios";

// ============================================================================
// 1. Tributos, tasas y conceptos
// ============================================================================

export const tributos = pgTable("tributos", {
  idTributo: serial("id_tributo").primaryKey(),
  nombre: varchar("nombre", { length: 100 }).notNull().unique(),
  abreviatura: varchar("abreviatura", { length: 15 }).notNull(),
  activo: boolean("activo").default(true).notNull(),
  pagoElectronicoLink: boolean("pago_electronico_link").default(false).notNull(),
  pagoElectronicoBanelco: boolean("pago_electronico_banelco").default(false).notNull(),
  creadoEn: timestamp("creado_en").defaultNow().notNull(),
});

export const conceptos = pgTable(
  "conceptos",
  {
    idConcepto: serial("id_concepto").primaryKey(),
    tributoId: integer("tributo_id")
      .notNull()
      .references(() => tributos.idTributo, { onDelete: "restrict" }),
    nombre: varchar("nombre", { length: 150 }).notNull(),
    abreviatura: varchar("abreviatura", { length: 50 }),
    tipoConcepto: varchar("tipo_concepto", { length: 10 }).notNull(),
    obligatorioEmision: boolean("obligatorio_emision").default(true).notNull(),
    codigoLink: varchar("codigo_link", { length: 10 }),
    cuentaContable: varchar("cuenta_contable", { length: 50 }),
    baja: boolean("baja").default(false).notNull(),
  },
  (table) => [check("chk_tipo_concepto", sql`${table.tipoConcepto} IN ('DEBITO', 'CREDITO')`)],
);

// ============================================================================
// 2. Cuentas tributarias
// ============================================================================

export const cuentasTributarias = pgTable(
  "cuentas_tributarias",
  {
    idCuentaTributaria: serial("id_cuenta_tributaria").primaryKey(),
    personaId: integer("persona_id")
      .notNull()
      .references(() => personas.idPersona, { onDelete: "restrict" }),
    tributoId: integer("tributo_id")
      .notNull()
      .references(() => tributos.idTributo, { onDelete: "restrict" }),
    identificadorPadron: varchar("identificador_padron", { length: 50 }).notNull(),
    estado: varchar("estado", { length: 20 }).default("ACTIVO").notNull(),
    domicilioPostalId: integer("domicilio_postal_id").references(() => domicilios.idDomicilio, {
      onDelete: "restrict",
    }),
    fechaAlta: date("fecha_alta").defaultNow().notNull(),
    fechaBaja: date("fecha_baja"),
    observaciones: text("observaciones"),
  },
  (table) => [
    check(
      "chk_estado_cuenta",
      sql`${table.estado} IN ('ACTIVO', 'INACTIVO', 'EXENTO', 'BAJA_TEMPORAL')`,
    ),
    unique("uq_cuenta_tributaria").on(table.tributoId, table.identificadorPadron),
  ],
);

// ============================================================================
// 3. Comprobantes y detalle
// ============================================================================

export const planesPago = pgTable(
  "planes_pago",
  {
    idPlanPago: serial("id_plan_pago").primaryKey(),
    cuentaTributariaId: integer("cuenta_tributaria_id")
      .notNull()
      .references(() => cuentasTributarias.idCuentaTributaria, { onDelete: "restrict" }),
    fechaFormalizacion: date("fecha_formalizacion").defaultNow().notNull(),
    cantidadCuotasPlan: integer("cantidad_cuotas_plan").notNull(),
    estado: varchar("estado", { length: 20 }).default("VIGENTE").notNull(),
    montoNominalConsolidado: numeric("monto_nominal_consolidado", {
      precision: 15,
      scale: 2,
    }).notNull(),
    montoInteresConsolidado: numeric("monto_interes_consolidado", {
      precision: 15,
      scale: 2,
    }).notNull(),
    montoGastosAdministrativos: numeric("monto_gastos_administrativos", {
      precision: 15,
      scale: 2,
    })
      .default("0")
      .notNull(),
    decretoAutorizacion: varchar("decreto_autorizacion", { length: 50 }),
    observaciones: text("observaciones"),
  },
  (table) => [
    check("chk_cuotas_plan", sql`${table.cantidadCuotasPlan} > 0`),
    check("chk_estado_plan", sql`${table.estado} IN ('VIGENTE', 'CANCELADO', 'CADUCO', 'ANULADO')`),
    index("idx_planes_cuenta").on(table.cuentaTributariaId),
  ],
);

export const comprobantes = pgTable(
  "comprobantes",
  {
    idComprobante: serial("id_comprobante").primaryKey(),
    cuentaTributariaId: integer("cuenta_tributaria_id")
      .notNull()
      .references(() => cuentasTributarias.idCuentaTributaria, { onDelete: "restrict" }),
    periodoAnio: integer("periodo_anio").notNull(),
    periodoCuota: varchar("periodo_cuota", { length: 10 }).notNull(),
    fechaEmision: date("fecha_emision").defaultNow().notNull(),
    fechaVencimiento1: date("fecha_vencimiento_1").notNull(),
    fechaVencimiento2: date("fecha_vencimiento_2"),
    estado: varchar("estado", { length: 20 }).default("PENDIENTE").notNull(),
    codigoBarra: varchar("codigo_barra", { length: 150 }),
    qrPayload: text("qr_payload"),
    observaciones: varchar("observaciones", { length: 250 }),
    actualizadoEn: timestamp("actualizado_en")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    planPagoIdOrigen: integer("plan_pago_id_origen").references(() => planesPago.idPlanPago, {
      onDelete: "restrict",
    }),
  },
  (table) => [
    check("chk_anio", sql`${table.periodoAnio} BETWEEN 1900 AND 2100`),
    check(
      "chk_estado_comprobante",
      sql`${table.estado} IN ('PENDIENTE', 'PAGADO', 'CONVENIO', 'ANULADO')`,
    ),
    index("idx_comprobantes_cuenta").on(table.cuentaTributariaId),
    index("idx_comprobantes_estado").on(table.estado),
    index("idx_comprobante_periodo").on(table.periodoAnio, table.periodoCuota),
  ],
);

export const comprobanteDetalles = pgTable(
  "comprobante_detalles",
  {
    idComprobanteDetalle: serial("id_comprobante_detalle").primaryKey(),
    comprobanteId: integer("comprobante_id")
      .notNull()
      .references(() => comprobantes.idComprobante, { onDelete: "cascade" }),
    conceptoId: integer("concepto_id")
      .notNull()
      .references(() => conceptos.idConcepto, { onDelete: "restrict" }),
    importeNominal: numeric("importe_nominal", { precision: 15, scale: 4 }).notNull(),
  },
  (table) => [
    check("chk_importe_detalle", sql`${table.importeNominal} >= 0`),
    unique("uq_comprobante_concepto").on(table.comprobanteId, table.conceptoId),
  ],
);

// ============================================================================
// 4. Cajas, terminales, sesiones y cobros
// ============================================================================

export const cajasTerminales = pgTable("cajas_terminales", {
  idCajaTerminal: serial("id_caja_terminal").primaryKey(),
  codigo: varchar("codigo", { length: 20 }).notNull().unique(),
  descripcion: varchar("descripcion", { length: 100 }),
  permiteEfectivo: boolean("permite_efectivo").default(true).notNull(),
  activa: boolean("activa").default(true).notNull(),
});

export const cajasSesiones = pgTable(
  "cajas_sesiones",
  {
    idCajaSesion: serial("id_caja_sesion").primaryKey(),
    cajaTerminalId: integer("caja_terminal_id")
      .notNull()
      .references(() => cajasTerminales.idCajaTerminal, { onDelete: "restrict" }),
    usuarioId: text("usuario_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    fechaApertura: timestamp("fecha_apertura", { withTimezone: true }).defaultNow().notNull(),
    fechaCierre: timestamp("fecha_cierre", { withTimezone: true }),
    estado: varchar("estado", { length: 20 }).default("ABIERTA").notNull(),
    montoApertura: numeric("monto_apertura", { precision: 15, scale: 2 }).notNull(),
    montoCierreDeclarado: numeric("monto_cierre_declarado", { precision: 15, scale: 2 }),
    montoCierreSistema: numeric("monto_cierre_sistema", { precision: 15, scale: 2 }),
  },
  (table) => [
    check(
      "chk_estado_sesion",
      sql`${table.estado} IN ('ABIERTA', 'CERRADA', 'ARQUEADA', 'DIFERENCIA')`,
    ),
  ],
);

export const pagos = pgTable(
  "pagos",
  {
    idPago: serial("id_pago").primaryKey(),
    cajaSesionId: integer("caja_sesion_id")
      .notNull()
      .references(() => cajasSesiones.idCajaSesion, { onDelete: "restrict" }),
    fechaPago: timestamp("fecha_pago", { withTimezone: true }).defaultNow().notNull(),
    importeTotal: numeric("importe_total", { precision: 15, scale: 2 }).notNull(),
    codigoBarraLeido: varchar("codigo_barra_leido", { length: 200 }),
    estado: varchar("estado", { length: 20 }).default("EFECTUADO").notNull(),
    fechaAnulacion: timestamp("fecha_anulacion", { withTimezone: true }),
    usuarioAnulacionId: text("usuario_anulacion_id").references(() => user.id, {
      onDelete: "restrict",
    }),
    motivoAnulacion: varchar("motivo_anulacion", { length: 250 }),
  },
  (table) => [
    check("chk_importe_pago", sql`${table.importeTotal} > 0`),
    check("chk_estado_pago", sql`${table.estado} IN ('EFECTUADO', 'ANULADO')`),
    index("idx_pagos_sesion").on(table.cajaSesionId),
    index("idx_pagos_fecha").on(table.fechaPago),
  ],
);

export const mediosPago = pgTable("medios_pago", {
  idMedioPago: serial("id_medio_pago").primaryKey(),
  nombre: varchar("nombre", { length: 50 }).notNull().unique(),
  activo: boolean("activo").default(true).notNull(),
  requiereBanco: boolean("requiere_banco").default(false).notNull(),
});

export const pagoDetalles = pgTable(
  "pago_detalles",
  {
    idPagoDetalle: serial("id_pago_detalle").primaryKey(),
    pagoId: integer("pago_id")
      .notNull()
      .references(() => pagos.idPago, { onDelete: "cascade" }),
    medioPagoId: integer("medio_pago_id")
      .notNull()
      .references(() => mediosPago.idMedioPago, { onDelete: "restrict" }),
    importe: numeric("importe", { precision: 15, scale: 2 }).notNull(),
    bancoEmisor: varchar("banco_emisor", { length: 100 }),
    nroTransaccionCheque: varchar("nro_transaccion_cheque", { length: 50 }),
    fechaVencimientoCheque: date("fecha_vencimiento_cheque"),
  },
  (table) => [check("chk_importe_det", sql`${table.importe} > 0`)],
);

// ============================================================================
// 5. Ajustes operacionales
// ============================================================================

export const ajustes = pgTable(
  "ajustes",
  {
    idAjuste: serial("id_ajuste").primaryKey(),
    usuarioSolicitaId: text("usuario_solicita_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    usuarioAutorizaId: text("usuario_autoriza_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    fechaAjuste: timestamp("fecha_ajuste", { withTimezone: true }).defaultNow().notNull(),
    motivo: varchar("motivo", { length: 250 }).notNull(),
    tipoAjuste: varchar("tipo_ajuste", { length: 10 }).notNull(),
  },
  (table) => [check("chk_tipo_ajuste", sql`${table.tipoAjuste} IN ('DEBITO', 'CREDITO')`)],
);

// ============================================================================
// 6. Cuenta corriente (libro mayor)
// ============================================================================

export const cuentaCorrienteMovimientos = pgTable(
  "cuenta_corriente_movimientos",
  {
    idMovimiento: serial("id_movimiento").primaryKey(),
    comprobanteId: integer("comprobante_id")
      .notNull()
      .references(() => comprobantes.idComprobante, { onDelete: "restrict" }),
    conceptoId: integer("concepto_id")
      .notNull()
      .references(() => conceptos.idConcepto, { onDelete: "restrict" }),
    tipoMovimiento: varchar("tipo_movimiento", { length: 20 }).notNull(),
    fechaMovimiento: timestamp("fecha_movimiento", { withTimezone: true }).defaultNow().notNull(),
    importe: numeric("importe", { precision: 15, scale: 4 }).notNull(),
    pagoId: integer("pago_id").references(() => pagos.idPago),
    ajusteId: integer("ajuste_id").references(() => ajustes.idAjuste),
    planPagoId: integer("plan_pago_id").references(() => planesPago.idPlanPago),
    usuarioOperadorId: text("usuario_operador_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
  },
  (table) => [
    check(
      "chk_tipo_movimiento",
      sql`${table.tipoMovimiento} IN (
        'EMISION',
        'PAGO_PARCIAL',
        'PAGO_TOTAL',
        'RECARGO_MORA',
        'AJUSTE_CREDITO',
        'AJUSTE_DEBITO',
        'DESCUENTO',
        'TRANSFERENCIA_PLAN'
      )`,
    ),
    index("idx_movimientos_comprobante").on(table.comprobanteId),
    index("idx_movimientos_fecha").on(table.fechaMovimiento),
  ],
);

// ============================================================================
// 7. Planes de pago — deudas consolidadas
// ============================================================================

export const planPagoDeudasConsolidadas = pgTable(
  "plan_pago_deudas_consolidadas",
  {
    planPagoId: integer("plan_pago_id")
      .notNull()
      .references(() => planesPago.idPlanPago, { onDelete: "restrict" }),
    comprobanteId: integer("comprobante_id")
      .notNull()
      .references(() => comprobantes.idComprobante, { onDelete: "restrict" }),
  },
  (table) => [primaryKey({ columns: [table.planPagoId, table.comprobanteId] })],
);

// ============================================================================
// Relations
// ============================================================================

export const tributosRelations = relations(tributos, ({ many }) => ({
  conceptos: many(conceptos),
  cuentasTributarias: many(cuentasTributarias),
}));

export const conceptosRelations = relations(conceptos, ({ one, many }) => ({
  tributo: one(tributos, {
    fields: [conceptos.tributoId],
    references: [tributos.idTributo],
  }),
  comprobanteDetalles: many(comprobanteDetalles),
  cuentaCorrienteMovimientos: many(cuentaCorrienteMovimientos),
}));

export const cuentasTributariasRelations = relations(cuentasTributarias, ({ one, many }) => ({
  persona: one(personas, {
    fields: [cuentasTributarias.personaId],
    references: [personas.idPersona],
  }),
  tributo: one(tributos, {
    fields: [cuentasTributarias.tributoId],
    references: [tributos.idTributo],
  }),
  domicilioPostal: one(domicilios, {
    fields: [cuentasTributarias.domicilioPostalId],
    references: [domicilios.idDomicilio],
  }),
  comprobantes: many(comprobantes),
  planesPago: many(planesPago),
}));

export const comprobantesRelations = relations(comprobantes, ({ one, many }) => ({
  cuentaTributaria: one(cuentasTributarias, {
    fields: [comprobantes.cuentaTributariaId],
    references: [cuentasTributarias.idCuentaTributaria],
  }),
  planPagoOrigen: one(planesPago, {
    fields: [comprobantes.planPagoIdOrigen],
    references: [planesPago.idPlanPago],
    relationName: "comprobantePlanOrigen",
  }),
  detalles: many(comprobanteDetalles),
  cuentaCorrienteMovimientos: many(cuentaCorrienteMovimientos),
  planesPagoConsolidados: many(planPagoDeudasConsolidadas),
}));

export const comprobanteDetallesRelations = relations(comprobanteDetalles, ({ one }) => ({
  comprobante: one(comprobantes, {
    fields: [comprobanteDetalles.comprobanteId],
    references: [comprobantes.idComprobante],
  }),
  concepto: one(conceptos, {
    fields: [comprobanteDetalles.conceptoId],
    references: [conceptos.idConcepto],
  }),
}));

export const cajasTerminalesRelations = relations(cajasTerminales, ({ many }) => ({
  sesiones: many(cajasSesiones),
}));

export const cajasSesionesRelations = relations(cajasSesiones, ({ one, many }) => ({
  cajaTerminal: one(cajasTerminales, {
    fields: [cajasSesiones.cajaTerminalId],
    references: [cajasTerminales.idCajaTerminal],
  }),
  usuario: one(user, {
    fields: [cajasSesiones.usuarioId],
    references: [user.id],
  }),
  pagos: many(pagos),
}));

export const pagosRelations = relations(pagos, ({ one, many }) => ({
  cajaSesion: one(cajasSesiones, {
    fields: [pagos.cajaSesionId],
    references: [cajasSesiones.idCajaSesion],
  }),
  usuarioAnulacion: one(user, {
    fields: [pagos.usuarioAnulacionId],
    references: [user.id],
    relationName: "pagoUsuarioAnulacion",
  }),
  detalles: many(pagoDetalles),
  cuentaCorrienteMovimientos: many(cuentaCorrienteMovimientos),
}));

export const mediosPagoRelations = relations(mediosPago, ({ many }) => ({
  pagoDetalles: many(pagoDetalles),
}));

export const pagoDetallesRelations = relations(pagoDetalles, ({ one }) => ({
  pago: one(pagos, {
    fields: [pagoDetalles.pagoId],
    references: [pagos.idPago],
  }),
  medioPago: one(mediosPago, {
    fields: [pagoDetalles.medioPagoId],
    references: [mediosPago.idMedioPago],
  }),
}));

export const ajustesRelations = relations(ajustes, ({ one, many }) => ({
  usuarioSolicita: one(user, {
    fields: [ajustes.usuarioSolicitaId],
    references: [user.id],
    relationName: "ajusteUsuarioSolicita",
  }),
  usuarioAutoriza: one(user, {
    fields: [ajustes.usuarioAutorizaId],
    references: [user.id],
    relationName: "ajusteUsuarioAutoriza",
  }),
  cuentaCorrienteMovimientos: many(cuentaCorrienteMovimientos),
}));

export const cuentaCorrienteMovimientosRelations = relations(
  cuentaCorrienteMovimientos,
  ({ one }) => ({
    comprobante: one(comprobantes, {
      fields: [cuentaCorrienteMovimientos.comprobanteId],
      references: [comprobantes.idComprobante],
    }),
    concepto: one(conceptos, {
      fields: [cuentaCorrienteMovimientos.conceptoId],
      references: [conceptos.idConcepto],
    }),
    pago: one(pagos, {
      fields: [cuentaCorrienteMovimientos.pagoId],
      references: [pagos.idPago],
    }),
    ajuste: one(ajustes, {
      fields: [cuentaCorrienteMovimientos.ajusteId],
      references: [ajustes.idAjuste],
    }),
    planPago: one(planesPago, {
      fields: [cuentaCorrienteMovimientos.planPagoId],
      references: [planesPago.idPlanPago],
      relationName: "movimientoPlanPago",
    }),
    usuarioOperador: one(user, {
      fields: [cuentaCorrienteMovimientos.usuarioOperadorId],
      references: [user.id],
      relationName: "movimientoUsuarioOperador",
    }),
  }),
);

export const planesPagoRelations = relations(planesPago, ({ one, many }) => ({
  cuentaTributaria: one(cuentasTributarias, {
    fields: [planesPago.cuentaTributariaId],
    references: [cuentasTributarias.idCuentaTributaria],
  }),
  deudasConsolidadas: many(planPagoDeudasConsolidadas),
  comprobantesOrigen: many(comprobantes, { relationName: "comprobantePlanOrigen" }),
  cuentaCorrienteMovimientos: many(cuentaCorrienteMovimientos, {
    relationName: "movimientoPlanPago",
  }),
}));

export const planPagoDeudasConsolidadasRelations = relations(
  planPagoDeudasConsolidadas,
  ({ one }) => ({
    planPago: one(planesPago, {
      fields: [planPagoDeudasConsolidadas.planPagoId],
      references: [planesPago.idPlanPago],
    }),
    comprobante: one(comprobantes, {
      fields: [planPagoDeudasConsolidadas.comprobanteId],
      references: [comprobantes.idComprobante],
    }),
  }),
);

// ============================================================================
// Tipos de dominio (inferidos del esquema)
// ============================================================================

export type TipoConcepto = "DEBITO" | "CREDITO";
export type EstadoCuentaTributaria = "ACTIVO" | "INACTIVO" | "EXENTO" | "BAJA_TEMPORAL";
export type EstadoComprobante = "PENDIENTE" | "PAGADO" | "CONVENIO" | "ANULADO";
export type TipoMovimientoCuentaCorriente =
  | "EMISION"
  | "PAGO_PARCIAL"
  | "PAGO_TOTAL"
  | "RECARGO_MORA"
  | "AJUSTE_CREDITO"
  | "AJUSTE_DEBITO"
  | "DESCUENTO"
  | "TRANSFERENCIA_PLAN";
export type EstadoSesionCaja = "ABIERTA" | "CERRADA" | "ARQUEADA" | "DIFERENCIA";
export type EstadoPago = "EFECTUADO" | "ANULADO";
export type TipoAjuste = "DEBITO" | "CREDITO";
export type EstadoPlanPago = "VIGENTE" | "CANCELADO" | "CADUCO" | "ANULADO";
