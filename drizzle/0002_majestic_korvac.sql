CREATE TABLE "barrios" (
	"id_barrio" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(150) NOT NULL,
	"localidad_id" integer NOT NULL,
	"baja" boolean DEFAULT false NOT NULL,
	CONSTRAINT "uq_barrio_localidad" UNIQUE("nombre","localidad_id")
);
--> statement-breakpoint
CREATE TABLE "calles" (
	"id_calle" serial PRIMARY KEY NOT NULL,
	"nombre_oficial" varchar(150) NOT NULL,
	"nombre_largo" varchar(250),
	"localidad_id" integer NOT NULL,
	"baja" boolean DEFAULT false NOT NULL,
	CONSTRAINT "uq_calle_localidad" UNIQUE("nombre_oficial","localidad_id")
);
--> statement-breakpoint
CREATE TABLE "condiciones_iva" (
	"id_condicion_iva" serial PRIMARY KEY NOT NULL,
	"descripcion" varchar(100) NOT NULL,
	"codigo_afip" varchar(2),
	CONSTRAINT "condiciones_iva_descripcion_unique" UNIQUE("descripcion")
);
--> statement-breakpoint
CREATE TABLE "domicilios" (
	"id_domicilio" serial PRIMARY KEY NOT NULL,
	"calle_id" integer,
	"calle_nombre_alternativo" varchar(150),
	"altura" integer,
	"piso" varchar(10),
	"depto" varchar(10),
	"bloque" varchar(20),
	"manzana" varchar(20),
	"lote" varchar(20),
	"localidad_id" integer NOT NULL,
	"barrio_id" integer,
	"codigo_postal" varchar(20) NOT NULL,
	"latitud" numeric(10, 8),
	"longitud" numeric(11, 8),
	CONSTRAINT "chk_calle_definida" CHECK (("domicilios"."calle_id" IS NOT NULL) OR ("domicilios"."calle_nombre_alternativo" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "localidades" (
	"id_localidad" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(150) NOT NULL,
	"provincia_id" integer NOT NULL,
	"codigo_postal_predeterminado" varchar(20),
	CONSTRAINT "uq_localidad_provincia" UNIQUE("nombre","provincia_id")
);
--> statement-breakpoint
CREATE TABLE "paises" (
	"id_pais" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"codigo_iso" char(2),
	"codigo_afip" varchar(3),
	CONSTRAINT "paises_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "personas" (
	"id_persona" serial PRIMARY KEY NOT NULL,
	"tipo_persona" char(1) NOT NULL,
	"cuit_cuil" varchar(11),
	"condicion_iva_id" integer NOT NULL,
	"tipo_documento_id" integer,
	"numero_documento" varchar(20),
	"apellido" varchar(100),
	"nombre" varchar(100),
	"razon_social" varchar(250),
	"nombre_fantasia" varchar(150),
	"sexo" char(1),
	"fecha_nacimiento_constitucion" date,
	"jubilado" boolean DEFAULT false NOT NULL,
	"creado_en" timestamp DEFAULT now() NOT NULL,
	"actualizado_en" timestamp DEFAULT now() NOT NULL,
	"baja" boolean DEFAULT false NOT NULL,
	"fecha_baja" date,
	"motivo_baja" varchar(250),
	CONSTRAINT "personas_cuit_cuil_unique" UNIQUE("cuit_cuil"),
	CONSTRAINT "uq_documento_tipo" UNIQUE("tipo_documento_id","numero_documento"),
	CONSTRAINT "chk_tipo_persona" CHECK ("personas"."tipo_persona" IN ('F', 'J')),
	CONSTRAINT "chk_sexo" CHECK ("personas"."sexo" IN ('M', 'F', 'X', 'I')),
	CONSTRAINT "chk_campos_persona_fisica" CHECK (("personas"."tipo_persona" = 'F' AND "personas"."apellido" IS NOT NULL AND "personas"."nombre" IS NOT NULL) OR ("personas"."tipo_persona" = 'J' AND "personas"."razon_social" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "personas_contactos" (
	"id_persona_contacto" serial PRIMARY KEY NOT NULL,
	"persona_id" integer NOT NULL,
	"tipo_contacto_id" integer NOT NULL,
	"valor" varchar(250) NOT NULL,
	"es_principal" boolean DEFAULT false NOT NULL,
	"recibe_notificaciones" boolean DEFAULT false NOT NULL,
	"verificado" boolean DEFAULT false NOT NULL,
	"observaciones" varchar(250),
	"creado_en" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personas_domicilios" (
	"persona_id" integer NOT NULL,
	"domicilio_id" integer NOT NULL,
	"tipo_domicilio" varchar(30) NOT NULL,
	"principal" boolean DEFAULT false NOT NULL,
	"observaciones" varchar(250),
	CONSTRAINT "personas_domicilios_persona_id_domicilio_id_tipo_domicilio_pk" PRIMARY KEY("persona_id","domicilio_id","tipo_domicilio"),
	CONSTRAINT "chk_tipo_domicilio" CHECK ("personas_domicilios"."tipo_domicilio" IN ('REAL', 'FISCAL', 'POSTAL', 'LEGAL', 'COMERCIAL'))
);
--> statement-breakpoint
CREATE TABLE "provincias" (
	"id_provincia" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(100) NOT NULL,
	"pais_id" integer NOT NULL,
	"codigo_afip" varchar(2),
	CONSTRAINT "uq_provincia_pais" UNIQUE("nombre","pais_id")
);
--> statement-breakpoint
CREATE TABLE "tipos_contacto" (
	"id_tipo_contacto" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(50) NOT NULL,
	"baja" boolean DEFAULT false NOT NULL,
	CONSTRAINT "tipos_contacto_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "tipos_documento" (
	"id_tipo_documento" serial PRIMARY KEY NOT NULL,
	"descripcion" varchar(50) NOT NULL,
	"baja" boolean DEFAULT false NOT NULL,
	CONSTRAINT "tipos_documento_descripcion_unique" UNIQUE("descripcion")
);
--> statement-breakpoint
ALTER TABLE "barrios" ADD CONSTRAINT "barrios_localidad_id_localidades_id_localidad_fk" FOREIGN KEY ("localidad_id") REFERENCES "public"."localidades"("id_localidad") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calles" ADD CONSTRAINT "calles_localidad_id_localidades_id_localidad_fk" FOREIGN KEY ("localidad_id") REFERENCES "public"."localidades"("id_localidad") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domicilios" ADD CONSTRAINT "domicilios_calle_id_calles_id_calle_fk" FOREIGN KEY ("calle_id") REFERENCES "public"."calles"("id_calle") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domicilios" ADD CONSTRAINT "domicilios_localidad_id_localidades_id_localidad_fk" FOREIGN KEY ("localidad_id") REFERENCES "public"."localidades"("id_localidad") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domicilios" ADD CONSTRAINT "domicilios_barrio_id_barrios_id_barrio_fk" FOREIGN KEY ("barrio_id") REFERENCES "public"."barrios"("id_barrio") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "localidades" ADD CONSTRAINT "localidades_provincia_id_provincias_id_provincia_fk" FOREIGN KEY ("provincia_id") REFERENCES "public"."provincias"("id_provincia") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas" ADD CONSTRAINT "personas_condicion_iva_id_condiciones_iva_id_condicion_iva_fk" FOREIGN KEY ("condicion_iva_id") REFERENCES "public"."condiciones_iva"("id_condicion_iva") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas" ADD CONSTRAINT "personas_tipo_documento_id_tipos_documento_id_tipo_documento_fk" FOREIGN KEY ("tipo_documento_id") REFERENCES "public"."tipos_documento"("id_tipo_documento") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas_contactos" ADD CONSTRAINT "personas_contactos_persona_id_personas_id_persona_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id_persona") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas_contactos" ADD CONSTRAINT "personas_contactos_tipo_contacto_id_tipos_contacto_id_tipo_contacto_fk" FOREIGN KEY ("tipo_contacto_id") REFERENCES "public"."tipos_contacto"("id_tipo_contacto") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas_domicilios" ADD CONSTRAINT "personas_domicilios_persona_id_personas_id_persona_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id_persona") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas_domicilios" ADD CONSTRAINT "personas_domicilios_domicilio_id_domicilios_id_domicilio_fk" FOREIGN KEY ("domicilio_id") REFERENCES "public"."domicilios"("id_domicilio") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provincias" ADD CONSTRAINT "provincias_pais_id_paises_id_pais_fk" FOREIGN KEY ("pais_id") REFERENCES "public"."paises"("id_pais") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_domicilios_postal" ON "domicilios" USING btree ("codigo_postal");--> statement-breakpoint
CREATE INDEX "idx_domicilios_calle" ON "domicilios" USING btree ("calle_id");--> statement-breakpoint
CREATE INDEX "idx_personas_documento" ON "personas" USING btree ("numero_documento");--> statement-breakpoint
CREATE INDEX "idx_personas_cuit" ON "personas" USING btree ("cuit_cuil");--> statement-breakpoint
CREATE INDEX "idx_personas_busqueda_nombre" ON "personas" USING btree ("apellido","nombre");--> statement-breakpoint
CREATE INDEX "idx_personas_razon_social" ON "personas" USING btree ("razon_social");--> statement-breakpoint
CREATE INDEX "idx_personas_contactos_persona" ON "personas_contactos" USING btree ("persona_id");