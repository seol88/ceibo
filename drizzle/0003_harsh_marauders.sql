CREATE TABLE "ajustes" (
	"id_ajuste" serial PRIMARY KEY NOT NULL,
	"usuario_solicita_id" text NOT NULL,
	"usuario_autoriza_id" text NOT NULL,
	"fecha_ajuste" timestamp with time zone DEFAULT now() NOT NULL,
	"motivo" varchar(250) NOT NULL,
	"tipo_ajuste" varchar(10) NOT NULL,
	CONSTRAINT "chk_tipo_ajuste" CHECK ("ajustes"."tipo_ajuste" IN ('DEBITO', 'CREDITO'))
);
--> statement-breakpoint
CREATE TABLE "cajas_sesiones" (
	"id_caja_sesion" serial PRIMARY KEY NOT NULL,
	"caja_terminal_id" integer NOT NULL,
	"usuario_id" text NOT NULL,
	"fecha_apertura" timestamp with time zone DEFAULT now() NOT NULL,
	"fecha_cierre" timestamp with time zone,
	"estado" varchar(20) DEFAULT 'ABIERTA' NOT NULL,
	"monto_apertura" numeric(15, 2) NOT NULL,
	"monto_cierre_declarado" numeric(15, 2),
	"monto_cierre_sistema" numeric(15, 2),
	CONSTRAINT "chk_estado_sesion" CHECK ("cajas_sesiones"."estado" IN ('ABIERTA', 'CERRADA', 'ARQUEADA', 'DIFERENCIA'))
);
--> statement-breakpoint
CREATE TABLE "cajas_terminales" (
	"id_caja_terminal" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(20) NOT NULL,
	"descripcion" varchar(100),
	"permite_efectivo" boolean DEFAULT true NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "cajas_terminales_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "comprobante_detalles" (
	"id_comprobante_detalle" serial PRIMARY KEY NOT NULL,
	"comprobante_id" integer NOT NULL,
	"concepto_id" integer NOT NULL,
	"importe_nominal" numeric(15, 4) NOT NULL,
	CONSTRAINT "uq_comprobante_concepto" UNIQUE("comprobante_id","concepto_id"),
	CONSTRAINT "chk_importe_detalle" CHECK ("comprobante_detalles"."importe_nominal" >= 0)
);
--> statement-breakpoint
CREATE TABLE "comprobantes" (
	"id_comprobante" serial PRIMARY KEY NOT NULL,
	"cuenta_tributaria_id" integer NOT NULL,
	"periodo_anio" integer NOT NULL,
	"periodo_cuota" varchar(10) NOT NULL,
	"fecha_emision" date DEFAULT now() NOT NULL,
	"fecha_vencimiento_1" date NOT NULL,
	"fecha_vencimiento_2" date,
	"estado" varchar(20) DEFAULT 'PENDIENTE' NOT NULL,
	"codigo_barra" varchar(150),
	"qr_payload" text,
	"observaciones" varchar(250),
	"actualizado_en" timestamp DEFAULT now() NOT NULL,
	"plan_pago_id_origen" integer,
	CONSTRAINT "chk_anio" CHECK ("comprobantes"."periodo_anio" BETWEEN 1900 AND 2100),
	CONSTRAINT "chk_estado_comprobante" CHECK ("comprobantes"."estado" IN ('PENDIENTE', 'PAGADO', 'CONVENIO', 'ANULADO'))
);
--> statement-breakpoint
CREATE TABLE "conceptos" (
	"id_concepto" serial PRIMARY KEY NOT NULL,
	"tributo_id" integer NOT NULL,
	"nombre" varchar(150) NOT NULL,
	"abreviatura" varchar(50),
	"tipo_concepto" varchar(10) NOT NULL,
	"obligatorio_emision" boolean DEFAULT true NOT NULL,
	"codigo_link" varchar(10),
	"cuenta_contable" varchar(50),
	"baja" boolean DEFAULT false NOT NULL,
	CONSTRAINT "chk_tipo_concepto" CHECK ("conceptos"."tipo_concepto" IN ('DEBITO', 'CREDITO'))
);
--> statement-breakpoint
CREATE TABLE "cuenta_corriente_movimientos" (
	"id_movimiento" serial PRIMARY KEY NOT NULL,
	"comprobante_id" integer NOT NULL,
	"concepto_id" integer NOT NULL,
	"tipo_movimiento" varchar(20) NOT NULL,
	"fecha_movimiento" timestamp with time zone DEFAULT now() NOT NULL,
	"importe" numeric(15, 4) NOT NULL,
	"pago_id" integer,
	"ajuste_id" integer,
	"plan_pago_id" integer,
	"usuario_operador_id" text NOT NULL,
	CONSTRAINT "chk_tipo_movimiento" CHECK ("cuenta_corriente_movimientos"."tipo_movimiento" IN (
        'EMISION',
        'PAGO_PARCIAL',
        'PAGO_TOTAL',
        'RECARGO_MORA',
        'AJUSTE_CREDITO',
        'AJUSTE_DEBITO',
        'DESCUENTO',
        'TRANSFERENCIA_PLAN'
      ))
);
--> statement-breakpoint
CREATE TABLE "cuentas_tributarias" (
	"id_cuenta_tributaria" serial PRIMARY KEY NOT NULL,
	"persona_id" integer NOT NULL,
	"tributo_id" integer NOT NULL,
	"identificador_padron" varchar(50) NOT NULL,
	"estado" varchar(20) DEFAULT 'ACTIVO' NOT NULL,
	"domicilio_postal_id" integer,
	"fecha_alta" date DEFAULT now() NOT NULL,
	"fecha_baja" date,
	"observaciones" text,
	CONSTRAINT "uq_cuenta_tributaria" UNIQUE("tributo_id","identificador_padron"),
	CONSTRAINT "chk_estado_cuenta" CHECK ("cuentas_tributarias"."estado" IN ('ACTIVO', 'INACTIVO', 'EXENTO', 'BAJA_TEMPORAL'))
);
--> statement-breakpoint
CREATE TABLE "medios_pago" (
	"id_medio_pago" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(50) NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"requiere_banco" boolean DEFAULT false NOT NULL,
	CONSTRAINT "medios_pago_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "pago_detalles" (
	"id_pago_detalle" serial PRIMARY KEY NOT NULL,
	"pago_id" integer NOT NULL,
	"medio_pago_id" integer NOT NULL,
	"importe" numeric(15, 2) NOT NULL,
	"banco_emisor" varchar(100),
	"nro_transaccion_cheque" varchar(50),
	"fecha_vencimiento_cheque" date,
	CONSTRAINT "chk_importe_det" CHECK ("pago_detalles"."importe" > 0)
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id_pago" serial PRIMARY KEY NOT NULL,
	"caja_sesion_id" integer NOT NULL,
	"fecha_pago" timestamp with time zone DEFAULT now() NOT NULL,
	"importe_total" numeric(15, 2) NOT NULL,
	"codigo_barra_leido" varchar(200),
	"estado" varchar(20) DEFAULT 'EFECTUADO' NOT NULL,
	"fecha_anulacion" timestamp with time zone,
	"usuario_anulacion_id" text,
	"motivo_anulacion" varchar(250),
	CONSTRAINT "chk_importe_pago" CHECK ("pagos"."importe_total" > 0),
	CONSTRAINT "chk_estado_pago" CHECK ("pagos"."estado" IN ('EFECTUADO', 'ANULADO'))
);
--> statement-breakpoint
CREATE TABLE "plan_pago_deudas_consolidadas" (
	"plan_pago_id" integer NOT NULL,
	"comprobante_id" integer NOT NULL,
	CONSTRAINT "plan_pago_deudas_consolidadas_plan_pago_id_comprobante_id_pk" PRIMARY KEY("plan_pago_id","comprobante_id")
);
--> statement-breakpoint
CREATE TABLE "planes_pago" (
	"id_plan_pago" serial PRIMARY KEY NOT NULL,
	"cuenta_tributaria_id" integer NOT NULL,
	"fecha_formalizacion" date DEFAULT now() NOT NULL,
	"cantidad_cuotas_plan" integer NOT NULL,
	"estado" varchar(20) DEFAULT 'VIGENTE' NOT NULL,
	"monto_nominal_consolidado" numeric(15, 2) NOT NULL,
	"monto_interes_consolidado" numeric(15, 2) NOT NULL,
	"monto_gastos_administrativos" numeric(15, 2) DEFAULT '0' NOT NULL,
	"decreto_autorizacion" varchar(50),
	"observaciones" text,
	CONSTRAINT "chk_cuotas_plan" CHECK ("planes_pago"."cantidad_cuotas_plan" > 0),
	CONSTRAINT "chk_estado_plan" CHECK ("planes_pago"."estado" IN ('VIGENTE', 'CANCELADO', 'CADUCO', 'ANULADO'))
);
--> statement-breakpoint
CREATE TABLE "tributos" (
	"id_tributo" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"abreviatura" varchar(15) NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"pago_electronico_link" boolean DEFAULT false NOT NULL,
	"pago_electronico_banelco" boolean DEFAULT false NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tributos_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
ALTER TABLE "ajustes" ADD CONSTRAINT "ajustes_usuario_solicita_id_user_id_fk" FOREIGN KEY ("usuario_solicita_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ajustes" ADD CONSTRAINT "ajustes_usuario_autoriza_id_user_id_fk" FOREIGN KEY ("usuario_autoriza_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cajas_sesiones" ADD CONSTRAINT "cajas_sesiones_caja_terminal_id_cajas_terminales_id_caja_terminal_fk" FOREIGN KEY ("caja_terminal_id") REFERENCES "public"."cajas_terminales"("id_caja_terminal") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cajas_sesiones" ADD CONSTRAINT "cajas_sesiones_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comprobante_detalles" ADD CONSTRAINT "comprobante_detalles_comprobante_id_comprobantes_id_comprobante_fk" FOREIGN KEY ("comprobante_id") REFERENCES "public"."comprobantes"("id_comprobante") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comprobante_detalles" ADD CONSTRAINT "comprobante_detalles_concepto_id_conceptos_id_concepto_fk" FOREIGN KEY ("concepto_id") REFERENCES "public"."conceptos"("id_concepto") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_cuenta_tributaria_id_cuentas_tributarias_id_cuenta_tributaria_fk" FOREIGN KEY ("cuenta_tributaria_id") REFERENCES "public"."cuentas_tributarias"("id_cuenta_tributaria") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comprobantes" ADD CONSTRAINT "comprobantes_plan_pago_id_origen_planes_pago_id_plan_pago_fk" FOREIGN KEY ("plan_pago_id_origen") REFERENCES "public"."planes_pago"("id_plan_pago") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conceptos" ADD CONSTRAINT "conceptos_tributo_id_tributos_id_tributo_fk" FOREIGN KEY ("tributo_id") REFERENCES "public"."tributos"("id_tributo") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_comprobante_id_comprobantes_id_comprobante_fk" FOREIGN KEY ("comprobante_id") REFERENCES "public"."comprobantes"("id_comprobante") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_concepto_id_conceptos_id_concepto_fk" FOREIGN KEY ("concepto_id") REFERENCES "public"."conceptos"("id_concepto") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_pago_id_pagos_id_pago_fk" FOREIGN KEY ("pago_id") REFERENCES "public"."pagos"("id_pago") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_ajuste_id_ajustes_id_ajuste_fk" FOREIGN KEY ("ajuste_id") REFERENCES "public"."ajustes"("id_ajuste") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_plan_pago_id_planes_pago_id_plan_pago_fk" FOREIGN KEY ("plan_pago_id") REFERENCES "public"."planes_pago"("id_plan_pago") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuenta_corriente_movimientos" ADD CONSTRAINT "cuenta_corriente_movimientos_usuario_operador_id_user_id_fk" FOREIGN KEY ("usuario_operador_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuentas_tributarias" ADD CONSTRAINT "cuentas_tributarias_persona_id_personas_id_persona_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id_persona") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuentas_tributarias" ADD CONSTRAINT "cuentas_tributarias_tributo_id_tributos_id_tributo_fk" FOREIGN KEY ("tributo_id") REFERENCES "public"."tributos"("id_tributo") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuentas_tributarias" ADD CONSTRAINT "cuentas_tributarias_domicilio_postal_id_domicilios_id_domicilio_fk" FOREIGN KEY ("domicilio_postal_id") REFERENCES "public"."domicilios"("id_domicilio") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pago_detalles" ADD CONSTRAINT "pago_detalles_pago_id_pagos_id_pago_fk" FOREIGN KEY ("pago_id") REFERENCES "public"."pagos"("id_pago") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pago_detalles" ADD CONSTRAINT "pago_detalles_medio_pago_id_medios_pago_id_medio_pago_fk" FOREIGN KEY ("medio_pago_id") REFERENCES "public"."medios_pago"("id_medio_pago") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_caja_sesion_id_cajas_sesiones_id_caja_sesion_fk" FOREIGN KEY ("caja_sesion_id") REFERENCES "public"."cajas_sesiones"("id_caja_sesion") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_usuario_anulacion_id_user_id_fk" FOREIGN KEY ("usuario_anulacion_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_pago_deudas_consolidadas" ADD CONSTRAINT "plan_pago_deudas_consolidadas_plan_pago_id_planes_pago_id_plan_pago_fk" FOREIGN KEY ("plan_pago_id") REFERENCES "public"."planes_pago"("id_plan_pago") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_pago_deudas_consolidadas" ADD CONSTRAINT "plan_pago_deudas_consolidadas_comprobante_id_comprobantes_id_comprobante_fk" FOREIGN KEY ("comprobante_id") REFERENCES "public"."comprobantes"("id_comprobante") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planes_pago" ADD CONSTRAINT "planes_pago_cuenta_tributaria_id_cuentas_tributarias_id_cuenta_tributaria_fk" FOREIGN KEY ("cuenta_tributaria_id") REFERENCES "public"."cuentas_tributarias"("id_cuenta_tributaria") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_comprobantes_cuenta" ON "comprobantes" USING btree ("cuenta_tributaria_id");--> statement-breakpoint
CREATE INDEX "idx_comprobantes_estado" ON "comprobantes" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "idx_comprobante_periodo" ON "comprobantes" USING btree ("periodo_anio","periodo_cuota");--> statement-breakpoint
CREATE INDEX "idx_movimientos_comprobante" ON "cuenta_corriente_movimientos" USING btree ("comprobante_id");--> statement-breakpoint
CREATE INDEX "idx_movimientos_fecha" ON "cuenta_corriente_movimientos" USING btree ("fecha_movimiento");--> statement-breakpoint
CREATE INDEX "idx_pagos_sesion" ON "pagos" USING btree ("caja_sesion_id");--> statement-breakpoint
CREATE INDEX "idx_pagos_fecha" ON "pagos" USING btree ("fecha_pago");--> statement-breakpoint
CREATE INDEX "idx_planes_cuenta" ON "planes_pago" USING btree ("cuenta_tributaria_id");