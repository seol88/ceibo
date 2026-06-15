CREATE TABLE "escalas_tarifa_agua" (
	"id_escala" serial PRIMARY KEY NOT NULL,
	"tarifa_id" integer NOT NULL,
	"desde" numeric(15, 4) NOT NULL,
	"hasta" numeric(15, 4),
	"precio_unitario" numeric(15, 6) NOT NULL,
	CONSTRAINT "uq_escala_tarifa_rango" UNIQUE("tarifa_id","desde"),
	CONSTRAINT "chk_escala_desde" CHECK ("escalas_tarifa_agua"."desde" >= 0),
	CONSTRAINT "chk_escala_hasta" CHECK ("escalas_tarifa_agua"."hasta" IS NULL OR "escalas_tarifa_agua"."hasta" > "escalas_tarifa_agua"."desde"),
	CONSTRAINT "chk_escala_precio" CHECK ("escalas_tarifa_agua"."precio_unitario" >= 0)
);
--> statement-breakpoint
CREATE TABLE "lotes" (
	"id_lote" serial PRIMARY KEY NOT NULL,
	"codigo" varchar(50) NOT NULL,
	"domicilio_id" integer,
	"barrio_id" integer,
	"manzana" varchar(20),
	"lote" varchar(20),
	"estado" varchar(20) DEFAULT 'ACTIVO' NOT NULL,
	"observaciones" text,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	"actualizado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "lotes_codigo_unique" UNIQUE("codigo"),
	CONSTRAINT "chk_estado_lote" CHECK ("lotes"."estado" IN ('ACTIVO', 'INACTIVO'))
);
--> statement-breakpoint
CREATE TABLE "lotes_medidores" (
	"id_lote_medidor" serial PRIMARY KEY NOT NULL,
	"lote_id" integer NOT NULL,
	"medidor_id" integer NOT NULL,
	"fecha_desde" date NOT NULL,
	"fecha_hasta" date,
	"observaciones" varchar(250)
);
--> statement-breakpoint
CREATE TABLE "lotes_titulares" (
	"id_lote_titular" serial PRIMARY KEY NOT NULL,
	"lote_id" integer NOT NULL,
	"persona_id" integer NOT NULL,
	"cuenta_tributaria_id" integer NOT NULL,
	"fecha_desde" date NOT NULL,
	"fecha_hasta" date,
	"observaciones" varchar(250)
);
--> statement-breakpoint
CREATE TABLE "mediciones_agua" (
	"id_medicion" serial PRIMARY KEY NOT NULL,
	"lote_medidor_id" integer NOT NULL,
	"periodo_anio" integer NOT NULL,
	"periodo_cuota" varchar(10) NOT NULL,
	"lectura_anterior" numeric(15, 4),
	"lectura_actual" numeric(15, 4),
	"consumo_calculado" numeric(15, 4),
	"es_estimado" boolean DEFAULT false NOT NULL,
	"consumo_facturado" numeric(15, 4) NOT NULL,
	"fecha_toma" timestamp DEFAULT now() NOT NULL,
	"usuario_id" text NOT NULL,
	"observaciones" varchar(250),
	"facturado" boolean DEFAULT false NOT NULL,
	"comprobante_id" integer,
	CONSTRAINT "uq_medicion_periodo" UNIQUE("lote_medidor_id","periodo_anio","periodo_cuota"),
	CONSTRAINT "chk_medicion_anio" CHECK ("mediciones_agua"."periodo_anio" BETWEEN 1900 AND 2100),
	CONSTRAINT "chk_consumo_facturado" CHECK ("mediciones_agua"."consumo_facturado" >= 0)
);
--> statement-breakpoint
CREATE TABLE "medidores" (
	"id_medidor" serial PRIMARY KEY NOT NULL,
	"numero_serie" varchar(50) NOT NULL,
	"marca" varchar(100),
	"modelo" varchar(100),
	"diametro" varchar(20),
	"fecha_instalacion" date,
	"fecha_retiro" date,
	"estado" varchar(20) DEFAULT 'INSTALADO' NOT NULL,
	"observaciones" text,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "medidores_numero_serie_unique" UNIQUE("numero_serie"),
	CONSTRAINT "chk_estado_medidor" CHECK ("medidores"."estado" IN ('INSTALADO', 'RETIRADO', 'EN_REPARACION'))
);
--> statement-breakpoint
CREATE TABLE "solicitudes_servicio_agua" (
	"id_solicitud" serial PRIMARY KEY NOT NULL,
	"lote_id" integer NOT NULL,
	"persona_solicitante_id" integer NOT NULL,
	"persona_titular_id" integer NOT NULL,
	"cuenta_tributaria_id" integer,
	"tipo_solicitud" varchar(30) NOT NULL,
	"estado" varchar(20) DEFAULT 'PENDIENTE' NOT NULL,
	"fecha_solicitud" date DEFAULT now() NOT NULL,
	"fecha_resolucion" date,
	"observaciones" text,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_tipo_solicitud_agua" CHECK ("solicitudes_servicio_agua"."tipo_solicitud" IN ('NUEVA', 'RECONEXION', 'CAMBIO_TITULAR', 'BAJA')),
	CONSTRAINT "chk_estado_solicitud_agua" CHECK ("solicitudes_servicio_agua"."estado" IN ('PENDIENTE', 'APROBADA', 'RECHAZADA', 'CANCELADA'))
);
--> statement-breakpoint
CREATE TABLE "tarifas_agua" (
	"id_tarifa" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(150) NOT NULL,
	"vigencia_desde" date NOT NULL,
	"vigencia_hasta" date,
	"cargo_fijo_mensual" numeric(15, 4) DEFAULT '0' NOT NULL,
	"unidad_medida" varchar(10) DEFAULT 'M3' NOT NULL,
	"tipo_variable" varchar(15) NOT NULL,
	"precio_unitario" numeric(15, 6),
	"activo" boolean DEFAULT true NOT NULL,
	"observaciones" text,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chk_unidad_medida_agua" CHECK ("tarifas_agua"."unidad_medida" IN ('M3', 'LITRO')),
	CONSTRAINT "chk_tipo_variable_agua" CHECK ("tarifas_agua"."tipo_variable" IN ('FIJA', 'ESCALONADA')),
	CONSTRAINT "chk_cargo_fijo_agua" CHECK ("tarifas_agua"."cargo_fijo_mensual" >= 0)
);
--> statement-breakpoint
ALTER TABLE "escalas_tarifa_agua" ADD CONSTRAINT "escalas_tarifa_agua_tarifa_id_tarifas_agua_id_tarifa_fk" FOREIGN KEY ("tarifa_id") REFERENCES "public"."tarifas_agua"("id_tarifa") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_domicilio_id_domicilios_id_domicilio_fk" FOREIGN KEY ("domicilio_id") REFERENCES "public"."domicilios"("id_domicilio") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes" ADD CONSTRAINT "lotes_barrio_id_barrios_id_barrio_fk" FOREIGN KEY ("barrio_id") REFERENCES "public"."barrios"("id_barrio") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_medidores" ADD CONSTRAINT "lotes_medidores_lote_id_lotes_id_lote_fk" FOREIGN KEY ("lote_id") REFERENCES "public"."lotes"("id_lote") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_medidores" ADD CONSTRAINT "lotes_medidores_medidor_id_medidores_id_medidor_fk" FOREIGN KEY ("medidor_id") REFERENCES "public"."medidores"("id_medidor") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_titulares" ADD CONSTRAINT "lotes_titulares_lote_id_lotes_id_lote_fk" FOREIGN KEY ("lote_id") REFERENCES "public"."lotes"("id_lote") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_titulares" ADD CONSTRAINT "lotes_titulares_persona_id_personas_id_persona_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id_persona") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lotes_titulares" ADD CONSTRAINT "lotes_titulares_cuenta_tributaria_id_cuentas_tributarias_id_cuenta_tributaria_fk" FOREIGN KEY ("cuenta_tributaria_id") REFERENCES "public"."cuentas_tributarias"("id_cuenta_tributaria") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mediciones_agua" ADD CONSTRAINT "mediciones_agua_lote_medidor_id_lotes_medidores_id_lote_medidor_fk" FOREIGN KEY ("lote_medidor_id") REFERENCES "public"."lotes_medidores"("id_lote_medidor") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mediciones_agua" ADD CONSTRAINT "mediciones_agua_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mediciones_agua" ADD CONSTRAINT "mediciones_agua_comprobante_id_comprobantes_id_comprobante_fk" FOREIGN KEY ("comprobante_id") REFERENCES "public"."comprobantes"("id_comprobante") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_servicio_agua" ADD CONSTRAINT "solicitudes_servicio_agua_lote_id_lotes_id_lote_fk" FOREIGN KEY ("lote_id") REFERENCES "public"."lotes"("id_lote") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_servicio_agua" ADD CONSTRAINT "solicitudes_servicio_agua_persona_solicitante_id_personas_id_persona_fk" FOREIGN KEY ("persona_solicitante_id") REFERENCES "public"."personas"("id_persona") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_servicio_agua" ADD CONSTRAINT "solicitudes_servicio_agua_persona_titular_id_personas_id_persona_fk" FOREIGN KEY ("persona_titular_id") REFERENCES "public"."personas"("id_persona") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitudes_servicio_agua" ADD CONSTRAINT "solicitudes_servicio_agua_cuenta_tributaria_id_cuentas_tributarias_id_cuenta_tributaria_fk" FOREIGN KEY ("cuenta_tributaria_id") REFERENCES "public"."cuentas_tributarias"("id_cuenta_tributaria") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_lotes_ubicacion" ON "lotes" USING btree ("barrio_id","manzana","lote");--> statement-breakpoint
CREATE INDEX "idx_lotes_medidores_lote" ON "lotes_medidores" USING btree ("lote_id");--> statement-breakpoint
CREATE INDEX "idx_lotes_medidores_medidor" ON "lotes_medidores" USING btree ("medidor_id");--> statement-breakpoint
CREATE INDEX "idx_lotes_medidores_vigencia" ON "lotes_medidores" USING btree ("lote_id","fecha_hasta");--> statement-breakpoint
CREATE INDEX "idx_lotes_titulares_lote" ON "lotes_titulares" USING btree ("lote_id");--> statement-breakpoint
CREATE INDEX "idx_lotes_titulares_vigencia" ON "lotes_titulares" USING btree ("lote_id","fecha_hasta");--> statement-breakpoint
CREATE INDEX "idx_mediciones_agua_periodo" ON "mediciones_agua" USING btree ("periodo_anio","periodo_cuota");--> statement-breakpoint
CREATE INDEX "idx_mediciones_agua_facturado" ON "mediciones_agua" USING btree ("facturado");--> statement-breakpoint
CREATE INDEX "idx_solicitudes_agua_lote" ON "solicitudes_servicio_agua" USING btree ("lote_id");--> statement-breakpoint
CREATE INDEX "idx_tarifas_agua_vigencia" ON "tarifas_agua" USING btree ("vigencia_desde","vigencia_hasta");