ALTER TABLE "medidores" DROP CONSTRAINT "chk_estado_medidor";--> statement-breakpoint
ALTER TABLE "medidores" ALTER COLUMN "estado" SET DEFAULT 'EN_STOCK';--> statement-breakpoint
ALTER TABLE "medidores" DROP COLUMN "diametro";--> statement-breakpoint
ALTER TABLE "medidores" ADD CONSTRAINT "chk_estado_medidor" CHECK ("medidores"."estado" IN ('EN_STOCK', 'INSTALADO', 'RETIRADO', 'EN_REPARACION'));